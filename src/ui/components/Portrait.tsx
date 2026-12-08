import { memo } from 'react';
import type { Portrait as PortraitData } from '../../content/coworkers';

const O = '#1B1D22';

const HAIR: Record<Exclude<PortraitData['hair'], 'none'>, string> = {
  short: 'M28 50 C26 24 74 24 72 50 C66 38 56 35 48 37 C40 37 33 40 28 50Z',
  long: 'M27 54 C24 22 76 22 73 54 L76 84 L64 80 L66 48 C58 38 42 38 34 48 L36 80 L24 84Z',
  bald: 'M29 54 C28 44 31 40 34 42 L33 56Z M71 54 C72 44 69 40 66 42 L67 56Z',
  bun: 'M28 50 C26 26 74 26 72 50 C64 38 36 38 28 50Z M41 26 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0Z',
  spiky: 'M28 50 L30 30 L38 35 L42 23 L50 32 L57 22 L62 34 L70 28 L72 50 C62 39 38 39 28 50Z',
  curly: 'M26 54 C20 44 26 28 36 28 C40 20 60 20 64 28 C74 28 80 44 74 54 C70 44 60 38 50 38 C40 38 30 44 26 54Z',
};

const MOUTH: Record<PortraitData['mouth'], string> = {
  smile: 'M43 68 Q50 74 57 68',
  flat: 'M44 70 H56',
  smirk: 'M43 70 Q52 72 57 66',
  tired: 'M44 71 Q50 67 56 71',
};

/** Data-driven cartoon face built from parts (head, hair, glasses, suit, tie). */
export const Portrait = memo(function Portrait({ p, height = 118, bg }: { p: PortraitData; height?: number; bg?: string }) {
  return (
    <svg width="100%" height={height} viewBox="0 0 100 118" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      {bg && <rect width="100" height="118" fill={bg} />}
      {p.extra === 'dogears' && (
        <path d="M26 40 C14 44 14 70 24 74 C30 66 30 52 32 44Z M74 40 C86 44 86 70 76 74 C70 66 70 52 68 44Z" fill="#8A5530" stroke={O} strokeWidth="3" />
      )}
      <path d="M10 118 C12 90 30 82 50 82 C70 82 88 90 90 118Z" fill={p.suit} stroke={O} strokeWidth="3" />
      <path d="M40 83 L50 102 L60 83Z" fill="#FFFFFF" stroke={O} strokeWidth="2" />
      {!p.noTie && <path d="M47 86 L53 86 L55 106 L50 112 L45 106Z" fill={p.tie} stroke={O} strokeWidth="2" />}
      {p.badge && (
        <>
          <path d="M43 84 L47 101 M57 84 L53 101" stroke="#4AA8F0" strokeWidth="2.6" fill="none" />
          <rect x="43" y="100" width="14" height="10" rx="1.5" fill="#FFFFFF" stroke={O} strokeWidth="2" />
          <path d="M46 104 H54" stroke="#4AA8F0" strokeWidth="2" />
        </>
      )}
      {p.pocket && <path d="M64 99 H74 L72 92 L69 96 L66 92Z" fill="#FFFFFF" stroke={O} strokeWidth="2" strokeLinejoin="round" />}
      {p.extra === 'antenna' ? (
        <>
          <path d="M50 29 V16" stroke={O} strokeWidth="3" />
          <circle cx="50" cy="14" r="4" fill="#E0402E" stroke={O} strokeWidth="2.5" />
          <rect x="29" y="30" width="42" height="48" rx="12" fill={p.skin} stroke={O} strokeWidth="3" />
        </>
      ) : (
        <ellipse cx="50" cy="54" rx="21" ry="25" fill={p.skin} stroke={O} strokeWidth="3" />
      )}
      {p.extra === 'dogears' && <ellipse cx="50" cy="64" rx="6" ry="4.5" fill={O} />}
      {p.hair !== 'none' && <path d={HAIR[p.hair]} fill={p.hairColor} stroke={O} strokeWidth="3" strokeLinejoin="round" />}
      <circle cx="42" cy="55" r="2.6" fill={O} />
      <circle cx="58" cy="55" r="2.6" fill={O} />
      {p.glasses && p.extra !== 'sunglasses' && (
        <path d="M36 55 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 M52 55 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 M48 55 H52" fill="none" stroke={O} strokeWidth="2.4" />
      )}
      {p.extra === 'sunglasses' && <path d="M34 50 H66 V56 Q63 62 56 60 L52 54 H48 L44 60 Q37 62 34 56Z" fill={O} />}
      {p.extra === 'headset' && (
        <>
          <path d="M28 54 C26 28 74 28 72 54" fill="none" stroke={O} strokeWidth="3.5" />
          <rect x="24" y="50" width="8" height="12" rx="3" fill="#4AA8F0" stroke={O} strokeWidth="2.5" />
          <path d="M28 62 Q32 72 42 72" fill="none" stroke={O} strokeWidth="2.5" />
        </>
      )}
      <path d={MOUTH[p.mouth]} fill="none" stroke={O} strokeWidth="2.6" strokeLinecap="round" />
      {p.crown && (
        <path d="M33 33 L35 15 L43 24 L50 11 L57 24 L65 15 L67 33Z" fill="#F6C343" stroke={O} strokeWidth="2.6" strokeLinejoin="round" />
      )}
    </svg>
  );
});

