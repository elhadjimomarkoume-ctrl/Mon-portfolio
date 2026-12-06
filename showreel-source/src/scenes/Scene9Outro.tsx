import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, FONTS, SPRING} from '../theme';
import {IDENTITY} from '../content';
import {DirBlur, clamp, springVelocity, useLayout} from '../components/fx';
import {cue} from '../timeline';

/* Scène 9 (0:38 – 0:40) — Signature finale sur aplat d'accent */
export const Scene9Outro: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {v: vert} = useLayout();
  const cfg = {damping: 15, stiffness: 170, mass: 0.7};
  const c25 = cue('s9', 25); // « Moi, c'est Elhadji Momar. »
  const name = spring({frame: f - (c25 - 2), fps, config: cfg});
  const v = springVelocity(f, fps, c25 - 2, cfg);
  const pill = spring({frame: f - (c25 + 24), fps, config: SPRING});
  const url = spring({frame: f - (c25 + 36), fps, config: SPRING});

  return (
    <AbsoluteFill style={{background: COLORS.accent, alignItems: 'center', justifyContent: 'center'}}>
      <div style={{fontFamily: FONTS.mono, fontSize: 26, letterSpacing: '.2em', color: COLORS.bg, opacity: interpolate(f, [0, 14], [0, 0.8], clamp), marginBottom: 20}}>
        {IDENTITY.brand}
      </div>
      <DirBlur x={v * 320}>
        <div
          style={{
            fontFamily: FONTS.display,
            fontWeight: 900,
            fontSize: vert ? 170 : 190,
            textAlign: 'center',
            letterSpacing: '-0.04em',
            lineHeight: 1,
            color: COLORS.bg,
            whiteSpace: 'nowrap',
            opacity: interpolate(name, [0, 0.2], [0, 1], clamp),
            transform: `translateX(${(1 - name) * -260}px)`,
          }}
        >
          {vert ? IDENTITY.displayName.split(' ').map((w) => <div key={w}>{w}</div>) : IDENTITY.displayName}
        </div>
      </DirBlur>
      <div style={{display: 'flex', alignItems: 'center', gap: 26, marginTop: 46}}>
        <div
          style={{
            padding: '18px 38px',
            borderRadius: 99,
            background: COLORS.bg,
            color: COLORS.white,
            fontFamily: FONTS.display,
            fontWeight: 800,
            fontSize: 44,
            opacity: pill,
            transform: `translateY(${(1 - pill) * 40}px) scale(${0.9 + pill * 0.1})`,
          }}
        >
          {IDENTITY.phone}
        </div>
      </div>
      <div style={{marginTop: 26, fontFamily: FONTS.mono, fontSize: 28, color: COLORS.bg, opacity: url, transform: `translateY(${(1 - url) * 20}px)`}}>
        {IDENTITY.site}
      </div>
    </AbsoluteFill>
  );
};
