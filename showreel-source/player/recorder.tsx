/* ------------------------------------------------------------------
 * Studio d'enregistrement de la voix off — rythme libre.
 * Tu appuies sur Espace au moment où tu commences chaque phrase : le
 * prompteur avance à TON rythme et chaque appui est noté. Ces repères sont
 * rangés dans le fichier WAV (bloc LIST/ICMT) ; `npm run caler` s'en sert
 * pour poser chaque phrase au bon moment de la vidéo.
 * npm run build:recorder  →  dist/enregistrer.js (+ dist/enregistrer.html)
 * ------------------------------------------------------------------ */
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Player, PlayerRef} from '@remotion/player';
import {Showreel} from '../src/Showreel';
import {DURATION, FPS, HEIGHT, SUBTITLES, WIDTH} from '../src/timeline';
import {COLORS} from '../src/theme';

type Phase = 'idle' | 'countdown' | 'recording' | 'done';

const LINES = SUBTITLES.map((s) => s.text);
const BT = /bluetooth|hands-?free|mains libres|airpods|buds|headset|casque|bt\b/i;

const Line: React.FC<{text: string; dim?: boolean; size: number}> = ({text, dim, size}) => (
  <div style={{fontSize: size, fontWeight: 800, lineHeight: 1.2, color: dim ? 'rgba(255,255,255,.35)' : '#fff', minHeight: size * 1.2}}>
    {text.split('*').map((p, i) => (
      <span key={i} style={{color: i % 2 && !dim ? COLORS.accent : undefined}}>
        {p}
      </span>
    ))}
  </div>
);

/* AudioBuffer -> WAV mono 16 bits normalisé à -1 dBFS, repères en JSON dans LIST/INFO/ICMT */
const toWav = (buf: AudioBuffer, marks: number[]) => {
  const sr = buf.sampleRate;
  const ch = buf.getChannelData(0);
  const len = ch.length;
  let peak = 0;
  for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(ch[i]));
  const gain = peak > 0 ? 0.89 / peak : 1;
  const note = new TextEncoder().encode(JSON.stringify({marks, lines: LINES.length}));
  const noteLen = note.length + 1 + ((note.length + 1) % 2);
  const listLen = 4 + 8 + noteLen;
  const total = 44 + len * 2 + 8 + listLen;
  const out = new DataView(new ArrayBuffer(total));
  const w = (o: number, s: string) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF');
  out.setUint32(4, total - 8, true);
  w(8, 'WAVE');
  w(12, 'fmt ');
  out.setUint32(16, 16, true);
  out.setUint16(20, 1, true);
  out.setUint16(22, 1, true);
  out.setUint32(24, sr, true);
  out.setUint32(28, sr * 2, true);
  out.setUint16(32, 2, true);
  out.setUint16(34, 16, true);
  w(36, 'data');
  out.setUint32(40, len * 2, true);
  for (let i = 0; i < len; i++) out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, ch[i] * gain)) * 0x7fff, true);
  let o = 44 + len * 2;
  w(o, 'LIST');
  out.setUint32(o + 4, listLen, true);
  w(o + 8, 'INFO');
  w(o + 12, 'ICMT');
  out.setUint32(o + 16, noteLen, true);
  note.forEach((b, i) => out.setUint8(o + 20 + i, b));
  return new Blob([out], {type: 'audio/wav'});
};

/* Part d'énergie au-dessus de 4 kHz (dB) : très basse = micro « téléphone » (Bluetooth) */
const highBandDb = async (buf: AudioBuffer) => {
  const ctx = new OfflineAudioContext(1, buf.length, buf.sampleRate);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 4500;
  src.connect(hp).connect(ctx.destination);
  src.start();
  const hi = (await ctx.startRendering()).getChannelData(0);
  const all = buf.getChannelData(0);
  let a = 0;
  let h = 0;
  for (let i = 0; i < all.length; i++) {
    a += all[i] * all[i];
    h += hi[i] * hi[i];
  }
  return 10 * Math.log10((h + 1e-12) / (a + 1e-12));
};

