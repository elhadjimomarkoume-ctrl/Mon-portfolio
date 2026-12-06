import React from 'react';
import {Composition} from 'remotion';
import {Showreel, ShowreelProps} from './Showreel';
import {DURATION, FPS, HEIGHT, WIDTH} from './timeline';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Showreel"
    component={Showreel as React.FC<Record<string, unknown>>}
    durationInFrames={DURATION}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{showSubtitles: true, showHud: true} satisfies ShowreelProps}
  />
);
