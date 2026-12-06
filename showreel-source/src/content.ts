/* ------------------------------------------------------------------
 * Contenu de la vidéo — tout ce qui est personnel est ici.
 * Les projets viennent du portfolio. Pour remplacer une maquette
 * dessinée par une vraie capture ou vidéo, renseigner `media`
 * (fichier placé dans /public, ex. 'projets/resto.mp4').
 * ------------------------------------------------------------------ */
export type MockKind = 'tests' | 'resto' | 'hotel' | 'clinic' | 'school';

export type Project = {
  number: string;
  title: [string, string]; // deux lignes
  badges: [string, string];
  kind: MockKind; // maquette dessinée utilisée si `media` est vide
  media?: string; // image (.jpg/.png/.webp) ou vidéo (.mp4/.webm)
};

export const PROJECTS: Project[] = [
  {number: '01', title: ['PLATEFORME', 'DE TESTS IA'], badges: ['WEB APP', 'PLAYWRIGHT'], kind: 'tests'},
  {number: '02', title: ['RESTO', 'GESTION'], badges: ['GESTION', 'DAKAR'], kind: 'resto'},
  {number: '03', title: ['GESTION', 'HÔTELIÈRE'], badges: ['RÉSERVATIONS', 'WEB'], kind: 'hotel'},
  {number: '04', title: ['GESTION DE', 'CLINIQUE'], badges: ['DOSSIERS', 'RDV'], kind: 'clinic'},
  {number: '05', title: ['GESTION', 'SCOLAIRE'], badges: ['NOTES', 'PRÉSENCE'], kind: 'school'},
];

export const SKILLS = [
  {n: '01', label: 'LE DESIGN', kind: 'design' as const},
  {n: '02', label: 'LE CODE', kind: 'code' as const},
  {n: '03', label: 'LES TESTS', kind: 'tests' as const},
];

export const TARGETS = ['UN COMMERCE', 'UN RESTAURANT', 'UNE ÉCOLE', 'UNE ENTREPRISE'];

export const IDENTITY = {
  firstName: 'Elhadji',
  displayName: 'ELHADJI MOMAR',
  brand: 'KOUME.DEV',
  whatsappLabel: 'WHATSAPP',
  phone: '+221 77 526 92 20',
  site: 'mon-portfolio-sandy-ten.vercel.app',
  hudTitle: 'KOUME.DEV — SÉLECTION 2026',
  chatFirstMessage: 'Salut Elhadji, j’ai un projet.',
  chatReply: 'Avec plaisir, on en parle !',
};

/* Piste audio facultative (voix off + musique), placée dans /public.
 * Laisser vide : la vidéo reste muette, les sous-titres portent le texte. */
export const AUDIO_SRC = 'voix-off-calee.wav';
