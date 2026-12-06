import React, {useId} from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {COLORS, FONTS, SPRING} from '../theme';
import {HITS, SCENES, SUBTITLES, DURATION, FPS} from '../timeline';

/* Réglages d'effets (le lecteur web peut alléger les plus coûteux) */
export const FX = {grain: true, blur: true};

/* Format de la composition : v = vertical (téléphone, 1080×1920) */
export const useLayout = () => {
  const {width, height} = useVideoConfig();
  return {W: width, H: height, v: height > width};
};

/* Progression ressort à partir d'un délai (en images) */
export const useSp = (delay = 0, config = SPRING) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: frame - delay, fps, config});
};

/* Vitesse approximative d'un ressort -> quantité de flou directionnel */
export const springVelocity = (frame: number, fps: number, delay: number, config = SPRING) => {
  const a = spring({frame: frame - delay, fps, config});
  const b = spring({frame: frame - delay - 1, fps, config});
  return Math.abs(a - b);
};

export const ease = Easing.bezier(0.16, 1, 0.3, 1);
export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/* Flou directionnel (filtre SVG feGaussianBlur, axe = sens du mouvement) */
export const DirBlur: React.FC<{x?: number; y?: number; style?: React.CSSProperties; children: React.ReactNode}> = ({
  x = 0,
  y = 0,
  style,
  children,
}) => {
  const id = 'mb' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const bx = Math.min(40, Math.max(0, x));
  const by = Math.min(40, Math.max(0, y));
  const active = FX.blur && (bx > 0.3 || by > 0.3);
  return (
    <div style={{...style, filter: active ? `url(#${id})` : undefined}}>
      {active ? (
        <svg width="0" height="0" style={{position: 'absolute'}}>
          <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={`${bx} ${by}`} />
          </filter>
        </svg>
      ) : null}
      {children}
    </div>
  );
};

/* Mots qui arrivent un par un, vite, avec flou de vitesse */
export const KineticWords: React.FC<{
  text: string;
  delay?: number;
  stagger?: number;
  size: number;
  color?: string;
  accentWords?: string[];
  accentColor?: string;
  lineHeight?: number;
  from?: 'bottom' | 'right' | 'left';
  style?: React.CSSProperties;
}> = ({text, delay = 0, stagger = 6, size, color = COLORS.white, accentWords = [], accentColor = COLORS.accent, lineHeight = 1.0, from = 'bottom', style}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const lines = text.split('\n');
  let idx = 0;
  return (
    <div style={{fontFamily: FONTS.display, fontWeight: 900, fontSize: size, lineHeight, letterSpacing: '-0.02em', color, ...style}}>
      {lines.map((line, li) => (
        <div key={li} style={{display: 'flex', flexWrap: 'wrap', gap: `0 ${size * 0.24}px`}}>
          {line.split(' ').map((w, wi) => {
            const d = delay + idx++ * stagger;
            const p = spring({frame: frame - d, fps, config: SPRING});
            const v = springVelocity(frame, fps, d);
            const off = (1 - p) * size * 1.1;
            const tx = from === 'right' ? off : from === 'left' ? -off : 0;
            const ty = from === 'bottom' ? off * 0.6 : 0;
            const isAcc = accentWords.includes(w.replace(/[.,!?…]/g, ''));
            return (
              <span key={wi} style={{overflow: 'hidden', display: 'inline-block', paddingBottom: size * 0.06}}>
                <DirBlur x={from !== 'bottom' ? v * 260 : 0} y={from === 'bottom' ? v * 180 : 0} style={{display: 'inline-block'}}>
                  <span
                    style={{
                      display: 'inline-block',
                      transform: `translate(${tx}px, ${ty}px)`,
                      opacity: interpolate(p, [0, 0.25], [0, 1], clamp),
                      color: isAcc ? accentColor : color,
                    }}
                  >
                    {w}
                  </span>
                </DirBlur>
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

/* Grain animé + vignette, posés sur toute la vidéo */
export const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  if (!FX.grain) return null;
  const seed = Math.floor(frame / 2) % 50;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0, opacity: 0.07, mixBlendMode: 'overlay'}}>
        <filter id="grainFx">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grainFx)" />
      </svg>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.35) 100%)'}} />
    </AbsoluteFill>
  );
};

/* Secousse caméra sur les temps forts + dérive lente permanente */
export const Camera: React.FC<{children: React.ReactNode}> = ({children}) => {
  const frame = useCurrentFrame();
  let sx = 0;
  let sy = 0;
  for (const h of HITS) {
    const t = frame - Math.round(h * FPS);
    if (t >= 0 && t < 18) {
      const k = (1 - t / 18) * 9;
      sx += Math.sin(t * 2.7) * k;
      sy += Math.cos(t * 3.3) * k * 0.7;
    }
  }
  const drift = 1 + Math.sin(frame / 220) * 0.006;
  return <AbsoluteFill style={{transform: `translate(${sx}px, ${sy}px) scale(${drift})`}}>{children}</AbsoluteFill>;
};

const sceneAt = (frame: number) => {
  const t = frame / FPS;
  return SCENES.find((s) => t >= s.from && t < s.to) ?? SCENES[SCENES.length - 1];
};

const pad = (n: number) => String(n).padStart(2, '0');

/* Métadonnées discrètes (haut) + timecode et progression (bas) */
export const HUD: React.FC<{title: string}> = ({title}) => {
  const frame = useCurrentFrame();
  const sc = sceneAt(frame);
  const idx = SCENES.indexOf(sc) + 1;
  const c = sc.theme === 'dark' ? 'rgba(255,255,255,0.55)' : 'rgba(11,17,32,0.6)';
  const secs = frame / FPS;
  const tc = `${pad(Math.floor(secs / 60))}:${pad(Math.floor(secs % 60))}:${pad(Math.floor(frame % FPS))}`;
  const base: React.CSSProperties = {position: 'absolute', fontFamily: FONTS.mono, fontSize: 20, letterSpacing: '0.12em', color: c};
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{...base, left: 64, top: 48}}>{title}</div>
      <div style={{...base, right: 64, top: 48}}>SC {pad(idx)} / {pad(SCENES.length)}</div>
      <div style={{...base, right: 64, bottom: 44}}>{tc}</div>
      <div style={{position: 'absolute', left: 64, bottom: 52, width: 220, height: 3, background: sc.theme === 'dark' ? 'rgba(255,255,255,0.15)' : 'rgba(11,17,32,0.15)', borderRadius: 2}}>
        <div style={{width: `${(frame / DURATION) * 100}%`, height: '100%', background: sc.theme === 'accent' ? COLORS.bg : COLORS.accent, borderRadius: 2}} />
      </div>
    </AbsoluteFill>
  );
};

