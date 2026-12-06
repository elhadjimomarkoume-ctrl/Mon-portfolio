import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, FONTS, SPRING} from '../theme';
import {IDENTITY} from '../content';
import {KineticWords, clamp, ease, useLayout} from '../components/fx';
import {Phone} from '../components/mockups';
import {cue, sceneFrames} from '../timeline';

const TYPE_FROM = 14;
const TYPE_TO = 70;
const SENT_AT = 76;
const DOTS_FROM = 96;
const REPLY_AT = 122;

const Bubble: React.FC<{mine?: boolean; p: number; children: React.ReactNode}> = ({mine, p, children}) => (
  <div style={{display: 'flex', justifyContent: mine ? 'flex-end' : 'flex-start', marginTop: 14}}>
    <div
      style={{
        maxWidth: 260,
        padding: '12px 16px',
        borderRadius: 20,
        borderBottomRightRadius: mine ? 6 : 20,
        borderBottomLeftRadius: mine ? 20 : 6,
        background: mine ? COLORS.accentDeep : 'rgba(255,255,255,.1)',
        color: '#fff',
        fontFamily: FONTS.display,
        fontSize: 19,
        fontWeight: 600,
        lineHeight: 1.3,
        opacity: p,
        transform: `translateY(${(1 - p) * 24}px) scale(${0.85 + p * 0.15})`,
        transformOrigin: mine ? '100% 100%' : '0 100%',
      }}
    >
      {children}
    </div>
  </div>
);

