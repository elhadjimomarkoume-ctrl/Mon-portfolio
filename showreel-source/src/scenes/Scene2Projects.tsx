import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, FONTS, SPRING} from '../theme';
import {PROJECTS} from '../content';
import {DirBlur, KineticWords, clamp, ease, springVelocity} from '../components/fx';
import {ProjectVisual} from '../components/mockups';
import {cue, sceneFrames} from '../timeline';

const CARD = {x: 1000, y: 260, w: 860, h: 560};

/* Scène 2 (0:03 – 0:14) — 5 projets en slides rapides */
export const Scene2Projects: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const total = sceneFrames('s2').duration;
  // Une slide par phrase (phrases 4 à 8) : chaque projet arrive quand il est nommé
  const starts = PROJECTS.map((_, k) => (k === 0 ? 0 : cue('s2', 4 + k) - 6));
  let i = 0;
  while (i < PROJECTS.length - 1 && f >= starts[i + 1]) i++;
  const per = (i < PROJECTS.length - 1 ? starts[i + 1] : total) - starts[i];
  const t = f - starts[i];
  const p = PROJECTS[i];
  const last = i === PROJECTS.length - 1;

  // Entrée de la carte : depuis le plein écran pour le 1er projet, depuis le bas sinon
  const cardIn = spring({frame: t, fps, config: SPRING});
  const vIn = springVelocity(f, fps, starts[i]);
  const exitT = interpolate(t, [per - 14, per], [0, 1], {...clamp, easing: ease});
  const exitY = last ? 0 : -exitT * 900;

  // Raccord scène 1 -> 2 : le rectangle plein écran se rétracte en carte
  const shrink = i === 0 ? spring({frame: t, fps, config: {damping: 20, stiffness: 150, mass: 0.7}}) : 1;
  const rx = interpolate(shrink, [0, 1], [0, CARD.x]);
  const ry = interpolate(shrink, [0, 1], [0, CARD.y]);
  const rw = interpolate(shrink, [0, 1], [1920, CARD.w]);
  const rh = interpolate(shrink, [0, 1], [1080, CARD.h]);
  const mockOpacity = i === 0 ? interpolate(t, [12, 26], [0, 1], clamp) : 1;
  const cardY = i === 0 ? 0 : (1 - cardIn) * 760;

  const ghost = `${p.title[0]} ${p.title[1]}`;
  const leftOut = interpolate(t, [per - 12, per], [0, 1], {...clamp, easing: ease});

  return (
    <AbsoluteFill style={{background: COLORS.bg, overflow: 'hidden'}}>
      {/* Duplicata géant très transparent */}
      <div
        style={{
          position: 'absolute',
          top: 300,
          left: 0,
          whiteSpace: 'nowrap',
          fontFamily: FONTS.display,
          fontWeight: 900,
          fontSize: 380,
          color: COLORS.white,
          opacity: 0.045,
          transform: `translateX(${interpolate(t, [0, per], [260, -520])}px)`,
        }}
      >
        {ghost}
      </div>

      {/* Colonne gauche */}
      <div style={{position: 'absolute', left: 150, top: 300, opacity: 1 - leftOut, transform: `translateX(${-leftOut * 160}px)`}}>
        <div style={{fontFamily: FONTS.mono, fontSize: 30, color: COLORS.accent, letterSpacing: '.1em', marginBottom: 18, opacity: interpolate(t, [0, 8], [0, 1], clamp)}}>
          {p.number} — PROJET
        </div>
        <KineticWords key={i} text={`${p.title[0]}\n${p.title[1]}`} delay={4} stagger={5} size={106} from="right" lineHeight={1.02} accentWords={[p.title[1].split(' ').pop()!]} />
        <div style={{display: 'flex', gap: 14, marginTop: 34}}>
          {p.badges.map((b, bi) => {
            const bp = spring({frame: t - 18 - bi * 5, fps, config: SPRING});
            return (
              <div
                key={b}
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 22,
                  color: COLORS.white,
                  padding: '8px 18px',
                  border: `2px solid rgba(255,255,255,.28)`,
                  borderRadius: 99,
                  opacity: bp,
                  transform: `translateY(${(1 - bp) * 20}px)`,
                }}
              >
                {b}
              </div>
            );
          })}
        </div>
      </div>

      {/* Carte projet */}
      <DirBlur y={i === 0 ? 0 : vIn * 140 + (exitT > 0 && exitT < 1 ? 18 : 0)} style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080}}>
        <div style={{position: 'absolute', left: rx, top: ry + cardY + exitY, width: rw, height: rh, borderRadius: interpolate(shrink, [0, 1], [0, 22]), background: COLORS.accent, overflow: 'hidden'}}>
          <div style={{opacity: mockOpacity, transform: `scale(${rw / CARD.w})`, transformOrigin: '0 0'}}>
            <ProjectVisual kind={p.kind} media={p.media} t={t} />
          </div>
        </div>
      </DirBlur>

      {/* Compteur de slides */}
      <div style={{position: 'absolute', left: 150, bottom: 190, display: 'flex', gap: 10}}>
        {PROJECTS.map((_, k) => (
          <div key={k} style={{width: k === i ? 46 : 14, height: 6, borderRadius: 3, background: k === i ? COLORS.accent : 'rgba(255,255,255,.22)'}} />
        ))}
      </div>
    </AbsoluteFill>
  );
};