/* Sous-titres synchronisés, mot clé en couleur d'accent.
 * Pastille sombre semi-opaque : lisible sur toutes les scènes (sombre, claire, accent). */
export const Subtitles: React.FC<{size?: number}> = ({size = 40}) => {
  const frame = useCurrentFrame();
  const {W, v} = useLayout();
  const t = frame / FPS;
  const sub = SUBTITLES.find((s) => t >= s.from && t < s.to);
  if (!sub) return null;
  const local = frame - Math.round(sub.from * FPS);
  const p = spring({frame: local, fps: FPS, config: {damping: 18, stiffness: 260, mass: 0.5}});
  const parts = sub.text.split('*');
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: v ? 400 : size > 50 ? 70 : 92, display: 'flex', justifyContent: 'center'}}>
      <div
        style={{
          fontFamily: FONTS.display,
          fontWeight: 700,
          fontSize: size,
          lineHeight: 1.2,
          maxWidth: W - 220,
          textAlign: 'center',
          color: COLORS.white,
          padding: `${size * 0.25}px ${size * 0.7}px ${size * 0.3}px`,
          borderRadius: 16,
          background: 'rgba(11,17,32,0.74)',
          opacity: p,
          transform: `translateY(${(1 - p) * 14}px)`,
        }}
      >
        {parts.map((part, i) => (
          <span key={i} style={{color: i % 2 ? COLORS.accent : COLORS.white}}>
            {part}
          </span>
        ))}
      </div>
    </div>
  );
};

/* Curseur de souris (flèche) */
export const Cursor: React.FC<{x: number; y: number; pressed?: number; scale?: number}> = ({x, y, pressed = 0, scale = 1}) => (
  <div style={{position: 'absolute', left: x, top: y, transform: `scale(${scale * (1 - pressed * 0.15)})`, transformOrigin: '0 0', zIndex: 50}}>
    {pressed > 0.05 ? (
      <div
        style={{
          position: 'absolute',
          left: -28,
          top: -28,
          width: 56,
          height: 56,
          borderRadius: '50%',
          border: `3px solid ${COLORS.white}`,
          opacity: pressed,
          transform: `scale(${0.6 + (1 - pressed) * 0.8})`,
        }}
      />
    ) : null}
    <svg width="44" height="52" viewBox="0 0 22 26" style={{filter: 'drop-shadow(0 6px 10px rgba(0,0,0,.45))'}}>
      <path d="M2 2 L2 20 L7 15.5 L10.5 23.5 L14 22 L10.6 14.2 L17.5 14 Z" fill="#fff" stroke="#0b1120" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  </div>
);
