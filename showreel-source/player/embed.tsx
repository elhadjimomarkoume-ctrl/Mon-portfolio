/* ------------------------------------------------------------------
 * Version autonome pour un site statique (index.html sans React).
 * `npm run build:player` produit dist/showreel-player.js, puis :
 *
 *   <div id="showreel" data-audio="showreel/voix-off.mp3"></div>
 *   <script src="showreel-player.js" defer></script>
 * ------------------------------------------------------------------ */
import React from 'react';
import {createRoot} from 'react-dom/client';
import {ShowreelPlayer} from './ShowreelPlayer';

const mount = () => {
  document.querySelectorAll<HTMLElement>('[data-showreel], #showreel').forEach((el) => {
    if (el.dataset.mounted) return;
    el.dataset.mounted = '1';
    el.innerHTML = '';
    createRoot(el).render(
      <ShowreelPlayer
        showSubtitles={el.dataset.subtitles !== 'off'}
        showHud={el.dataset.hud !== 'off'}
        // Lecteur étroit (téléphone) : sous-titres agrandis pour rester lisibles
        subtitleSize={el.clientWidth < 520 ? 96 : el.clientWidth < 820 ? 64 : 40}
        playWhenVisible={!window.matchMedia('(prefers-reduced-motion: reduce)').matches}
        // data-audio="showreel/voix-off.mp3" : piste audio servie par le site (chemin depuis la racine)
        {...(el.dataset.audio !== undefined ? {audioSrc: el.dataset.audio} : {})}
      />,
    );
  });
};

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
else mount();
