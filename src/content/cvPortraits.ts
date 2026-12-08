import type { Portrait } from './coworkers';
import { TIER_COUNT } from './departments';

const SKIN = ['#F2C9A0', '#E0AC7E', '#C68A5C', '#8D5A3B', '#F7D7B5', '#A86F48', '#5E3B26'];
const HAIR_COLOR = ['#2B1D14', '#5A3A22', '#C9822B', '#E8C35A', '#7A7F88', '#B23A2E', '#1B1D22', '#D9D9D9'];
const SUIT = ['#2E3A55', '#4A5568', '#6B3FA0', '#2F6F4E', '#8A4B2A', '#1F4E79', '#5B5F66', '#7A1F3D'];
const TIE = ['#D94C3D', '#4AA8F0', '#F6C343', '#7BD650', '#E58FA6', '#9E7BEA'];
const HAIR: Portrait['hair'][] = ['short', 'long', 'bun', 'spiky', 'curly', 'bald', 'short', 'long'];
const MOUTH: Portrait['mouth'][] = ['smile', 'smirk', 'flat', 'tired', 'smile'];

/**
 * One invented character per CV (70 of them), built from portrait parts so no
 * two CVs in a department look alike. Interns wear headsets, Vision managers
 * wear sunglasses (they see the big picture), managers wear glasses.
 */
function character(index: number, kind: 'employee' | 'manager' | 'vision' | 'luck' | 'crit', tier: number): Portrait {
  const p: Portrait = {
    hair: HAIR[(index * 3 + 1) % HAIR.length],
    hairColor: HAIR_COLOR[(index * 5 + 2) % HAIR_COLOR.length],
    skin: SKIN[(index * 4 + 3) % SKIN.length],
    suit: SUIT[(index * 3) % SUIT.length],
    tie: TIE[(index * 5 + 1) % TIE.length],
    glasses: kind === 'manager' || (kind === 'employee' && (index + tier) % 4 === 1),
    mouth: MOUTH[(index * 2 + tier) % MOUTH.length],
  };
  if (kind === 'vision') p.extra = 'sunglasses';
  else if (kind === 'employee' && tier === 0) p.extra = 'headset';
  return p;
}

const DEPTS = ['kitchen', 'comms', 'controlling', 'strategy', 'meetings'];

export const CV_PORTRAITS: Record<string, Portrait> = Object.fromEntries(
  DEPTS.flatMap((dept, d) => [
    // Roles 13-22 came later: their own index range so the first 12 keep their faces.
    ...Array.from({ length: TIER_COUNT }, (_, tier) => [`${dept}:${tier}`, character(tier < 12 ? d * 14 + tier : 200 + d * 10 + tier, 'employee', tier)] as const),
    [`${dept}:mgr`, character(d * 14 + 12, 'manager', 0)] as const,
    [`${dept}:vis`, character(d * 14 + 13, 'vision', 0)] as const,
    [`${dept}:luck`, { ...character(d * 14 + 7, 'luck', 0), tie: '#7BD650', mouth: 'smile' }] as const,
    [`${dept}:crit`, { ...character(300 + d * 7, 'crit', 0), tie: '#E5533D', extra: 'headset' }] as const,
  ]),
);
