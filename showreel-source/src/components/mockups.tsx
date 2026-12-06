import React from 'react';
import {Img, OffthreadVideo, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {COLORS, FONTS} from '../theme';
import type {MockKind} from '../content';
import {clamp} from './fx';

/* Données fictives uniquement : ces écrans illustrent le type d'application. */

const UI = {bg: '#f6f8fc', card: '#ffffff', ink: '#0b1a33', muted: '#6b7c93', line: '#e3e9f2', blue: COLORS.accentDeep, sky: '#e8f3fc'};

const grow = (t: number, d: number, len = 24) => interpolate(t, [d, d + len], [0, 1], clamp);

export const BrowserFrame: React.FC<{title: string; children: React.ReactNode; w?: number; h?: number}> = ({title, children, w = 860, h = 560}) => (
  <div style={{width: w, height: h, borderRadius: 22, overflow: 'hidden', background: UI.bg, boxShadow: '0 40px 90px rgba(0,0,0,.55)', display: 'flex', flexDirection: 'column', fontFamily: FONTS.display}}>
    <div style={{height: 46, background: '#e9eef6', display: 'flex', alignItems: 'center', gap: 8, padding: '0 18px', flex: 'none'}}>
      {['#fb7185', '#fbbf24', '#34d399'].map((c) => (
        <div key={c} style={{width: 12, height: 12, borderRadius: 6, background: c}} />
      ))}
      <div style={{marginLeft: 18, flex: 1, height: 26, borderRadius: 13, background: '#fff', color: UI.muted, fontSize: 14, display: 'flex', alignItems: 'center', padding: '0 14px', fontFamily: FONTS.mono}}>{title}</div>
    </div>
    <div style={{flex: 1, display: 'flex', minHeight: 0}}>{children}</div>
  </div>
);

const Side: React.FC<{items: string[]; active: number; brand: string}> = ({items, active, brand}) => (
  <div style={{width: 190, background: UI.ink, color: '#cbd5e1', padding: '22px 16px', display: 'flex', flexDirection: 'column', gap: 6, flex: 'none'}}>
    <div style={{color: '#fff', fontWeight: 900, fontSize: 19, marginBottom: 18}}>{brand}</div>
    {items.map((it, i) => (
      <div key={it} style={{padding: '9px 12px', borderRadius: 10, fontSize: 15, fontWeight: 600, background: i === active ? UI.blue : 'transparent', color: i === active ? '#fff' : '#94a3b8'}}>
        {it}
      </div>
    ))}
  </div>
);

const Kpi: React.FC<{label: string; value: string; t: number; d: number; color?: string}> = ({label, value, t, d, color = UI.ink}) => {
  const p = grow(t, d, 18);
  return (
    <div style={{flex: 1, background: UI.card, borderRadius: 14, padding: '14px 16px', border: `1px solid ${UI.line}`, opacity: p, transform: `translateY(${(1 - p) * 16}px)`}}>
      <div style={{fontSize: 13, color: UI.muted, fontWeight: 600}}>{label}</div>
      <div style={{fontSize: 28, fontWeight: 900, color, marginTop: 4}}>{value}</div>
    </div>
  );
};

const Bars: React.FC<{values: number[]; t: number; d: number; h?: number}> = ({values, t, d, h = 150}) => (
  <div style={{display: 'flex', alignItems: 'flex-end', gap: 10, height: h, padding: '12px 4px 0'}}>
    {values.map((v, i) => (
      <div key={i} style={{flex: 1, height: `${v * grow(t, d + i * 3, 26) * 100}%`, borderRadius: '8px 8px 3px 3px', background: i === values.length - 2 ? UI.blue : '#bcdcf4'}} />
    ))}
  </div>
);

const Row: React.FC<{cells: React.ReactNode[]; t: number; d: number; head?: boolean}> = ({cells, t, d, head}) => {
  const p = head ? 1 : grow(t, d, 14);
  return (
    <div style={{display: 'flex', gap: 10, padding: '10px 14px', borderBottom: `1px solid ${UI.line}`, fontSize: 15, color: head ? UI.muted : UI.ink, fontWeight: head ? 700 : 500, opacity: p, transform: `translateX(${(1 - p) * 20}px)`}}>
      {cells.map((c, i) => (
        <div key={i} style={{flex: i === 0 ? 1.6 : 1}}>
          {c}
        </div>
      ))}
    </div>
  );
};

const Pill: React.FC<{text: string; tone: 'ok' | 'ko' | 'wait' | 'info'}> = ({text, tone}) => {
  const map = {ok: ['#dcfce7', '#15803d'], ko: ['#fee2e2', '#b91c1c'], wait: ['#fef3c7', '#a16207'], info: ['#e0f2fe', '#0369a1']}[tone];
  return <span style={{background: map[0], color: map[1], borderRadius: 99, padding: '3px 10px', fontSize: 13, fontWeight: 700}}>{text}</span>;
};

const Panel: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <div style={{background: UI.card, borderRadius: 14, border: `1px solid ${UI.line}`, overflow: 'hidden', ...style}}>{children}</div>
);

