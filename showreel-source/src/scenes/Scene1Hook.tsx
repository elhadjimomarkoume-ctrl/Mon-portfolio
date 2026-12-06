import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS} from '../theme';
import {KineticWords, clamp, ease} from '../components/fx';
import {cue} from '../timeline';

/* Scène 1 (0:00 – 0:03) — L'accroche
 * Un point bleu pulse, la phrase arrive mot par mot, puis le point
 * s'étire en barre et en rectangle plein écran (raccord avec la scène 2). */
export const Scene1Hook: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pulse = 1 + Math.sin(f / 5) * 0.22;
  const c3 = cue('s1', 3); // « Regarde plutôt. »

  const textOut = interpolate(f, [c3 - 28, c3 - 10], [0, 1], {...clamp, easing: ease});
  const bar = spring({frame: f - (c3 - 20), fps, config: {damping: 16, stiffness: 160, mass: 0.7}});
  const fill = spring({frame: f - (c3 + 6), fps, config: {damping: 18, stiffness: 140, mass: 0.7}});

  const w = interpolate(bar, [0, 1], [26, 900]) + interpolate(fill, [0, 1], [0, 1920 - 900]);
  const h = interpolate(fill, [0, 1], [26, 1080]);
  const r = interpolate(fill, [0, 1], [13, 0]);
  const dotY = interpolate(f, [0, 30], [540, 540]);

  return (
    <AbsoluteFill style={{background: COLORS.bg}}>
      <div
        style={{
          position: 'absolute',
          left: 960 - w / 2,
          top: dotY - h / 2,
          width: w,
          height: h,
          borderRadius: r,
          background: COLORS.accent,
          transform: bar < 0.01 ? `scale(${pulse})` : undefined,
          boxShadow: `0 0 ${40 + Math.sin(f / 5) * 18}px rgba(57,160,232,.55)`,
        }}
      />
      <div style={{position: 'absolute', left: 150, top: 250, opacity: 1 - textOut, transform: `translateX(${-textOut * 220}px)`, filter: textOut > 0.02 ? `blur(${textOut * 10}px)` : undefined}}>
        <KineticWords text={'JE VAIS PAS TE FAIRE\nUN LONG DISCOURS.'} delay={16} stagger={7} size={128} accentWords={['DISCOURS']} from="bottom" />
      </div>
    </AbsoluteFill>
  );
};
