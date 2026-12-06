'use client';
/* ------------------------------------------------------------------
 * <ShowreelPlayer /> — à utiliser dans Next.js (App Router ou Pages)
 * ou dans n'importe quelle appli React.
 *
 *   import {ShowreelPlayer} from '@/components/showreel/player/ShowreelPlayer';
 *   <ShowreelPlayer />
 *
 * La vidéo est calculée en direct dans le navigateur par @remotion/player :
 * pas de fichier MP4 à héberger.
 * ------------------------------------------------------------------ */
import React, {useEffect, useRef, useState} from 'react';
import {Player, PlayerRef} from '@remotion/player';
import {Showreel, ShowreelProps} from '../src/Showreel';
import {DURATION, FPS, HEIGHT, WIDTH} from '../src/timeline';
import {AUDIO_SRC} from '../src/content';

export type ShowreelPlayerProps = ShowreelProps & {
  className?: string;
  style?: React.CSSProperties;
  /** Lance la lecture quand le lecteur devient visible à l'écran */
  playWhenVisible?: boolean;
  loop?: boolean;
  controls?: boolean;
};

export const ShowreelPlayer: React.FC<ShowreelPlayerProps> = ({
  className,
  style,
  playWhenVisible = true,
  loop = true,
  controls = true,
  ...compositionProps
}) => {
  const ref = useRef<PlayerRef>(null);
  const box = useRef<HTMLDivElement>(null);
  // Les navigateurs bloquent le son en lecture automatique : on démarre muet,
  // un bouton « Activer le son » relance la vidéo depuis le début avec la voix.
  const hasAudio = Boolean(compositionProps.audioSrc ?? AUDIO_SRC);
  const startMuted = playWhenVisible && hasAudio;
  const [muted, setMuted] = useState(startMuted);

  useEffect(() => {
    const p = ref.current;
    if (!p) return;
    const onMute = (e: {detail: {isMuted: boolean}}) => setMuted(e.detail.isMuted);
    p.addEventListener('mutechange', onMute);
    return () => p.removeEventListener('mutechange', onMute);
  }, []);

  const unmute = () => {
    const p = ref.current;
    if (!p) return;
    p.unmute();
    p.seekTo(0);
    p.play();
  };

  useEffect(() => {
    if (!playWhenVisible || !box.current) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        const p = ref.current;
        if (!p) return;
        if (entry.isIntersecting) p.play();
        else p.pause();
      },
      {threshold: 0.5},
    );
    io.observe(box.current);
    return () => io.disconnect();
  }, [playWhenVisible]);

  return (
    <div ref={box} className={className} style={{position: 'relative', width: '100%', aspectRatio: `${WIDTH} / ${HEIGHT}`, borderRadius: 18, overflow: 'hidden', ...style}}>
      <Player
        ref={ref}
        component={Showreel}
        inputProps={compositionProps}
        durationInFrames={DURATION}
        fps={FPS}
        compositionWidth={WIDTH}
        compositionHeight={HEIGHT}
        style={{width: '100%', height: '100%'}}
        controls={controls}
        loop={loop}
        clickToPlay
        doubleClickToFullscreen
        allowFullscreen
        initiallyMuted={startMuted}
        acknowledgeRemotionLicense
      />
      {hasAudio && muted ? (
        <button
          type="button"
          onClick={unmute}
          style={{position: 'absolute', top: 14, left: '50%', transform: 'translateX(-50%)', zIndex: 2, display: 'flex', alignItems: 'center', gap: 8, padding: '9px 16px', borderRadius: 999, border: 0, background: 'rgba(11,17,32,.78)', color: '#fff', font: '600 14px/1 Inter, system-ui, sans-serif', cursor: 'pointer'}}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 5 6 9H2v6h4l5 4V5z" />
            <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />
          </svg>
          Activer le son
        </button>
      ) : null}
    </div>
  );
};

export default ShowreelPlayer;