const Main: React.FC<{title: string; children: React.ReactNode}> = ({title, children}) => (
  <div style={{flex: 1, padding: 22, display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0}}>
    <div style={{fontSize: 24, fontWeight: 900, color: UI.ink}}>{title}</div>
    {children}
  </div>
);

const TestsMock: React.FC<{t: number}> = ({t}) => {
  const runs: [string, 'ok' | 'ko' | 'wait'][] = [
    ['Connexion utilisateur', 'ok'],
    ['Création de commande', 'ok'],
    ['Paiement — carte refusée', 'ko'],
    ['Export PDF des rapports', 'ok'],
    ['Agent IA — analyse des échecs', 'wait'],
  ];
  const prog = grow(t, 10, 80);
  return (
    <BrowserFrame title="tests.app/campagnes/sprint-12">
      <Side brand="TestLab" items={['Campagnes', 'Scénarios', 'Rapports', 'Agent IA']} active={0} />
      <Main title="Campagne « Sprint 12 »">
        <div style={{display: 'flex', gap: 12}}>
          <Kpi label="Scénarios" value="48" t={t} d={4} />
          <Kpi label="Réussis" value={`${Math.round(42 * prog)}`} t={t} d={8} color="#15803d" />
          <Kpi label="Échecs" value="3" t={t} d={12} color="#b91c1c" />
        </div>
        <div style={{height: 10, borderRadius: 5, background: UI.line}}>
          <div style={{height: '100%', width: `${prog * 88}%`, borderRadius: 5, background: UI.blue}} />
        </div>
        <Panel>
          <Row head cells={['Scénario', 'Statut']} t={t} d={0} />
          {runs.map(([n, st], i) => (
            <Row key={n} cells={[n, <Pill key="p" text={st === 'ok' ? 'Réussi' : st === 'ko' ? 'Échec' : 'Analyse…'} tone={st} />]} t={t} d={16 + i * 7} />
          ))}
        </Panel>
      </Main>
    </BrowserFrame>
  );
};

const RestoMock: React.FC<{t: number}> = ({t}) => (
  <BrowserFrame title="restogestion.app/tableau-de-bord">
    <Side brand="RestoGestion" items={['Tableau de bord', 'Commandes', 'Stock', 'Ventes']} active={0} />
    <Main title="Aujourd’hui">
      <div style={{display: 'flex', gap: 12}}>
        <Kpi label="Commandes" value="64" t={t} d={4} />
        <Kpi label="Ventes (FCFA)" value="412 500" t={t} d={8} color={UI.blue} />
        <Kpi label="Stock bas" value="2" t={t} d={12} color="#a16207" />
      </div>
      <div style={{display: 'flex', gap: 12, flex: 1, minHeight: 0}}>
        <Panel style={{flex: 1.1, padding: 14}}>
          <div style={{fontSize: 15, fontWeight: 700, color: UI.muted}}>Ventes de la semaine</div>
          <Bars values={[0.45, 0.6, 0.52, 0.78, 0.66, 0.92, 0.7]} t={t} d={14} />
        </Panel>
        <Panel style={{flex: 1}}>
          <Row head cells={['Table', 'Statut']} t={t} d={0} />
          {[
            ['Table 4 — Thiéboudienne ×2', 'ok'],
            ['Table 7 — Yassa poulet', 'wait'],
            ['À emporter — Mafé', 'info'],
          ].map(([n, st], i) => (
            <Row key={n} cells={[n, <Pill key="p" text={st === 'ok' ? 'Servie' : st === 'wait' ? 'En cuisine' : 'Prête'} tone={st as 'ok'}/>]} t={t} d={18 + i * 8} />
          ))}
        </Panel>
      </div>
    </Main>
  </BrowserFrame>
);