const App: React.FC = () => {
  const player = useRef<PlayerRef>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [count, setCount] = useState(3);
  const [line, setLine] = useState(-1); // phrase en cours (-1 = pas commencé)
  const [level, setLevel] = useState(0);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState('');
  const [wavUrl, setWavUrl] = useState<string | null>(null);
  const [warn, setWarn] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const t0 = useRef(0);
  const marks = useRef<number[]>([]);
  const meterStop = useRef<() => void>(() => {});

  const refreshDevices = async () => {
    const list = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput');
    setDevices(list);
  };

  const openMic = async (id = deviceId) => {
    stream.current?.getTracks().forEach((t) => t.stop());
    meterStop.current();
    const s = await navigator.mediaDevices.getUserMedia({
      audio: {deviceId: id ? {exact: id} : undefined, echoCancellation: false, noiseSuppression: true, autoGainControl: false, channelCount: 1},
    });
    stream.current = s;
    await refreshDevices();
    const label = s.getAudioTracks()[0]?.label ?? '';
    if (!id) setDeviceId(s.getAudioTracks()[0]?.getSettings().deviceId ?? '');
    setWarn(BT.test(label) ? `« ${label} » ressemble à un micro Bluetooth : le son sera de qualité téléphone. Choisis plutôt le micro de l’ordinateur ou un micro filaire.` : null);
    const ctx = new AudioContext();
    const an = ctx.createAnalyser();
    an.fftSize = 1024;
    ctx.createMediaStreamSource(s).connect(an);
    const data = new Float32Array(an.fftSize);
    let on = true;
    meterStop.current = () => {
      on = false;
      ctx.close();
    };
    const tick = () => {
      if (!on) return;
      an.getFloatTimeDomainData(data);
      let m = 0;
      for (const v of data) m = Math.max(m, Math.abs(v));
      setLevel(m);
      requestAnimationFrame(tick);
    };
    tick();
    return s;
  };

  const showLine = (i: number) => {
    const sub = SUBTITLES[Math.max(0, Math.min(i, SUBTITLES.length - 1))];
    player.current?.seekTo(Math.round(sub.from * FPS));
    player.current?.play();
  };

  const stop = useCallback(() => {
    if (rec.current?.state === 'recording') rec.current.stop();
  }, []);

  const advance = useCallback(() => {
    if (phase !== 'recording') return;
    const t = (performance.now() - t0.current) / 1000;
    if (line + 1 < LINES.length) {
      marks.current.push(Math.round(t * 1000) / 1000);
      setLine(line + 1);
      showLine(line + 1);
    } else {
      stop();
    }
  }, [phase, line, stop]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && phase === 'recording') {
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advance, phase]);

  const start = async () => {
    setError(null);
    try {
      const s = stream.current ?? (await openMic());
      setWavUrl(null);
      setLine(-1);
      marks.current = [];
      player.current?.pause();
      player.current?.seekTo(0);
      setPhase('countdown');
      for (let c = 3; c > 0; c--) {
        setCount(c);
        await new Promise((r) => setTimeout(r, 900));
      }
      chunks.current = [];
      const r = new MediaRecorder(s);
      rec.current = r;
      r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      r.onstop = async () => {
        player.current?.pause();
        const blob = new Blob(chunks.current, {type: r.mimeType});
        const ctx = new AudioContext();
        const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
        const hb = await highBandDb(buf);
        if (hb < -38) setWarn(`Le son paraît de qualité téléphone (presque rien au-dessus de 4 kHz). C’est souvent un micro Bluetooth : si tu peux, refais la prise avec le micro de l’ordinateur.`);
        setWavUrl(URL.createObjectURL(toWav(buf, marks.current)));
        setPhase('done');
      };
      r.onstart = () => {
        t0.current = performance.now();
        setPhase('recording');
      };
      r.start();
    } catch (e) {
      setError('Micro inaccessible : autorise le micro pour cette page, puis recommence. (' + String(e) + ')');
      setPhase('idle');
    }
  };

  const cur = line >= 0 ? LINES[line] : null;
  const next = LINES[line + 1];
  const btn = (bg: string): React.CSSProperties => ({background: bg, color: '#fff', border: 0, borderRadius: 999, padding: '14px 28px', fontSize: 17, fontWeight: 800, cursor: 'pointer'});

  return (
    <div style={{maxWidth: 1100, margin: '0 auto', padding: '28px 20px 60px', fontFamily: 'Inter, system-ui, sans-serif', color: '#fff'}}>
      <div style={{fontFamily: 'monospace', letterSpacing: '.14em', color: COLORS.accent, fontSize: 13}}>KOUME.DEV — VOIX OFF</div>
      <h1 style={{margin: '6px 0 4px', fontSize: 30}}>Enregistre ta voix sur le showreel</h1>
      <ol style={{margin: '0 0 18px', color: COLORS.muted, lineHeight: 1.6, paddingLeft: 20}}>
        <li>
          <b style={{color: '#fff'}}>Pas d’écouteurs Bluetooth</b> : la vidéo est muette, tu n’as rien à écouter. Utilise le micro de l’ordinateur (ou un micro filaire), dans une pièce calme.
        </li>
        <li>
          Lance l’enregistrement. Pour chaque phrase : <b style={{color: '#fff'}}>appuie sur Espace, puis dis-la</b>. Va à ton rythme, fais des pauses : je cale la vidéo ensuite.
        </li>
        <li>Après la dernière phrase, appuie encore sur Espace pour terminer.</li>
      </ol>

      {/* Prompteur */}
      <div style={{background: '#111a2e', borderRadius: 20, padding: '26px 30px', marginBottom: 18, minHeight: 190, position: 'relative', overflow: 'hidden'}}>
        {phase === 'countdown' ? (
          <div style={{textAlign: 'center'}}>
            <div style={{fontSize: 90, fontWeight: 900, color: COLORS.accent, lineHeight: 1}}>{count}</div>
            <div style={{marginTop: 10, color: COLORS.muted}}>Ensuite : Espace, puis « {LINES[0].replace(/\*/g, '')} »</div>
          </div>
        ) : (
          <>
            <div style={{fontSize: 12, fontFamily: 'monospace', letterSpacing: '.12em', color: COLORS.muted, marginBottom: 10}}>
              {phase === 'recording' ? `● ENREGISTREMENT — PHRASE ${Math.max(0, line + 1)} / ${LINES.length}` : phase === 'done' ? 'TERMINÉ' : 'APERÇU'}
            </div>
            {phase === 'recording' && line < 0 ? (
              <Line text={'Appuie sur *Espace*, puis dis : ' + LINES[0]} size={34} />
            ) : (
              <Line text={cur ?? LINES[0]} size={40} />
            )}
            <div style={{height: 14}} />
            <Line text={phase === 'recording' ? (next ? 'Ensuite : ' + next : 'Dernière phrase — Espace pour terminer') : ''} size={24} dim />
          </>
        )}
        {phase === 'recording' ? <div style={{position: 'absolute', top: 22, right: 26, width: 14, height: 14, borderRadius: 7, background: '#ef4444'}} /> : null}
      </div>

      <div style={{display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 320px', gap: 18, alignItems: 'start'}}>
        <div style={{borderRadius: 14, overflow: 'hidden', aspectRatio: '16 / 9'}}>
          <Player
            ref={player}
            component={Showreel}
            inputProps={{showSubtitles: false, audioSrc: ''}}
            durationInFrames={DURATION}
            fps={FPS}
            compositionWidth={WIDTH}
            compositionHeight={HEIGHT}
            style={{width: '100%', height: '100%'}}
            acknowledgeRemotionLicense
          />
        </div>
        <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
          {phase === 'idle' || phase === 'done' ? (
            <>
              <label style={{fontSize: 13, color: COLORS.muted}}>
                Micro
                <select
                  value={deviceId}
                  onFocus={() => refreshDevices()}
                  onChange={(e) => {
                    setDeviceId(e.target.value);
                    openMic(e.target.value).catch((err) => setError('Micro inaccessible : ' + String(err)));
                  }}
                  style={{display: 'block', width: '100%', marginTop: 6, padding: 10, borderRadius: 10, background: '#111a2e', color: '#fff', border: '1px solid rgba(255,255,255,.2)'}}
                >
                  {devices.length === 0 ? <option value="">(clique sur « Tester le micro »)</option> : null}
                  {devices.map((d) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.label || 'Micro ' + d.deviceId.slice(0, 6)}
                    </option>
                  ))}
                </select>
              </label>
              {!stream.current ? (
                <button style={btn('#29285F')} onClick={() => openMic().catch((e) => setError('Micro inaccessible : ' + String(e)))}>
                  Tester le micro
                </button>
              ) : null}
            </>
          ) : null}
          <div style={{fontSize: 13, color: COLORS.muted}}>Niveau du micro</div>
          <div style={{height: 10, background: 'rgba(255,255,255,.1)', borderRadius: 5, overflow: 'hidden'}}>
            <div style={{height: '100%', width: `${Math.min(100, level * 140)}%`, background: level > 0.9 ? '#ef4444' : COLORS.success}} />
          </div>
          {phase === 'idle' || phase === 'done' ? (
            <button style={btn('#dc2626')} onClick={start}>
              {phase === 'done' ? '● Recommencer' : '● Enregistrer'}
            </button>
          ) : phase === 'recording' ? (
            <>
              <button style={btn(COLORS.accentDeep)} onClick={advance}>
                {line + 1 < LINES.length ? 'Phrase suivante (Espace)' : 'Terminer (Espace)'}
              </button>
              <button style={btn('#475569')} onClick={stop}>
                ■ Arrêter
              </button>
            </>
          ) : null}
          {wavUrl ? (
            <>
              <audio src={wavUrl} controls style={{width: '100%'}} />
              <a href={wavUrl} download="voix-off.wav" style={{...btn(COLORS.success), textAlign: 'center', textDecoration: 'none'}}>
                ⬇ Télécharger voix-off.wav
              </a>
              {marks.current.length < LINES.length ? (
                <div style={{color: '#fcd34d', fontSize: 14}}>
                  Seulement {marks.current.length} phrases sur {LINES.length} ont été marquées avec Espace.
                </div>
              ) : null}
            </>
          ) : null}
          {warn ? <div style={{color: '#fcd34d', fontSize: 14, lineHeight: 1.45}}>{warn}</div> : null}
          {error ? <div style={{color: '#fca5a5', fontSize: 14}}>{error}</div> : null}
        </div>
      </div>

      <details style={{marginTop: 26, color: COLORS.muted}}>
        <summary style={{cursor: 'pointer', color: '#fff', fontWeight: 700}}>Tout le texte</summary>
        <ol style={{lineHeight: 1.8}}>
          {LINES.map((l, i) => (
            <li key={i}>{l.replace(/\*/g, '')}</li>
          ))}
        </ol>
      </details>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(<App />);