const Chat: React.FC<{f: number; fps: number}> = ({f, fps}) => {
  const msg = IDENTITY.chatFirstMessage;
  const typed = msg.slice(0, Math.floor(interpolate(f, [TYPE_FROM, TYPE_TO], [0, msg.length], clamp)));
  const sent = spring({frame: f - SENT_AT, fps, config: SPRING});
  const dots = f >= DOTS_FROM && f < REPLY_AT;
  const reply = spring({frame: f - REPLY_AT, fps, config: SPRING});
  return (
    <AbsoluteFill style={{background: '#0d1526', fontFamily: FONTS.display}}>
      <div style={{height: 120, padding: '62px 20px 0', display: 'flex', alignItems: 'center', gap: 12, background: '#111c33', borderBottom: '1px solid rgba(255,255,255,.06)'}}>
        <div style={{width: 46, height: 46, borderRadius: 23, background: COLORS.accent, display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: 18, color: COLORS.bg}}>EM</div>
        <div>
          <div style={{fontWeight: 800, fontSize: 19, color: '#fff'}}>Elhadji Momar</div>
          <div style={{fontSize: 14, color: COLORS.success}}>en ligne</div>
        </div>
      </div>
      <div style={{padding: '10px 18px'}}>
        {f >= SENT_AT ? <Bubble mine p={sent}>{msg}</Bubble> : null}
        {dots ? (
          <Bubble p={1}>
            <span style={{display: 'inline-flex', gap: 6}}>
              {[0, 1, 2].map((k) => (
                <span key={k} style={{width: 9, height: 9, borderRadius: 5, background: '#fff', opacity: 0.35 + 0.65 * Math.max(0, Math.sin((f - k * 5) / 4))}} />
              ))}
            </span>
          </Bubble>
        ) : null}
        {f >= REPLY_AT ? <Bubble p={reply}>{IDENTITY.chatReply}</Bubble> : null}
      </div>
      <div style={{position: 'absolute', left: 14, right: 14, bottom: 22, height: 54, borderRadius: 27, background: 'rgba(255,255,255,.08)', display: 'flex', alignItems: 'center', padding: '0 8px 0 20px', gap: 10}}>
        <div style={{flex: 1, fontSize: 17, color: typed && f < SENT_AT ? '#fff' : 'rgba(255,255,255,.4)', whiteSpace: 'nowrap', overflow: 'hidden'}}>
          {f < SENT_AT && typed ? typed : 'Message'}
          {f >= TYPE_FROM && f < SENT_AT ? <span style={{color: COLORS.accent, opacity: Math.floor(f / 14) % 2 ? 0 : 1}}>|</span> : null}
        </div>
        <div style={{width: 40, height: 40, borderRadius: 20, background: COLORS.accentDeep, display: 'grid', placeItems: 'center', transform: `scale(${1 + interpolate(f, [SENT_AT - 4, SENT_AT, SENT_AT + 8], [0, 0.25, 0], clamp)})`}}>
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path d="M3 11.5 L21 3 L13.5 21 L11 13 Z" fill="#fff" />
          </svg>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* Scène 8 (0:33 – 0:38) — Conversation WhatsApp + numéro souligné */
export const Scene8Contact: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {W, v} = useLayout();
  const c22 = cue('s8', 22); // « Écris-moi sur WhatsApp. »
  const c23 = cue('s8', 23); // « Le numéro est juste là. »
  const dur = sceneFrames('s8').duration;
  const phoneIn = spring({frame: f, fps, config: {damping: 18, stiffness: 140, mass: 0.7}});
  const num = spring({frame: f - (c23 - 8), fps, config: SPRING});
  const line = interpolate(f, [c23 + 22, c23 + 52], [0, 1], {...clamp, easing: ease});
  const arrow = interpolate(f, [c23 + 42, c23 + 77], [0, 1], {...clamp, easing: ease});
  const out = interpolate(f, [dur - 22, dur], [0, 1], {...clamp, easing: ease});

  return (
    <AbsoluteFill style={{background: COLORS.bg, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: (v ? 403 : 250) + (1 - phoneIn) * 900, top: v ? 870 : 150, transformOrigin: '0 0', transform: `rotate(${(1 - phoneIn) * -6}deg) scale(${v ? 0.72 : 1})`}}>
        <Phone>
          <Chat f={f} fps={fps} />
        </Phone>
      </div>
      <div style={{position: 'absolute', left: v ? 90 : 780, top: v ? 250 : 260}}>
        <div style={{fontFamily: FONTS.mono, fontSize: 26, letterSpacing: '.16em', color: COLORS.accent, opacity: interpolate(f, [8, 20], [0, 1], clamp)}}>
          {IDENTITY.whatsappLabel}
        </div>
        <div style={{marginTop: 14}}>
          <KineticWords text="ÉCRIS-MOI." delay={c22 + 6} stagger={6} size={v ? 130 : 150} />
        </div>
        <div style={{position: 'relative', marginTop: 40, display: 'inline-block'}}>
          <div style={{fontFamily: FONTS.display, fontWeight: 900, fontSize: v ? 84 : 92, letterSpacing: '-0.01em', color: COLORS.white, opacity: num, transform: `translateY(${(1 - num) * 40}px)`, whiteSpace: 'nowrap'}}>
            {IDENTITY.phone}
          </div>
          <svg width={v ? 860 : 1000} height="40" viewBox="0 0 1000 40" preserveAspectRatio="none" style={{position: 'absolute', left: 0, top: v ? 102 : 112}}>
            <path d="M4 26 C 220 8, 520 34, 990 14" fill="none" stroke={COLORS.accent} strokeWidth="10" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - line} />
          </svg>
          <svg width="240" height="220" viewBox="0 0 240 220" style={v ? {position: 'absolute', left: 560, top: 110, transform: 'scale(0.75) scaleY(-1)'} : {position: 'absolute', right: -230, top: -120}}>
            <path d="M200 10 C 230 120, 150 180, 40 190" fill="none" stroke={COLORS.white} strokeWidth="8" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - arrow} />
            <path d="M70 160 L36 191 L76 210" fill="none" stroke={COLORS.white} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" opacity={arrow > 0.95 ? 1 : 0} />
          </svg>
        </div>
      </div>
      {/* Sortie : rectangle arrondi d'accent depuis la droite (raccord scène 9) */}
      <div style={{position: 'absolute', top: 0, bottom: 0, left: W * (1 - out), width: W, background: COLORS.accent, borderRadius: `${(1 - out) * 120}px 0 0 ${(1 - out) * 120}px`}} />
    </AbsoluteFill>
  );
};
