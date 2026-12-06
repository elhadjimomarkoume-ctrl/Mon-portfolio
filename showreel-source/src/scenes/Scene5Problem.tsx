import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, SPRING} from '../theme';
import {KineticWords, clamp, ease, useLayout} from '../components/fx';
import {MiniSite, Phone} from '../components/mockups';
import {cue} from '../timeline';

export const PHONE_RIGHT = {x: 1250, y: 140};
/* Téléphone : maquette réduite et centrée sous le texte */
export const PHONE_V = {x: 403, y: 830, s: 0.72};

/* Scène 5 (0:20 – 0:24) — « LE PLUS DUR ? FAIRE UN SITE » barré, remplacé */
export const Scene5Problem: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {v} = useLayout();
  const size = v ? 100 : 112;
  const c13 = cue('s5', 13);
  const c14 = cue('s5', 14);
  const c15 = cue('s5', 15);
  const strike = interpolate(f, [c15 - 38, c15 - 22], [0, 1], {...clamp, easing: ease});
  const phoneIn = spring({frame: f - 8, fps, config: SPRING});

  return (
    <AbsoluteFill style={{background: COLORS.bg}}>
      <div style={{position: 'absolute', left: v ? 90 : 150, top: v ? 230 : 250}}>
        <KineticWords text="LE PLUS DUR ?" delay={c13 - 2} stagger={6} size={size} />
        <div style={{position: 'relative', marginTop: 18}}>
          <KineticWords text="FAIRE UN SITE" delay={c14 - 12} stagger={6} size={size} style={{opacity: 1 - strike * 0.6}} />
          <div style={{position: 'absolute', left: -10, top: size * 0.464, height: 16, borderRadius: 8, width: strike * size * 7.68, background: COLORS.accent}} />
        </div>
        <div style={{marginTop: 26}}>
          <KineticWords text={"QU'ON Y\nRESTE."} delay={c15 - 8} stagger={6} size={size} color={COLORS.accent} />
        </div>
      </div>
      <div style={{position: 'absolute', left: v ? PHONE_V.x : PHONE_RIGHT.x, top: v ? PHONE_V.y : PHONE_RIGHT.y, transformOrigin: '0 0', transform: `translateY(${(1 - phoneIn) * (v ? 1200 : 900)}px) rotate(${(1 - phoneIn) * 8}deg) scale(${v ? PHONE_V.s : 1})`}}>
        <Phone>
          <MiniSite scroll={Math.max(0, f - 40) * 0.8} />
        </Phone>
      </div>
    </AbsoluteFill>
  );
};
