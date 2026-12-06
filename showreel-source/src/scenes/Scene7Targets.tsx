import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, FONTS, SPRING} from '../theme';
import {PROJECTS, TARGETS} from '../content';
import {Cursor, DirBlur, KineticWords, clamp, ease, springVelocity, useLayout} from '../components/fx';
import {ProjectVisual} from '../components/mockups';
import {FPS, cue, lineLength, sceneFrames} from '../timeline';

const PILL_H = {w: 600, h: 110, gap: 40, left: 340, top: 400, cols: 2};
/* Téléphone : une colonne de pastilles pleine largeur */
const PILL_V = {w: 860, h: 120, gap: 30, left: 110, top: 600, cols: 1};
type Pill = typeof PILL_H;

const pillPos = (PILL: Pill, k: number) => ({
  x: PILL.left + (k % PILL.cols) * (PILL.w + PILL.gap),
  y: PILL.top + Math.floor(k / PILL.cols) * (PILL.h + PILL.gap),
});

/* Trajet du curseur : départ hors champ, un arrêt par pastille */
const cursorAt = (PILL: Pill, W: number, H: number, f: number, start: number, CLICKS: number[], BAND_AT: number) => {
  const pts = [{x: W - 100, y: H - 80 - (H > W ? 300 : 0)}, ...TARGETS.map((_, k) => ({x: pillPos(PILL, k).x + PILL.w * 0.62, y: pillPos(PILL, k).y + PILL.h * 0.45})), {x: W - 20, y: H + 20}];
  const times = [start, ...CLICKS.map((c) => c - 6), BAND_AT - 4];
  for (let i = 0; i < times.length - 1; i++) {
    if (f < times[i + 1]) {
      const k = interpolate(f, [i === 0 ? times[0] : times[i] + 8, times[i + 1]], [0, 1], {...clamp, easing: ease});
      return {x: pts[i].x + (pts[i + 1].x - pts[i].x) * k, y: pts[i].y + (pts[i + 1].y - pts[i].y) * k};
    }
  }
  return pts[pts.length - 1];
};

