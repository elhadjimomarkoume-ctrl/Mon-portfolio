import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {loadFont as loadMono} from '@remotion/google-fonts/JetBrainsMono';

/* ------------------------------------------------------------------
 * Identité visuelle — reprise du portfolio koume.dev
 * Changer une couleur ici la change dans toute la vidéo.
 * ------------------------------------------------------------------ */
export const COLORS = {
  bg: '#0b1120', // fond nuit du portfolio
  bg2: '#111a2e', // fond des cartes sombres
  white: '#FFFFFF',
  accent: '#39A0E8', // bleu lumineux (rôle « couleur vive »)
  accentDeep: '#168BCB', // bleu du logo (écran final plein cadre)
  sky: '#8fd3ff', // reflets
  navy: '#29285F', // bleu nuit du dégradé du logo
  light: '#F3F6FA', // scène claire (compétences)
  muted: '#94a3b8',
  line: 'rgba(255,255,255,0.12)',
  success: '#22c55e',
};

const inter = loadInter('normal', {weights: ['400', '600', '800', '900'], subsets: ['latin', 'latin-ext']});
const mono = loadMono('normal', {weights: ['400', '700'], subsets: ['latin', 'latin-ext']});

export const FONTS = {
  display: inter.fontFamily, // titres géants, 900
  mono: mono.fontFamily, // métadonnées, timecode
};

/* Courbe « nerveuse » utilisée partout */
export const SPRING = {damping: 14, stiffness: 190, mass: 0.6};
export const SPRING_SOFT = {damping: 20, stiffness: 120, mass: 0.8};
