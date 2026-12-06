"""Cale la vidéo sur la voix off.

Entrée : le WAV produit par la page d'enregistrement (dist/enregistrer.html).
Il contient les repères « Espace » posés avant chaque phrase (bloc LIST/ICMT).

1. Pour chaque phrase, trouve le vrai début et la vraie fin de la voix.
2. Pose chaque phrase à son moment prévu (PLAN_SUBTITLES de src/timeline.ts).
   Si la voix a besoin de plus de temps, la phrase est décalée et la scène
   s'allonge : la vidéo suit la voix, jamais l'inverse. Une scène ne raccourcit
   jamais (ses animations gardent le temps prévu).
3. Écrit :
     public/voix-off-calee.wav   piste son finale (durée = durée de la vidéo)
     src/voice.ts                scènes, phrases et durée recalées
     src/content.ts              AUDIO_SRC = 'voix-off-calee.wav'

Usage : python scripts/caler.py public/voix-off.wav          (prise d'un seul tenant, par défaut)
        python scripts/caler.py public/voix-off.wav --cases  (chaque phrase dans sa case prévue)
        python scripts/caler.py --reset        (revenir au planning sans voix)
Python 3 seul. ffmpeg facultatif (volume normalisé à -16 LUFS).
"""
import json
import math
import os
import re
import shutil
import struct
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TIMELINE = os.path.join(ROOT, 'src', 'timeline.ts')
VOICE_TS = os.path.join(ROOT, 'src', 'voice.ts')
CONTENT = os.path.join(ROOT, 'src', 'content.ts')
OUT_NAME = 'voix-off-calee.wav'

WIN = 0.010   # fenêtre d'analyse (s)
LEAD = 0.08   # la voix démarre juste après l'apparition du sous-titre / de l'animation
PRE = 0.05    # marge gardée avant l'attaque
POST = 0.14   # marge gardée après la fin de la voix
GAP = 0.15    # silence minimal entre deux phrases quand on doit décaler
HOLD = 0.35   # temps minimal entre la fin d'une voix et le changement de scène

VOICE_HEADER = '''/* Fichier écrit par `npm run caler` (scripts/caler.py). Ne pas modifier à la main.
 * null = pas de voix calée : la vidéo suit le planning prévu de 40 s. */
export type VoiceTiming = {
  duration: number;
  scenes: Record<string, [number, number]>;
  /** par phrase : [début sous-titre, fin sous-titre, début voix, durée voix] en secondes */
  lines: [number, number, number, number][];
};

'''


def read_plan():
    src = open(TIMELINE, encoding='utf-8').read()
    scenes = [(i, float(a), float(b)) for i, a, b in re.findall(r"\{id: '(s\d)', from: ([\d.]+), to: ([\d.]+),", src)]
    block = re.search(r'export const PLAN_SUBTITLES[^=]*=\s*\[(.*?)\n\];', src, re.S).group(1)
    subs = [(float(a), float(b), t) for a, b, t in re.findall(r"\{from: ([\d.]+), to: ([\d.]+), text: '([^']*)'\}", block)]
    return scenes, subs


def read_wav(path):
    data = open(path, 'rb').read()
    if data[:4] != b'RIFF' or data[8:12] != b'WAVE':
        sys.exit('Ce fichier n’est pas un WAV.')
    pos, fmt, pcm, note = 12, None, None, None
    while pos + 8 <= len(data):
        cid, size = data[pos:pos + 4], struct.unpack('<I', data[pos + 4:pos + 8])[0]
        body = data[pos + 8:pos + 8 + size]
        if cid == b'fmt ':
            fmt = struct.unpack('<HHIIHH', body[:16])
        elif cid == b'data':
            pcm = body
        elif cid == b'LIST' and body[:4] == b'INFO':
            p = 4
            while p + 8 <= len(body):
                sid, ssz = body[p:p + 4], struct.unpack('<I', body[p + 4:p + 8])[0]
                if sid == b'ICMT':
                    note = body[p + 8:p + 8 + ssz].rstrip(b'\0').decode('utf-8')
                p += 8 + ssz + (ssz % 2)
        pos += 8 + size + (size % 2)
    if not fmt or fmt[0] != 1 or fmt[1] != 1 or fmt[5] != 16:
        sys.exit('Format attendu : WAV PCM mono 16 bits (celui de la page d’enregistrement).')
    n = len(pcm) // 2
    return fmt[2], struct.unpack('<%dh' % n, pcm[:n * 2]), json.loads(note) if note else None