const Row: React.FC<{y: number; dir: 1 | -1; f: number; offset: number; width: number}> = ({y, dir, f, offset, width}) => {
  const sc = 0.3;
  const w = 860 * sc;
  const h = 560 * sc;
  const shift = ((f * 7 * dir) % ((w + 30) * 5)) - (w + 30) * 2.5;
  return (
    <div style={{position: 'absolute', left: 0, top: y, height: h, width, overflow: 'visible'}}>
      <div style={{display: 'flex', gap: 30, transform: `translateX(${shift}px)`}}>
        {Array.from({length: 14}, (_, k) => PROJECTS[(k + offset) % PROJECTS.length]).map((p, k) => (
          <div key={k} style={{width: w, height: h, flex: 'none', borderRadius: 12, overflow: 'hidden', boxShadow: '0 18px 40px rgba(11,17,32,.3)'}}>
            <div style={{transform: `scale(${sc})`, transformOrigin: '0 0'}}>
              <ProjectVisual kind={p.kind} media={p.media} t={300} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* Scène 7 (0:28 – 0:33) — « T'AS… » : le curseur coche les cibles, puis « COMME ÇA ? » */
export const Scene7Targets: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {W, H, v} = useLayout();
  const PILL = v ? PILL_V : PILL_H;
  const c19 = cue('s7', 19); // « Bref. »
  const c20 = cue('s7', 20); // « T'as un commerce, un resto, une école, une entreprise ? »
  const BAND_AT = cue('s7', 21) - 4; // « Et tu veux un site comme ça ? »
  const dur = sceneFrames('s7').duration;
  // Un clic par cible, réparti sur la durée réelle de la phrase 20
  const len20 = lineLength(20) * FPS;
  const CLICKS = [0.14, 0.37, 0.6, 0.83].map((k) => Math.round(c20 + k * len20));
  const brefOut = interpolate(f, [c20 - 14, c20 - 2], [0, 1], {...clamp, easing: ease});
  const cur = cursorAt(PILL, W, H, f, Math.min(c20, CLICKS[0] - 40), CLICKS, BAND_AT);
  const pressed = Math.max(...CLICKS.map((c) => interpolate(f, [c - 4, c, c + 12], [0, 1, 0], clamp)));
  const band = spring({frame: f - BAND_AT, fps, config: {damping: 20, stiffness: 160, mass: 0.7}});
  const bandV = springVelocity(f, fps, BAND_AT, {damping: 20, stiffness: 160, mass: 0.7});
  const out = interpolate(f, [dur - 18, dur], [0, 1], {...clamp, easing: ease});

  return (
    <AbsoluteFill style={{background: COLORS.bg, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: PILL.left, top: v ? 330 : 200, opacity: 1 - brefOut, transform: `translateY(${-brefOut * 60}px)`}}>
        <KineticWords text="BREF." delay={c19 - 2} stagger={6} size={v ? 150 : 130} accentWords={['BREF']} />
      </div>
      <div style={{position: 'absolute', left: PILL.left, top: v ? 330 : 200}}>
        <KineticWords text="T'AS…" delay={c20 - 6} stagger={6} size={v ? 150 : 130} />
      </div>
      {TARGETS.map((label, k) => {
        const {x, y} = pillPos(PILL, k);
        const inP = spring({frame: f - (c20 + 2) - k * 6, fps, config: SPRING});
        const on = spring({frame: f - CLICKS[k], fps, config: {damping: 12, stiffness: 260, mass: 0.5}});
        return (
          <div
            key={label}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: PILL.w,
              height: PILL.h,
              borderRadius: PILL.h / 2,
              border: `3px solid ${on > 0.5 ? COLORS.accent : 'rgba(255,255,255,.28)'}`,
              background: `rgba(57,160,232,${on})`,
              display: 'flex',
              alignItems: 'center',
              gap: 22,
              padding: '0 34px',
              fontFamily: FONTS.display,
              fontWeight: 900,
              fontSize: 44,
              color: COLORS.white,
              opacity: inP,
              transform: `translateY(${(1 - inP) * 50}px) scale(${1 + Math.sin(Math.min(1, on) * Math.PI) * 0.06})`,
            }}
          >
            <div style={{width: 46, height: 46, borderRadius: 23, flex: 'none', border: `3px solid ${on > 0.5 ? COLORS.white : 'rgba(255,255,255,.4)'}`, display: 'grid', placeItems: 'center'}}>
              <svg width="26" height="26" viewBox="0 0 24 24">
                <path d="M4 12.5 L10 18 L20 6" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="30" strokeDashoffset={30 * (1 - Math.min(1, on))} />
              </svg>
            </div>
            {label}
          </div>
        );
      })}
      {f < BAND_AT + 10 ? <Cursor x={cur.x} y={cur.y} pressed={pressed} /> : null}

      {/* « COMME ÇA ? » : aplat d'accent depuis la gauche, rangées de projets en sens opposés */}
      <DirBlur x={bandV * 300} style={{position: 'absolute', inset: 0, transform: `translateX(${(band - 1) * W}px)`}}>
        <AbsoluteFill style={{background: COLORS.accent, overflow: 'hidden'}}>
          <Row y={v ? 300 : 70} dir={-1} f={f} offset={0} width={W} />
          <Row y={v ? 1180 : 1080 - 70 - 168} dir={1} f={f} offset={2} width={W} />
          <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
            <div style={{fontFamily: FONTS.display, fontWeight: 900, fontSize: v ? 230 : 250, letterSpacing: '-0.04em', color: COLORS.bg, lineHeight: 1, textAlign: 'center'}}>
              {v ? (
                <>
                  <div>COMME</div>
                  <div>ÇA ?</div>
                </>
              ) : (
                'COMME ÇA ?'
              )}
            </div>
          </AbsoluteFill>
        </AbsoluteFill>
      </DirBlur>

      {/* Sortie : panneau sombre depuis la droite (raccord scène 8) */}
      <div style={{position: 'absolute', top: 0, bottom: 0, left: W * (1 - out), width: W, background: COLORS.bg, borderRadius: `${(1 - out) * 80}px 0 0 ${(1 - out) * 80}px`}} />
    </AbsoluteFill>
  );
};
