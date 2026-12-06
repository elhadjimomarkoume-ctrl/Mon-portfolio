import React from 'react';
import {Composition} from 'remotion';
import {Showreel, ShowreelProps} from './Showreel';
import {DURATION, FPS, HEIGHT, WIDTH} from './timeline';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="Showreel"
      component={Showreel as React.FC<Record<string, unknown>>}
      durationInFrames={DURATION}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{showSubtitles: true, showHud: true} satisfies ShowreelProps}
    />
    {/* Version téléphone (Reels, TikTok, statut WhatsApp) : chaque scène est recomposée en 9:16 */}
    <Composition
      id="ShowreelVertical"
      component={Showreel as React.FC<Record<string, unknown>>}
      durationInFrames={DURATION}
      fps={FPS}
      width={HEIGHT}
      height={WIDTH}
      defaultProps={{showSubtitles: true, showHud: true, subtitleSize: 54} satisfies ShowreelProps}
    />
  </>
);
