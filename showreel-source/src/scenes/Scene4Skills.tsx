import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, FONTS, SPRING} from '../theme';
import {SKILLS} from '../content';
import {clamp, ease, useLayout} from '../components/fx';
import {cue, sceneFrames} from '../timeline';

const DesignIcon: React.FC<{t: number}> = ({t}) => {
  const b = (d: number) => interpolate(t, [d, d + 16], [0, 1], {...clamp, easing: ease});
  return (
    <div style={{position: 'relative', width: 230, height: 190}}>
      <div style={{position: 'absolute', left: 0, top: 0, height: 24, width: 230 * b(4), borderRadius: 8, background: COLORS.accent}} />
      <div style={{position: 'absolute', left: 0, top: 40, width: 110, height: 110, borderRadius: 14, background: 'rgba(255,255,255,.14)', transform: `scale(${b(12)})`, transformOrigin: '0 0'}} />
      {[0, 1, 2].map((k) => (
        <div key={k} style={{position: 'absolute', left: 126, top: 44 + k * 26, height: 14, width: (104 - k * 22) * b(18 + k * 5), borderRadius: 7, background: 'rgba(255,255,255,.75)'}} />
      ))}
      <div style={{position: 'absolute', left: 126, top: 128, width: 90 * b(34), height: 26, borderRadius: 13, background: COLORS.accent}} />
      <div style={{position: 'absolute', left: 0, top: 168, height: 10, width: 230 * b(40), borderRadius: 5, background: 'rgba(255,255,255,.25)'}} />
    </div>
  );
};

const CodeIcon: React.FC<{t: number}> = ({t}) => {
  const code = '<Site rapide />';
  const n = Math.floor(interpolate(t, [14, 50], [0, code.length], clamp));
  const p = interpolate(t, [0, 14], [0, 1], {...clamp, easing: ease});
  return (
    <div style={{textAlign: 'center'}}>
      <div style={{fontFamily: FONTS.mono, fontWeight: 700, fontSize: 110, color: COLORS.accent, transform: `scale(${0.6 + p * 0.4})`, opacity: p, lineHeight: 1}}>{'</>'}</div>
      <div style={{fontFamily: FONTS.mono, fontSize: 26, color: COLORS.white, marginTop: 26, height: 34}}>
        {code.slice(0, n)}
        <span style={{opacity: Math.floor(t / 15) % 2 ? 0 : 1, color: COLORS.accent}}>▌</span>
      </div>
    </div>
  );
};

const TestsIcon: React.FC<{t: number}> = ({t}) => (
  <div style={{display: 'flex', flexDirection: 'column', gap: 18, width: 240}}>
    {['Connexion', 'Formulaire', 'Paiement'].map((label, k) => {
      const d = 8 + k * 12;
      const c = interpolate(t, [d, d + 10], [0, 1], clamp);
      return (
        <div key={label} style={{display: 'flex', alignItems: 'center', gap: 16}}>
          <div style={{width: 40, height: 40, borderRadius: 20, border: `3px solid ${COLORS.accent}`, background: c > 0.5 ? COLORS.accent : 'transparent', display: 'grid', placeItems: 'center'}}>
            <svg width="22" height="22" viewBox="0 0 24 24">
              <path d="M4 12.5 L10 18 L20 6" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="30" strokeDashoffset={30 * (1 - c)} />
            </svg>
          </div>
          <div style={{fontFamily: FONTS.display, fontWeight: 700, fontSize: 28, color: COLORS.white}}>{label}</div>
        </div>
      );
    })}
  </div>
);

/* Scène 4 (0:17 – 0:20) — Fond clair, trois cartes compétences */
export const Scene4Skills: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {v} = useLayout();
  const starts = [cue('s4', 10) - 2, cue('s4', 11) - 2, cue('s4', 12) - 2]; // le design / le code / les tests
  const dur = sceneFrames('s4').duration;
  const out = interpolate(f, [dur - 16, dur], [0, 1], {...clamp, easing: ease});

  return (
    <AbsoluteFill style={{background: COLORS.light}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: v ? 330 : 250, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 60, rowGap: 50, padding: v ? '0 60px' : 0}}>
        {SKILLS.map((sk, k) => {
          const t = f - starts[k];
          const p = spring({frame: t, fps, config: SPRING});
          return (
            <div key={sk.n} style={{opacity: interpolate(p, [0, 0.3], [0, 1], clamp), transform: `translateY(${(1 - p) * 120}px) rotate(${(1 - p) * 6}deg)`}}>
              <div style={{fontFamily: FONTS.mono, fontSize: 22, letterSpacing: '.12em', color: COLORS.bg, marginBottom: 18}}>
                {sk.n} — {sk.label}
              </div>
              <div style={{width: 420, height: 420, borderRadius: 34, background: COLORS.bg, display: 'grid', placeItems: 'center', boxShadow: '0 30px 60px rgba(11,17,32,.22)'}}>
                {sk.kind === 'design' ? <DesignIcon t={t} /> : sk.kind === 'code' ? <CodeIcon t={t} /> : <TestsIcon t={t} />}
              </div>
            </div>
          );
        })}
      </div>
      {/* Sortie : cercle sombre depuis la droite (raccord scène 5) */}
      <AbsoluteFill style={{background: COLORS.bg, clipPath: `circle(${out * 150}% at 100% 50%)`}} />
    </AbsoluteFill>
  );
};