def envelope(x, sr):
    w = int(sr * WIN)
    env = []
    for i in range(0, len(x) - w, w):
        s = 0
        for v in x[i:i + w:4]:
            s += v * v
        env.append(20 * math.log10(math.sqrt(s / (w / 4)) / 32768 + 1e-9))
    return env


def find_segments(x, sr, marks, exact=False):
    env = envelope(x, sr)
    total = len(env) * WIN
    srt = sorted(env)
    floor, peak = srt[int(len(srt) * 0.1)], srt[int(len(srt) * 0.995)]
    thr = max(floor + 10, peak - 32)
    voiced = [e > thr for e in env]

    def first_voiced(a, b):
        i = max(0, int(a / WIN))
        while i < min(len(env), int(b / WIN)) - 2:
            if voiced[i] and voiced[i + 1] and voiced[i + 2]:
                return i * WIN
            i += 1
        return None

    def last_voiced(a, b):
        i = min(len(env), int(b / WIN)) - 1
        while i > max(0, int(a / WIN)):
            if voiced[i]:
                return (i + 1) * WIN
            i -= 1
        return None

    # Repères « Espace » : posés un peu avant la voix, on tolère 0,25 s d'avance.
    # Repères exacts (frontières mesurées) : on cherche à partir du repère lui-même.
    tol = 0.0 if exact else 0.25
    onsets = [first_voiced(m - tol, marks[i + 1] if i + 1 < len(marks) else total) for i, m in enumerate(marks)]
    segs = []
    for i, on in enumerate(onsets):
        if on is None:
            segs.append(None)
            continue
        hi = marks[i + 1] if i + 1 < len(marks) else total
        nxt = next((o for o in onsets[i + 1:] if o is not None), None)
        end = last_voiced(on, min(hi, nxt) if nxt else hi) or on + 0.3
        stop = end + POST
        if nxt is not None:
            stop = min(stop, nxt - PRE)  # jamais un bout de la phrase suivante
        segs.append((max(0.0, on - PRE), min(total, max(stop, on + 0.1))))
    return segs, thr


def layout(scenes, subs, segs):
    """Renvoie (durée, scènes recalées, phrases recalées)."""
    scene_of = []
    for fr, _, _ in subs:
        scene_of.append(next(k for k, (_, a, b) in enumerate(scenes) if a <= fr < b or k == len(scenes) - 1))
    new_scenes, lines = [], [None] * len(subs)
    prev_end, cursor = 0.0, 0.0
    for k, (sid, a, b) in enumerate(scenes):
        start = prev_end
        end = start + (b - a)
        for i in [i for i, sk in enumerate(scene_of) if sk == k]:
            seg = segs[i] if i < len(segs) else None
            length = (seg[1] - seg[0]) if seg else 0.0
            voice_at = max(start + (subs[i][0] - a) + LEAD, cursor)
            if seg:
                cursor = voice_at + length + GAP
            lines[i] = [voice_at - LEAD, None, voice_at, length]
            tail = b - subs[i][0]  # temps prévu après le début de la dernière phrase de la scène
            end = max(end, voice_at - LEAD + tail if i == max(j for j, sk in enumerate(scene_of) if sk == k) else 0, voice_at + length + HOLD)
        new_scenes.append((sid, start, end))
        prev_end = end
    duration = prev_end
    for i in range(len(lines)):
        lines[i][1] = lines[i + 1][0] if i + 1 < len(lines) else duration
    r = lambda v: round(v, 3)
    return r(duration), [(sid, r(s0), r(s1)) for sid, s0, s1 in new_scenes], [[r(v) for v in l] for l in lines]