const HotelMock: React.FC<{t: number}> = ({t}) => {
  const days = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  const rooms = ['101', '102', '201', '202', '301'];
  const book: Record<string, [number, number, string][]> = {
    '101': [[0, 3, 'M. Diop']],
    '102': [[1, 5, 'Mme Ndiaye']],
    '201': [[0, 2, 'Groupe Sall'], [3, 6, 'M. Fall']],
    '202': [[2, 4, 'Mme Ba']],
    '301': [[4, 6, 'M. Sy']],
  };
  return (
    <BrowserFrame title="hotel.app/planning">
      <Side brand="HôtelPro" items={['Planning', 'Réservations', 'Facturation', 'Chambres']} active={0} />
      <Main title="Planning des chambres">
        <div style={{display: 'flex', gap: 12}}>
          <Kpi label="Taux d’occupation" value="82 %" t={t} d={4} color={UI.blue} />
          <Kpi label="Arrivées" value="6" t={t} d={8} />
          <Kpi label="Départs" value="4" t={t} d={12} />
        </div>
        <Panel style={{padding: 12}}>
          <div style={{display: 'grid', gridTemplateColumns: `60px repeat(${days.length}, 1fr)`, rowGap: 8, fontSize: 14, color: UI.muted, fontWeight: 700}}>
            <div />
            {days.map((d) => (
              <div key={d} style={{textAlign: 'center'}}>{d}</div>
            ))}
            {rooms.map((r, ri) => (
              <React.Fragment key={r}>
                <div style={{color: UI.ink}}>{r}</div>
                <div style={{gridColumn: `2 / span ${days.length}`, position: 'relative', height: 30, background: '#f1f5f9', borderRadius: 8}}>
                  {book[r].map(([a, b, n], bi) => {
                    const p = grow(t, 14 + ri * 5 + bi * 4, 20);
                    return (
                      <div key={bi} style={{position: 'absolute', left: `${(a / days.length) * 100}%`, width: `${((b - a) / days.length) * 100 * p}%`, top: 0, bottom: 0, borderRadius: 8, background: bi % 2 ? '#7cc4f2' : UI.blue, color: '#fff', fontSize: 13, padding: '5px 10px', overflow: 'hidden', whiteSpace: 'nowrap'}}>
                        {n}
                      </div>
                    );
                  })}
                </div>
              </React.Fragment>
            ))}
          </div>
        </Panel>
      </Main>
    </BrowserFrame>
  );
};

const ClinicMock: React.FC<{t: number}> = ({t}) => (
  <BrowserFrame title="clinique.app/rendez-vous">
    <Side brand="CliniCare" items={['Rendez-vous', 'Patients', 'Dossiers', 'Activité']} active={0} />
    <Main title="Rendez-vous du jour">
      <div style={{display: 'flex', gap: 12}}>
        <Kpi label="Rendez-vous" value="23" t={t} d={4} />
        <Kpi label="En salle d’attente" value="5" t={t} d={8} color={UI.blue} />
        <Kpi label="Dossiers mis à jour" value="17" t={t} d={12} />
      </div>
      <Panel>
        <Row head cells={['Heure — Patient (fictif)', 'Service', 'Statut']} t={t} d={0} />
        {[
          ['09:00 — Patient A.', 'Généraliste', 'ok'],
          ['09:30 — Patient B.', 'Pédiatrie', 'ok'],
          ['10:00 — Patient C.', 'Cardiologie', 'wait'],
          ['10:30 — Patient D.', 'Généraliste', 'info'],
        ].map(([a, b, st], i) => (
          <Row key={a} cells={[a, b, <Pill key="p" text={st === 'ok' ? 'Terminé' : st === 'wait' ? 'En cours' : 'À venir'} tone={st as 'ok'} />]} t={t} d={16 + i * 7} />
        ))}
      </Panel>
    </Main>
  </BrowserFrame>
);

const SchoolMock: React.FC<{t: number}> = ({t}) => (
  <BrowserFrame title="ecole.app/classes/3e-b">
    <Side brand="ÉcoleNet" items={['Classes', 'Notes', 'Présence', 'Messages']} active={1} />
    <Main title="3e B — Notes du trimestre">
      <div style={{display: 'flex', gap: 12}}>
        <Kpi label="Moyenne de classe" value="13,4" t={t} d={4} color={UI.blue} />
        <Kpi label="Présence" value="96 %" t={t} d={8} color="#15803d" />
        <Kpi label="Messages parents" value="8" t={t} d={12} />
      </div>
      <div style={{display: 'flex', gap: 12, flex: 1, minHeight: 0}}>
        <Panel style={{flex: 1.2}}>
          <Row head cells={['Élève (fictif)', 'Maths', 'Français']} t={t} d={0} />
          {[
            ['Élève 01', '15', '14'],
            ['Élève 02', '12', '16'],
            ['Élève 03', '17', '13'],
          ].map((r, i) => (
            <Row key={r[0]} cells={r} t={t} d={16 + i * 7} />
          ))}
        </Panel>
        <Panel style={{flex: 1, padding: 14}}>
          <div style={{fontSize: 15, fontWeight: 700, color: UI.muted}}>Évolution</div>
          <Bars values={[0.5, 0.58, 0.62, 0.7, 0.74]} t={t} d={18} h={130} />
        </Panel>
      </div>
    </Main>
  </BrowserFrame>
);

