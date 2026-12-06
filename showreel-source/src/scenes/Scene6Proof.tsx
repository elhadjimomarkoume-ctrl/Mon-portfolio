import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, FONTS, SPRING} from '../theme';
import {DirBlur, KineticWords, clamp, ease} from '../components/fx';
import {MiniSite, Phone} from '../components/mockups';
import {PHONE_RIGHT} from './Scene5Problem';
import {cue, sceneFrames} from '../timeline';

const R = 220;
const C = 2 * Math.PI * R;

/* Scène 6 (0:24 – 0:28) — Le chrono tourne, « ÇA MARCHE. » */
export const Scene6Proof: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const c18 = cue('s6', 18); // « Donc ça marche, non ? »
  const dur = sceneFrames('s6').duration;
  const move = spring({frame: f, fps, config: {damping: 18, stiffness: 120, mass: 0.8}});
  const phoneX = interpolate(move, [0, 1], [PHONE_RIGHT.x, 230]);
  const ringIn = spring({frame: f - 14, fps, config: SPRING});
  const fill = interpolate(f, [16, c18 - 8], [0, 1], clamp);
  // Vrai temps écoulé depuis le début de la vidéo (figé quand la coche arrive)
  const sec = Math.floor((sceneFrames('s6').from + Math.min(f, c18 - 6)) / fps);
  const done = spring({frame: f - (c18 - 6), fps, config: {damping: 11, stiffness: 220, mass: 0.6}});
  const check = interpolate(f, [c18 - 2, c18 + 14], [0, 1], {...clamp, easing: ease});
  const out = interpolate(f, [dur - 18, dur], [0, 1], {...clamp, easing: ease});

  return (
    <AbsoluteFill style={{background: COLORS.bg}}>
      <DirBlur x={out * 24} style={{position: 'absolute', inset: 0, transform: `translateX(${-out * 700}px)`, opacity: 1 - out}}>
        <div style={{position: 'absolute', left: phoneX, top: PHONE_RIGHT.y}}>
          <Phone>
            <MiniSite scroll={(f + 200) * 0.8} />
          </Phone>
        </div>
        <div style={{position: 'absolute', left: 1180 - R, top: 470 - R, width: R * 2, height: R * 2, transform: `scale(${ringIn})`}}>
          <div style={{position: 'absolute', top: -70, left: 0, right: 0, textAlign: 'center', fontFamily: FONTS.mono, fontSize: 22, letterSpacing: '.16em', color: COLORS.muted, opacity: 1 - done}}>
            TU REGARDES DEPUIS
          </div>
          <svg width={R * 2} height={R * 2} viewBox={`0 0 ${R * 2} ${R * 2}`} style={{position: 'absolute', inset: 0}}>
            <circle cx={R} cy={R} r={R - 14} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth={20} />
            <circle
              cx={R}
              cy={R}
              r={R - 14}
              fill="none"
              stroke={COLORS.accent}
              strokeWidth={20}
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - fill)}
              transform={`rotate(-90 ${R} ${R})`}
            />
            <circle cx={R} cy={R} r={(R - 4) * done} fill={COLORS.accent} />
            <path
              d={`M ${R - 80} ${R + 4} L ${R - 22} ${R + 60} L ${R + 92} ${R - 66}`}
              fill="none"
              stroke="#fff"
              strokeWidth={30}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={320}
              strokeDashoffset={320 * (1 - check)}
            />
          </svg>
          <div style={{position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontFamily: FONTS.display, fontWeight: 900, fontSize: 120, color: COLORS.white, opacity: 1 - done, letterSpacing: '-0.02em'}}>
            00:{String(sec).padStart(2, '0')}
          </div>
        </div>
        <div style={{position: 'absolute', left: 1180 - 420, width: 840, top: 740, display: 'flex', justifyContent: 'center'}}>
          <KineticWords text="ÇA MARCHE." delay={c18 + 4} stagger={6} size={100} />
        </div>
      </DirBlur>
    </AbsoluteFill>
  );
};
