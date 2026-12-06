import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, FONTS} from '../theme';
import {PROJECTS} from '../content';
import {DirBlur, clamp, ease, springVelocity, useLayout} from '../components/fx';
import {ProjectVisual} from '../components/mockups';
import {cue, sceneFrames} from '../timeline';

const SCALE = 0.34;

/* Scène 3 (0:14 – 0:17) — Dézoom sur la grille de projets, « MOI. » géant */
export const Scene3Moi: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {W, H, v: vert} = useLayout();
  const COLS = vert ? 3 : 5;
  const ROWS = vert ? 7 : 4;
  const moiAt = cue('s3', 9) + 14; // « Tout ça, c'est moi… »
  const dur = sceneFrames('s3').duration;
  const zoom = interpolate(f, [0, 46], [2.6, 1.08], {...clamp, easing: ease}) - f * 0.0004;
  const moi = spring({frame: f - moiAt, fps, config: {damping: 11, stiffness: 210, mass: 0.7}});
  const v = springVelocity(f, fps, moiAt, {damping: 11, stiffness: 210, mass: 0.7});

  // Sortie : une forme arrondie claire s'étire jusqu'à remplir l'écran (raccord scène 4)
  const out = spring({frame: f - (dur - 30), fps, config: {damping: 20, stiffness: 140, mass: 0.7}});
  const ow = interpolate(out, [0, 1], [0, W + 200]);
  const oh = interpolate(out, [0, 1], [60, H + 200]);

  const cw = 860 * SCALE;
  const ch = 560 * SCALE;
  const gap = 26;
  const gridW = COLS * cw + (COLS - 1) * gap;
  const gridH = ROWS * ch + (ROWS - 1) * gap;

  return (
    <AbsoluteFill style={{background: COLORS.bg, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: W / 2 - gridW / 2, top: H / 2 - gridH / 2, width: gridW, height: gridH, transform: `scale(${zoom})`, transformOrigin: '50% 50%'}}>
        {Array.from({length: COLS * ROWS}).map((_, k) => {
          const pr = PROJECTS[(k * 3 + Math.floor(k / COLS)) % PROJECTS.length];
          const col = k % COLS;
          const row = Math.floor(k / COLS);
          return (
            <div key={k} style={{position: 'absolute', left: col * (cw + gap), top: row * (ch + gap), width: cw, height: ch, borderRadius: 10, overflow: 'hidden'}}>
              <div style={{transform: `scale(${SCALE})`, transformOrigin: '0 0'}}>
                <ProjectVisual kind={pr.kind} media={pr.media} t={400} />
              </div>
            </div>
          );
        })}
      </div>
      <AbsoluteFill style={{background: 'rgba(11,17,32,.62)'}} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
        <DirBlur y={v * 120}>
          <div
            style={{
              fontFamily: FONTS.display,
              fontWeight: 900,
              fontSize: vert ? 330 : 430,
              letterSpacing: '-0.04em',
              lineHeight: 1,
              color: COLORS.accent,
              transform: `scale(${interpolate(moi, [0, 1], [2.3, 1])})`,
              opacity: interpolate(moi, [0, 0.2], [0, 1], clamp),
              textShadow: '0 30px 80px rgba(0,0,0,.45)',
            }}
          >
            MOI.
          </div>
        </DirBlur>
      </AbsoluteFill>
      <div style={{position: 'absolute', left: W / 2 - ow / 2, top: H / 2 - oh / 2, width: ow, height: oh, borderRadius: interpolate(out, [0, 1], [30, 0]), background: COLORS.light}} />
    </AbsoluteFill>
  );
};
