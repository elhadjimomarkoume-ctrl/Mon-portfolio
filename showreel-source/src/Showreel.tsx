import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {COLORS} from './theme';
import {AUDIO_SRC, IDENTITY} from './content';
import {SceneId, sceneFrames} from './timeline';
import {Camera, Grain, HUD, Subtitles} from './components/fx';
import {Scene1Hook} from './scenes/Scene1Hook';
import {Scene2Projects} from './scenes/Scene2Projects';
import {Scene3Moi} from './scenes/Scene3Moi';
import {Scene4Skills} from './scenes/Scene4Skills';
import {Scene5Problem} from './scenes/Scene5Problem';
import {Scene6Proof} from './scenes/Scene6Proof';
import {Scene7Targets} from './scenes/Scene7Targets';
import {Scene8Contact} from './scenes/Scene8Contact';
import {Scene9Outro} from './scenes/Scene9Outro';

export type ShowreelProps = {
  /** Sous-titres incrustés (utile tant qu'il n'y a pas de voix off) */
  showSubtitles?: boolean;
  /** Métadonnées HUD (titre, SC xx / 09, timecode, progression) */
  showHud?: boolean;
  /** Taille des sous-titres en px de la vidéo (40 par défaut ; plus grand pour un petit écran) */
  subtitleSize?: number;
  /** Piste audio dans /public (remplace AUDIO_SRC de content.ts) */
  audioSrc?: string;
};

const SCENE_COMPONENTS: Record<SceneId, React.FC> = {
  s1: Scene1Hook,
  s2: Scene2Projects,
  s3: Scene3Moi,
  s4: Scene4Skills,
  s5: Scene5Problem,
  s6: Scene6Proof,
  s7: Scene7Targets,
  s8: Scene8Contact,
  s9: Scene9Outro,
};

export const Showreel: React.FC<ShowreelProps> = ({showSubtitles = true, showHud = true, subtitleSize = 40, audioSrc = AUDIO_SRC}) => (
  <AbsoluteFill style={{background: COLORS.bg, overflow: 'hidden'}}>
    <Camera>
      {(Object.keys(SCENE_COMPONENTS) as SceneId[]).map((id) => {
        const {from, duration} = sceneFrames(id);
        const Scene = SCENE_COMPONENTS[id];
        return (
          <Sequence key={id} from={from} durationInFrames={duration} name={id}>
            <Scene />
          </Sequence>
        );
      })}
    </Camera>
    <Grain />
    {showHud ? <HUD title={IDENTITY.hudTitle} /> : null}
    {showSubtitles ? <Subtitles size={subtitleSize} /> : null}
    {audioSrc ? <Audio src={audioSrc.startsWith('http') ? audioSrc : staticFile(audioSrc)} /> : null}
  </AbsoluteFill>
);