const PLAYER_BASE: PortraitData = {
  hair: 'short',
  hairColor: '#5A3A22',
  skin: '#F2C9A0',
  suit: '#2E3A55',
  tie: '#D94C3D',
  glasses: false,
  mouth: 'smile',
};

/** The player's avatar ("boss" box top-left), one look per rank: it dresses up as you climb. */
export const PLAYER_PORTRAITS: { bg: string; p: PortraitData }[] = [
  // Intern: shirt, no tie, visitor lanyard.
  { bg: '#BFD3EA', p: { ...PLAYER_BASE, suit: '#8FB8E8', noTie: true, badge: true, mouth: 'tired' } },
  // Junior Associate: cardigan and a first (clip-on) tie.
  { bg: '#BFD3EA', p: { ...PLAYER_BASE, suit: '#8A8F99', tie: '#4AA8F0', badge: true } },
  // Associate: first real suit.
  { bg: '#C6DDF0', p: { ...PLAYER_BASE, suit: '#4A5A80', tie: '#4AA8F0' } },
  // Senior Associate: power-red tie.
  { bg: '#C6DDF0', p: { ...PLAYER_BASE, suit: '#2E3A55', tie: '#D94C3D' } },
  // Team Lead: always on a call.
  { bg: '#CDE8D2', p: { ...PLAYER_BASE, suit: '#2E3A55', tie: '#D94C3D', extra: 'headset' } },
  // Manager: glasses for reading dashboards.
  { bg: '#CDE8D2', p: { ...PLAYER_BASE, suit: '#3A3A48', tie: '#9E7BEA', glasses: true, mouth: 'flat' } },
  // Senior Manager: gold tie.
  { bg: '#E3D6F5', p: { ...PLAYER_BASE, suit: '#26304A', tie: '#F6C343', glasses: true } },
  // Director: black suit and a pocket square.
  { bg: '#E3D6F5', p: { ...PLAYER_BASE, suit: '#22252C', tie: '#D94C3D', glasses: true, pocket: true, mouth: 'smirk' } },
  // VP: sunglasses indoors.
  { bg: '#F5DDC4', p: { ...PLAYER_BASE, suit: '#22252C', tie: '#F6C343', extra: 'sunglasses', pocket: true, mouth: 'smirk' } },
  // SVP: burgundy suit, first grey hairs.
  { bg: '#F5DDC4', p: { ...PLAYER_BASE, hairColor: '#7A6A5E', suit: '#6B2737', tie: '#F6C343', glasses: true, pocket: true, mouth: 'smirk' } },
  // C-level: silver fox.
  { bg: '#F7E7A6', p: { ...PLAYER_BASE, hairColor: '#B8B8BE', suit: '#1E1E24', tie: '#F6C343', extra: 'sunglasses', pocket: true, mouth: 'smirk' } },
  // CEO: the crown.
  { bg: '#F6C343', p: { ...PLAYER_BASE, hairColor: '#B8B8BE', suit: '#14141A', tie: '#F6C343', glasses: true, pocket: true, crown: true, mouth: 'smile' } },
];

/** Reptilian ranks (after CEO) reuse the same outfits, with scales. */
const REPTILIAN_SKIN = '#8CC66A';
const REPTILIAN_BG = '#B9E3A4';

export function playerPortrait(rank: number): { bg: string; p: PortraitData } {
  const r = Math.max(0, rank);
  const look = PLAYER_PORTRAITS[Math.min(r % PLAYER_PORTRAITS.length, PLAYER_PORTRAITS.length - 1)];
  return r < PLAYER_PORTRAITS.length ? look : { bg: REPTILIAN_BG, p: { ...look.p, skin: REPTILIAN_SKIN } };
}