export const AppMock: React.FC<{kind: MockKind; t?: number}> = ({kind, t}) => {
  const frame = useCurrentFrame();
  const tt = t ?? frame;
  if (kind === 'tests') return <TestsMock t={tt} />;
  if (kind === 'resto') return <RestoMock t={tt} />;
  if (kind === 'hotel') return <HotelMock t={tt} />;
  if (kind === 'clinic') return <ClinicMock t={tt} />;
  return <SchoolMock t={tt} />;
};

/* Média réel (image ou vidéo de /public) si fourni, sinon maquette dessinée */
export const ProjectVisual: React.FC<{kind: MockKind; media?: string; t?: number}> = ({kind, media, t}) => {
  if (!media) return <AppMock kind={kind} t={t} />;
  const src = media.startsWith('http') ? media : staticFile(media);
  const style: React.CSSProperties = {width: 860, height: 560, objectFit: 'cover', borderRadius: 22, boxShadow: '0 40px 90px rgba(0,0,0,.55)'};
  return /\.(mp4|webm|mov)$/i.test(media) ? <OffthreadVideo src={src} muted style={style} /> : <Img src={src} style={style} />;
};

/* Téléphone générique */
export const Phone: React.FC<{children: React.ReactNode; w?: number; h?: number; style?: React.CSSProperties}> = ({children, w = 380, h = 780, style}) => (
  <div style={{width: w, height: h, borderRadius: 54, background: '#05080f', padding: 12, boxShadow: '0 50px 100px rgba(0,0,0,.6), inset 0 0 0 2px rgba(255,255,255,.08)', position: 'relative', ...style}}>
    <div style={{position: 'absolute', top: 22, left: '50%', width: 110, height: 30, marginLeft: -55, borderRadius: 16, background: '#05080f', zIndex: 3}} />
    <div style={{width: '100%', height: '100%', borderRadius: 42, overflow: 'hidden', position: 'relative', background: UI.bg}}>{children}</div>
  </div>
);

/* Mini-site affiché dans le téléphone (scènes 5 et 6) — reprend le style du portfolio */
export const MiniSite: React.FC<{scroll: number}> = ({scroll}) => (
  <div style={{position: 'absolute', inset: 0, background: COLORS.bg, fontFamily: FONTS.display, color: '#fff', overflow: 'hidden'}}>
    <div style={{transform: `translateY(${-scroll}px)`}}>
      <div style={{height: 90, display: 'flex', alignItems: 'flex-end', padding: '0 22px 12px', fontWeight: 900, fontSize: 20, color: COLORS.accent}}>koume.dev</div>
      <div style={{padding: '18px 22px'}}>
        <div style={{fontSize: 13, color: COLORS.accent, fontWeight: 700, letterSpacing: '.1em'}}>DISPONIBLE</div>
        <div style={{fontSize: 34, fontWeight: 900, lineHeight: 1.05, marginTop: 10}}>
          Des sites qui
          <br />
          <span style={{color: COLORS.accent}}>retiennent</span>
          <br />
          vos clients.
        </div>
        <div style={{marginTop: 18, width: 170, height: 46, borderRadius: 23, background: `linear-gradient(135deg, ${COLORS.accentDeep}, ${COLORS.navy})`}} />
      </div>
      {Array.from({length: 14}, (_, i) => i).map((i) => (
        <div key={i} style={{margin: '14px 22px', height: 120, borderRadius: 18, background: 'rgba(57,160,232,.12)', border: '1px solid rgba(57,160,232,.3)', padding: 16}}>
          <div style={{width: 40, height: 40, borderRadius: 12, background: COLORS.accentDeep}} />
          <div style={{marginTop: 14, width: '70%', height: 12, borderRadius: 6, background: 'rgba(255,255,255,.7)'}} />
          <div style={{marginTop: 10, width: '50%', height: 10, borderRadius: 5, background: 'rgba(255,255,255,.3)'}} />
        </div>
      ))}
    </div>
  </div>
);