# Durée minimale de chaque scène (s) pour que ses animations aient le temps de jouer
MIN_SCENE = {'s1': 2.5, 's2': 6.5, 's3': 2.2, 's4': 2.6, 's5': 3.6, 's6': 3.6, 's7': 4.6, 's8': 4.4, 's9': 2.2}
START = 0.25  # silence avant le premier mot
TAIL = 1.4    # temps gardé après le dernier mot (signature finale)


def layout_natural(scenes, subs, segs):
    """Mode par défaut : la prise reste d'un seul tenant (rythme et respirations
    d'origine). Les scènes se calent sur la voix ; un court silence n'est ajouté
    qu'entre deux scènes, dans une pause, si une scène serait trop courte.
    Renvoie (durée, scènes, phrases, insertions [(temps source, durée)])."""
    scene_of = [next(k for k, (_, a, b) in enumerate(scenes) if a <= fr < b or k == len(scenes) - 1) for fr, _, _ in subs]
    on = [seg[0] + PRE if seg else None for seg in segs]
    end = [seg[1] for seg in segs if seg]
    firsts = [next(i for i, sk in enumerate(scene_of) if sk == k and on[i] is not None) for k in range(len(scenes))]
    ins = []
    shift = lambda t: START + sum(d for st, d in ins if st <= t)
    new_scenes = []
    for k, (sid, _, _) in enumerate(scenes):
        start = 0.0 if k == 0 else on[firsts[k]] + shift(on[firsts[k]]) - LEAD
        if k + 1 < len(scenes):
            nxt = on[firsts[k + 1]]
            stop = nxt + shift(nxt) - LEAD
            if stop - start < MIN_SCENE.get(sid, 2.0):
                prev_end = max(segs[i][1] for i in range(firsts[k + 1]) if segs[i])
                cut = min((prev_end + nxt) / 2, nxt - 0.03)
                ins.append((cut, MIN_SCENE[sid] - (stop - start)))
                stop = nxt + shift(nxt) - LEAD
        else:
            stop = max(end) + shift(max(end)) + TAIL
        new_scenes.append((sid, start, stop))
    duration = new_scenes[-1][2]
    lines = []
    for i, o in enumerate(on):
        if o is None:
            lines.append([subs[i][0], None, subs[i][0], 0.0])
            continue
        at = o + shift(o)
        lines.append([at - LEAD, None, at, segs[i][1] - o])
    for i in range(len(lines)):
        lines[i][1] = lines[i + 1][0] if i + 1 < len(lines) else duration
    r = lambda v: round(v, 3)
    return r(duration), [(sid, r(a), r(b)) for sid, a, b in new_scenes], [[r(v) for v in l] for l in lines], ins


def write_voice_ts(data):
    body = 'null' if data is None else json.dumps(data, ensure_ascii=False)
    open(VOICE_TS, 'w', encoding='utf-8').write(VOICE_HEADER + 'export const VOICE: VoiceTiming | null = ' + body + ';\n')


