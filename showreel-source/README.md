# Showreel koume.dev — 40 s, 1920×1080, 60 i/s

Vidéo motion design en React (Remotion 4). Elle se lit directement dans une page web avec `@remotion/player` ou s'exporte en MP4.

## Structure

```
src/
  theme.ts        couleurs + polices + ressorts   ← changer la palette ici
  timeline.ts     durée, découpage des 9 scènes, temps forts, sous-titres  ← recaler ici
  content.ts      projets, compétences, cibles, identité, piste audio  ← tout le texte perso
  Showreel.tsx    assemblage (scènes + caméra + HUD + sous-titres + grain + audio)
  Root.tsx        composition « Showreel » pour Remotion Studio / export
  components/
    fx.tsx        mots cinétiques, flou directionnel, caméra, HUD, sous-titres, curseur
    mockups.tsx   maquettes d'applis (données fictives), téléphone, mini-site
  scenes/         Scene1Hook … Scene9Outro (une scène = un fichier)
player/
  ShowreelPlayer.tsx  composant prêt pour Next.js / React
  embed.tsx           version autonome pour un site HTML statique
dist/
  showreel-player.js  le lecteur compilé (npm run build:player)
  preview.html        page de test du lecteur
public/               vos images, vidéos et musique
```

| Scène | Temps | Contenu |
|---|---|---|
| 01 | 0–3 s | « JE VAIS PAS TE FAIRE UN LONG DISCOURS. » → le point devient barre puis plein écran |
| 02 | 3–14 s | 5 projets, une slide chacun (carte + titre cinétique + badges) |
| 03 | 14–17 s | dézoom sur la grille des projets, « MOI. » géant |
| 04 | 17–20 s | fond clair : le design, le code, les tests |
| 05 | 20–24 s | « LE PLUS DUR ? FAIRE UN SITE » barré → « QU'ON Y RESTE. » |
| 06 | 24–28 s | chrono 00:25 → 00:27, coche, « ÇA MARCHE. » |
| 07 | 28–33 s | « T'AS… » le curseur coche commerce / resto / école / entreprise → « COMME ÇA ? » |
| 08 | 33–38 s | conversation WhatsApp + numéro souligné |
| 09 | 38–40 s | signature : nom, numéro, site |

## Personnaliser

- **Couleurs** : `src/theme.ts` → `COLORS`. Elles reprennent le portfolio (`#0b1120`, `#168BCB`, `#39A0E8`, `#8fd3ff`, `#29285F`). Changez `accent` pour changer la couleur dominante.
- **Vos visuels de projets** : placez un fichier dans `public/` (ex. `public/projets/resto.mp4` ou `.jpg`) puis, dans `src/content.ts`, ajoutez `media: 'projets/resto.mp4'` au projet. Sans `media`, la maquette dessinée est utilisée. Format conseillé : 1720×1120 (ratio de la carte 860×560).
- **Voix off** : voir la section « Enregistrer et caler la voix off » ci-dessous. Une autre piste (musique…) peut être indiquée dans `AUDIO_SRC` (`src/content.ts`) ou passée au lecteur via `audioSrc`.
- **Timings** : le planning prévu est dans `src/timeline.ts` (`PLAN_SCENES`, `PLAN_SUBTITLES`). Les animations clés de chaque scène sont accrochées aux phrases (`cue`), elles suivent donc la voix.
- **Sans sous-titres ou sans HUD** : props `showSubtitles={false}` / `showHud={false}`.

## Enregistrer et caler la voix off

1. `npm run build:recorder`, puis ouvrir `dist/enregistrer.html` via le petit serveur local fourni (`python scripts/serve.py 5178 dist`) **dans Chrome ou Edge** : http://localhost:5178/enregistrer.html
2. Choisir le micro de l’ordinateur ou un micro filaire. Éviter les écouteurs Bluetooth : leur micro enregistre en qualité téléphone.
3. Pour chaque phrase : appuyer sur **Espace**, puis la dire. Après la dernière, Espace pour terminer. Télécharger `voix-off.wav`.
4. Copier le fichier dans `public/voix-off.wav`, puis :

```powershell
npm run caler
```

Le script trouve chaque phrase et garde la prise d’un seul tenant (rythme et respirations d’origine) : ce sont les scènes qui se calent sur la voix. Un court silence n’est ajouté qu’entre deux scènes, dans une pause, si une scène serait trop courte pour ses animations. Il écrit `public/voix-off-calee.wav` et `src/voice.ts` ; la durée de la vidéo suit donc celle de la voix. Option `--cases` : poser chaque phrase dans sa case prévue (plus haché). Pour revenir à la version muette de 40 s : `npm run caler:reset`.

## Prévisualiser et exporter en MP4

```powershell
npm install
```

```powershell
npm run studio
```

```powershell
npm run render
```

`npm run render` écrit `out/showreel.mp4` (H.264, CRF 17). Version téléphone 9:16 (1080×1920, chaque scène recomposée) : `npm run render:vertical` → `out/showreel-vertical.mp4`. Au premier export, Remotion télécharge son navigateur de rendu (Chrome Headless Shell).

## Mettre à jour le portfolio (ce dépôt)

Ce dossier est le code source du showreel affiché sur le site. Il n’est pas publié par Vercel (voir `.vercelignore` à la racine).

```powershell
cd showreel-source
```

```powershell
npm install
```

```powershell
npm run caler
```

```powershell
npm run build:player
```

Puis remplacer les deux fichiers servis par le site :
- `dist/showreel-player.js` → `../showreel/showreel-player.js`
- la voix en MP3 → `../showreel/voix-off.mp3`, par exemple :

```powershell
ffmpeg -y -i public/voix-off-calee.wav -ac 1 -c:a libmp3lame -b:a 128k ../showreel/voix-off.mp3
```

`public/voix-off.wav` est la prise actuelle (message WhatsApp, avec les débuts de phrase repérés). `npm run caler` en refait la piste calée `public/voix-off-calee.wav` (non versionnée).

## Intégrer dans Next.js / React

1. Installer les paquets :

```powershell
npm install remotion @remotion/player @remotion/google-fonts
```

2. Copier `src/` et `player/ShowreelPlayer.tsx` dans le projet, par exemple sous `components/showreel/` (en gardant `src/` et `player/` côte à côte).
3. Utiliser le composant (il porte déjà `'use client'`) :

```tsx
import dynamic from 'next/dynamic';

const ShowreelPlayer = dynamic(() => import('@/components/showreel/player/ShowreelPlayer'), {ssr: false});

export default function Page() {
  return <ShowreelPlayer />; // lecture auto quand visible, en boucle, avec contrôles
}
```

Options : `showSubtitles`, `showHud`, `audioSrc`, `playWhenVisible`, `loop`, `controls`, `className`, `style`. Les fichiers de `public/` de Next.js sont trouvés tels quels.

## Intégrer dans le portfolio actuel (HTML statique)

```powershell
npm run build:player
```

Copier `dist/showreel-player.js` à la racine du site, puis dans `index.html` :

```html
<div id="showreel"></div>
<script src="showreel-player.js" defer></script>
```

Options par attributs : `data-subtitles="off"`, `data-hud="off"`. Le fichier pèse environ 680 Ko (React + Remotion + polices).

## Licence Remotion

Remotion est gratuit pour un particulier ou une entreprise de 3 personnes au plus ; au-delà, une licence entreprise est demandée (remotion.pro). Le lecteur est configuré avec `acknowledgeRemotionLicense` sur cette base.
