/* ------------------------------------------------------------------
 * Timings centralisés.
 *
 * PLAN_* = le découpage prévu (40 s), utilisé tant qu'il n'y a pas de voix.
 * Quand une voix off est calée (`npm run caler`), le script écrit
 * src/voice.ts : les scènes s'allongent si la voix en a besoin, et chaque
 * phrase démarre au moment réel où elle est dite. Les animations clés des
 * scènes sont accrochées aux phrases (cue), elles suivent donc la voix.
 * ------------------------------------------------------------------ */
import {VOICE} from './voice';

export const FPS = 60;
export const WIDTH = 1920;
export const HEIGHT = 1080;

export const s = (sec: number) => Math.round(sec * FPS);

export type SceneId = 's1' | 's2' | 's3' | 's4' | 's5' | 's6' | 's7' | 's8' | 's9';
type Theme = 'dark' | 'light' | 'accent';

export const PLAN_DURATION_S = 40;

export const PLAN_SCENES: {id: SceneId; from: number; to: number; theme: Theme}[] = [
  {id: 's1', from: 0, to: 3, theme: 'dark'}, // L'accroche
  {id: 's2', from: 3, to: 14, theme: 'dark'}, // 5 projets
  {id: 's3', from: 14, to: 17, theme: 'dark'}, // MOI.
  {id: 's4', from: 17, to: 20, theme: 'light'}, // Compétences
  {id: 's5', from: 20, to: 24, theme: 'dark'}, // Le plus dur
  {id: 's6', from: 24, to: 28, theme: 'dark'}, // Ça marche
  {id: 's7', from: 28, to: 33, theme: 'dark'}, // T'as…
  {id: 's8', from: 33, to: 38, theme: 'dark'}, // Écris-moi
  {id: 's9', from: 38, to: 40, theme: 'accent'}, // Outro
];

/* Texte dit (et sous-titré), dans l'ordre. Le mot entre *astérisques* est
 * mis en couleur d'accent. `from`/`to` = planning prévu, en secondes. */
export const PLAN_SUBTITLES: {from: number; to: number; text: string}[] = [
  {from: 0.15, to: 0.9, text: 'Bon…'}, // 1
  {from: 0.9, to: 2.2, text: 'Je vais pas te faire un long *discours*.'}, // 2
  {from: 2.2, to: 3.0, text: 'Regarde *plutôt*.'}, // 3
  {from: 3.0, to: 5.2, text: 'Ça, c’est pour *automatiser les tests*.'}, // 4
  {from: 5.2, to: 7.4, text: 'Ça, pour un *restaurant*.'}, // 5
  {from: 7.4, to: 9.6, text: 'Ça, un *hôtel*.'}, // 6
  {from: 9.6, to: 11.8, text: 'Ça, une *clinique*.'}, // 7
  {from: 11.8, to: 14.0, text: 'Et ça, pour une *école*.'}, // 8
  {from: 14.1, to: 17.0, text: 'Tout ça, c’est *moi* qui l’ai conçu.'}, // 9
  {from: 17.1, to: 18.1, text: 'Le *design*,'}, // 10
  {from: 18.1, to: 19.0, text: 'le *code*,'}, // 11
  {from: 19.0, to: 20.0, text: 'les *tests*… tout.'}, // 12
  {from: 20.1, to: 21.8, text: 'Et en vrai, le plus *dur*,'}, // 13
  {from: 21.8, to: 22.9, text: 'c’est pas de faire un *site*.'}, // 14
  {from: 22.9, to: 24.0, text: 'C’est que les gens y *restent*.'}, // 15
  {from: 24.1, to: 25.6, text: 'Toi, par *exemple*…'}, // 16
  {from: 25.6, to: 26.8, text: 't’es encore *là*.'}, // 17
  {from: 26.8, to: 28.0, text: 'Donc ça *marche*, non ?'}, // 18
  {from: 28.1, to: 28.9, text: '*Bref*.'}, // 19
  {from: 28.9, to: 31.4, text: 'T’as un commerce, un resto, une école, une *entreprise* ?'}, // 20
  {from: 31.4, to: 33.0, text: 'Et tu veux un site *comme ça* ?'}, // 21
  {from: 33.1, to: 34.8, text: 'Écris-moi sur *WhatsApp*.'}, // 22
  {from: 34.8, to: 36.4, text: 'Le numéro est juste *là*.'}, // 23
  {from: 36.4, to: 38.0, text: 'On en parle, *tranquille*.'}, // 24
  {from: 38.1, to: 40.0, text: 'Moi, c’est *Elhadji Momar*.'}, // 25
];

/* ---- Timings effectifs (prévus, ou recalés sur la voix) ---- */
export const DURATION_S = VOICE ? VOICE.duration : PLAN_DURATION_S;
export const DURATION = s(DURATION_S);

export const SCENES = PLAN_SCENES.map((sc) => {
  const v = VOICE?.scenes[sc.id];
  return v ? {...sc, from: v[0], to: v[1]} : sc;
});

export const SUBTITLES = PLAN_SUBTITLES.map((sub, i) => {
  const v = VOICE?.lines[i];
  return v ? {...sub, from: v[0], to: v[1]} : sub;
});

/* Durée réellement parlée de la phrase n (s) — sert à répartir des gestes sur la phrase */
export const lineLength = (n: number) => {
  const v = VOICE?.lines[n - 1];
  return v ? v[3] : PLAN_SUBTITLES[n - 1].to - PLAN_SUBTITLES[n - 1].from;
};

export const sceneFrames = (id: SceneId) => {
  const sc = SCENES.find((x) => x.id === id)!;
  return {from: s(sc.from), duration: s(sc.to) - s(sc.from)};
};

/* Image (locale à la scène) où commence la phrase n (1 à 25) */
export const cue = (id: SceneId, n: number) => s(SUBTITLES[n - 1].from) - sceneFrames(id).from;

/* Temps forts : petite secousse caméra, accrochée aux phrases (secondes absolues) */
const at = (n: number, d: number) => SUBTITLES[n - 1].from + d;
export const HITS = [at(3, 0.35), at(9, 0.25), at(15, -0.5), at(18, 0.1), at(21, 0), at(25, 0.15)];