def set_audio_src(name):
    c = open(CONTENT, encoding='utf-8').read()
    c = re.sub(r"export const AUDIO_SRC = '[^']*';", f"export const AUDIO_SRC = '{name}';", c)
    open(CONTENT, 'w', encoding='utf-8').write(c)


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    if sys.argv[1] == '--reset':
        write_voice_ts(None)
        set_audio_src('')
        print('Retour au planning prévu (40 s, sans voix).')
        return
    sr, x, note = read_wav(sys.argv[1])
    if not note or not note.get('marks'):
        sys.exit('Pas de repères dans ce WAV : enregistre avec la page « rythme libre » (Espace avant chaque phrase).')
    scenes, subs = read_plan()
    marks = note['marks'][:len(subs)]
    if len(marks) < len(subs):
        print(f'Attention : {len(marks)} repères pour {len(subs)} phrases. Les phrases sans repère restent muettes.')
    segs, thr = find_segments(x, sr, marks, bool(note.get('exact')))
    fade = int(0.008 * sr)
    if '--cases' in sys.argv:
        # Ancien mode : chaque phrase posée dans sa case prévue (plus haché)
        duration, new_scenes, lines = layout(scenes, subs, segs)
        out = [0] * int(math.ceil(duration * sr))
        for i, seg in enumerate(segs):
            if not seg:
                continue
            sa, sb = int(seg[0] * sr), int(seg[1] * sr)
            at = int(lines[i][2] * sr)
            for k in range(sb - sa):
                if at + k >= len(out):
                    break
                g = min(1.0, k / fade, (sb - sa - k) / fade)
                out[at + k] = int(x[sa + k] * g)
    else:
        duration, new_scenes, lines, ins = layout_natural(scenes, subs, segs)
        src_end = min(len(x), int((max(sg[1] for sg in segs if sg) + 0.4) * sr))
        out = [0] * int(START * sr)
        pos = 0
        for cut, d in sorted(ins) + [(src_end / sr, 0.0)]:
            c = min(src_end, int(cut * sr))
            piece = list(x[pos:c])
            for k in range(min(fade, len(piece))):
                piece[k] = int(piece[k] * k / fade) if pos > 0 else piece[k]
                piece[-1 - k] = int(piece[-1 - k] * k / fade)
            out += piece + [0] * int(d * sr)
            pos = c
        out += [0] * max(0, int(duration * sr) - len(out))
        out = out[:int(duration * sr)]
        if ins:
            print('Silences ajoutés entre scènes :', ', '.join(f'{d:.2f} s à {c:.2f} s' for c, d in ins))

    dest = os.path.join(ROOT, 'public', OUT_NAME)
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    pcm = struct.pack('<%dh' % len(out), *out)
    with open(dest, 'wb') as f:
        f.write(b'RIFF' + struct.pack('<I', 36 + len(pcm)) + b'WAVE')
        f.write(b'fmt ' + struct.pack('<IHHIIHH', 16, 1, 1, sr, sr * 2, 2, 16))
        f.write(b'data' + struct.pack('<I', len(pcm)) + pcm)
    ff = shutil.which('ffmpeg')
    if ff:
        tmp = dest + '.tmp.wav'
        subprocess.run([ff, '-hide_banner', '-loglevel', 'error', '-y', '-i', dest, '-af',
                        'highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=7', '-ar', str(sr), '-ac', '1', '-c:a', 'pcm_s16le', tmp], check=True)
        os.replace(tmp, dest)

    write_voice_ts({'duration': duration, 'scenes': {sid: [a, b] for sid, a, b in new_scenes}, 'lines': lines})
    set_audio_src(OUT_NAME)

    print(f'Voix source : {len(x) / sr:.1f} s (seuil {thr:.0f} dB). Vidéo recalée : {duration:.1f} s. Piste : public/{OUT_NAME}')
    print('Scènes :', '  '.join(f'{sid} {a:.1f}-{b:.1f}' for sid, a, b in new_scenes))
    print(' #  prévu  voix   durée  décalage  texte')
    for i, (fr, _, text) in enumerate(subs):
        l = lines[i]
        mute = '' if i < len(segs) and segs[i] else '  (muette)'
        print(f'{i + 1:2}  {fr:5.2f}  {l[2]:5.2f}  {l[3]:5.2f}  {l[0] - fr:+6.2f}    {text.replace("*", "")}{mute}')


if __name__ == '__main__':
    main()
