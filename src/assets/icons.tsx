/* Original SVG icon set (64×64, thick dark outlines). */
import type { DeptId } from '../content/departments';

export interface IconSpec {
  d1: string;
  f1: string;
  d2?: string;
  f2?: string;
  /** Stroke-only details. */
  d3?: string;
}

const O = '#1B1D22';

export const GEN_ICONS: Record<string, IconSpec> = {
  laptop: { d1: 'M14 14 H50 V40 H14Z', f1: '#9FD0F5', d2: 'M6 44 H58 L52 52 H12Z', f2: '#C9CED8', d3: 'M22 22 h12 M22 30 h18' },
  envelope: { d1: 'M8 16 H56 V48 H8Z', f1: '#FFFFFF', d2: 'M14 10 H50 V16 H14Z', f2: '#E9ECF1', d3: 'M10 19 L32 35 L54 19' },
  clipboard: { d1: 'M14 12 H50 V58 H14Z', f1: '#C98B4E', d2: 'M20 18 H44 V52 H20Z', f2: '#FFFFFF', d3: 'M25 28 h14 M25 36 h14 M25 44 h9' },
  briefcase: { d1: 'M6 22 H58 V54 H6Z', f1: '#8A5530', d2: 'M28 32 H36 V40 H28Z', f2: '#F6C343', d3: 'M24 22 V14 H40 V22 M6 34 H28 M36 34 H58' },
  director: { d1: 'M10 20 H54 V56 H10Z', f1: '#3A3F48', d2: 'M24 8 H40 V20 H24Z', f2: '#F6C343', d3: 'M18 32 h28 M18 40 h28 M18 48 h16' },
  mug: { d1: 'M12 22 H44 V48 a8 8 0 0 1 -8 8 H20 a8 8 0 0 1 -8 -8Z', f1: '#FFFFFF', d2: 'M12 22 H44 V28 H12Z', f2: '#8A5530', d3: 'M44 28 h6 a7 7 0 0 1 0 14 h-6 M22 8 q4 4 0 8 M32 6 q4 4 0 8' },
  badge: { d1: 'M14 10 H50 V58 H14Z', f1: '#E9ECF1', d2: 'M24 20 H40 V36 H24Z', f2: '#F2C9A0', d3: 'M22 44 h20 M22 50 h14 M28 4 h8' },
  gradcap: { d1: 'M16 30 V44 C24 52 40 52 48 44 V30 L32 37Z', f1: '#3A3F48', d2: 'M4 24 L32 12 L60 24 L32 36Z', f2: '#2A2E35', d3: 'M56 26 V42' },
  university: { d1: 'M8 26 L32 10 L56 26Z', f1: '#E9ECF1', d2: 'M6 48 H58 V56 H6Z', f2: '#C9CED8', d3: 'M16 30 V46 M26 30 V46 M38 30 V46 M48 30 V46' },
  coffeemachine: { d1: 'M12 6 H52 V58 H12Z', f1: '#9AA3B2', d2: 'M24 34 H40 V50 H24Z', f2: '#FFFFFF', d3: 'M20 14 h24 M20 22 h6 M32 26 V32 M44 22 a2 2 0 1 0 0.1 0' },
  calculator: { d1: 'M14 6 H50 V58 H14Z', f1: '#9AA3B2', d2: 'M20 12 H44 V24 H20Z', f2: '#9FD0F5', d3: 'M22 32 h4 M30 32 h4 M38 32 h4 M22 40 h4 M30 40 h4 M38 40 h4 M22 48 h4 M30 48 h4 M38 48 h4' },
  sheet: { d1: 'M8 10 H56 V54 H8Z', f1: '#FFFFFF', d2: 'M8 10 H56 V20 H8Z', f2: '#7BD650', d3: 'M8 32 H56 M8 43 H56 M24 20 V54 M40 20 V54' },
  bubble: { d1: 'M6 8 H50 V36 H24 L14 46 V36 H6Z', f1: '#FFFFFF', d2: 'M30 30 H58 V50 H52 V58 L44 50 H30Z', f2: '#F6C343', d3: 'M14 18 h26 M14 26 h18' },
  trophy: { d1: 'M18 8 H46 V26 a14 14 0 0 1 -28 0Z', f1: '#F6C343', d2: 'M22 50 H42 V58 H22Z', f2: '#8A5530', d3: 'M32 40 V50 M18 14 H8 V20 a10 10 0 0 0 10 10 M46 14 H56 V20 a10 10 0 0 1 -10 10' },
  globe: { d1: 'M32 6 a26 26 0 1 0 0.1 0Z', f1: '#7FD3F2', d2: 'M20 16 C28 20 22 28 30 32 C36 36 28 44 34 52 C24 50 14 40 14 30 C14 24 16 20 20 16Z', f2: '#7BD650', d3: 'M6 32 H58' },
  projector: { d1: 'M6 10 H58 V44 H6Z', f1: '#F6C343', d2: 'M14 18 H50 V36 H14Z', f2: '#FFFFFF', d3: 'M32 44 V58 M22 58 H42 M18 32 L26 26 L34 30 L46 20' },
  consultant: { d1: 'M14 58 C14 42 22 36 32 36 C42 36 50 42 50 58Z', f1: '#2A2E35', d2: 'M32 6 a12 13 0 1 0 0.1 0Z', f2: '#F2C9A0', d3: 'M32 38 L32 54 M26 14 h12' },
  tower: { d1: 'M18 8 H46 V58 H18Z', f1: '#9FB7D9', d2: 'M8 30 H18 V58 H8Z M46 22 H56 V58 H46Z', f2: '#7895C2', d3: 'M24 16 h4 M36 16 h4 M24 26 h4 M36 26 h4 M24 36 h4 M36 36 h4 M24 46 h4 M36 46 h4' },
  bigfour: { d1: 'M8 8 H30 V30 H8Z M34 8 H56 V30 H34Z', f1: '#4AA8F0', d2: 'M8 34 H30 V56 H8Z M34 34 H56 V56 H34Z', f2: '#F6C343', d3: 'M14 19 h10 M40 19 h10 M14 45 h10 M40 45 h10' },
  butterfly: { d1: 'M32 18 C20 2 2 8 8 26 C12 34 24 34 32 30Z M32 18 C44 2 62 8 56 26 C52 34 40 34 32 30Z', f1: '#E58FA6', d2: 'M32 30 C22 34 12 44 20 54 C26 58 32 48 32 40Z M32 30 C42 34 52 44 44 54 C38 58 32 48 32 40Z', f2: '#9E7BEA', d3: 'M32 14 V52' },
  stopwatch: { d1: 'M32 12 a22 22 0 1 0 0.1 0Z', f1: '#FFFFFF', d2: 'M26 4 H38 V10 H26Z', f2: '#E0402E', d3: 'M32 34 V20 M32 34 L42 40 M50 16 l4 -4' },
  calendar: { d1: 'M8 12 H56 V56 H8Z', f1: '#FFFFFF', d2: 'M8 12 H56 V24 H8Z', f2: '#E58FA6', d3: 'M20 6 V18 M44 6 V18 M16 32 h6 M29 32 h6 M42 32 h6 M16 44 h6 M29 44 h6' },
  postit: { d1: 'M6 10 H34 V38 H6Z', f1: '#F6C343', d2: 'M28 26 H58 V56 H28Z', f2: '#7FD3F2', d3: 'M12 20 h16 M12 28 h10 M34 36 h18 M34 44 h12' },
  palm: { d1: 'M4 50 Q32 40 60 50 V58 H4Z', f1: '#F2D27A', d2: 'M30 50 Q28 34 34 20 L38 21 Q32 34 34 50Z', f2: '#8A5530', d3: 'M34 20 Q22 12 12 18 M34 20 Q30 8 38 4 M34 20 Q46 10 56 16 M34 20 Q46 22 50 32' },
  yacht: { d1: 'M4 42 H60 L52 54 H12Z', f1: '#FFFFFF', d2: 'M30 6 V38 H10Z M34 10 V38 H52Z', f2: '#7FD3F2', d3: 'M2 58 q8 -4 15 0 q8 4 15 0 q8 -4 15 0 q8 4 15 0' },
  // ── Kitchen 6–12 ──
  wrench: { d1: 'M40 8 a14 14 0 0 0 -12 20 L8 48 a6 6 0 0 0 8 8 L36 36 a14 14 0 0 0 20 -12 L48 32 L40 24 L48 16Z', f1: '#9AA3B2', d2: 'M10 50 a3 3 0 1 0 0.1 0Z', f2: '#FFFFFF' },
  cloche: { d1: 'M10 44 a22 22 0 0 1 44 0Z', f1: '#C9CED8', d2: 'M4 44 H60 V52 H4Z', f2: '#9AA3B2', d3: 'M32 22 V16 M28 14 h8 M20 36 q4 -8 10 -10' },
  heart: { d1: 'M32 56 C10 40 4 30 8 20 C12 10 26 8 32 20 C38 8 52 10 56 20 C60 30 54 40 32 56Z', f1: '#E0402E', d2: 'M18 22 a5 5 0 0 1 8 -4', f2: 'none', d3: 'M18 24 q2 -6 8 -6' },
  sack: { d1: 'M20 18 C8 28 6 58 32 58 C58 58 56 28 44 18Z', f1: '#C98B4E', d2: 'M22 8 H42 L44 18 H20Z', f2: '#8A5530', d3: 'M24 38 a4 6 30 1 0 0.1 0 M38 42 a4 6 -30 1 0 0.1 0' },
  plant: { d1: 'M18 42 H46 L42 58 H22Z', f1: '#C98B4E', d2: 'M32 42 C16 38 10 22 14 12 C26 14 32 26 32 42 C32 26 40 12 52 10 C56 24 46 38 32 42Z', f2: '#7BD650', d3: 'M32 42 V24' },
  rocket: { d1: 'M32 4 C44 14 46 32 42 46 H22 C18 32 20 14 32 4Z', f1: '#FFFFFF', d2: 'M22 34 L12 48 H22Z M42 34 L52 48 H42Z', f2: '#E0402E', d3: 'M32 22 a4 4 0 1 0 0.1 0 M26 52 L24 60 M32 52 V62 M38 52 L40 60' },
  factory: { d1: 'M6 58 V30 L20 38 V30 L34 38 V30 L48 38 V14 H58 V58Z', f1: '#9AA3B2', d2: 'M12 46 H20 V52 H12Z M28 46 H36 V52 H28Z M42 46 H50 V52 H42Z', f2: '#F6C343', d3: 'M50 10 q2 -4 6 -4' },
  // ── Communications 6–12 ──
  megaphone: { d1: 'M8 26 H20 L48 10 V54 L20 38 H8Z', f1: '#F6C343', d2: 'M12 38 H22 L26 54 H16Z', f2: '#E0402E', d3: 'M54 24 q4 8 0 16 M58 18 q8 14 0 28' },
  starbadge: { d1: 'M32 4 L39 22 L58 22 L43 34 L49 54 L32 42 L15 54 L21 34 L6 22 L25 22Z', f1: '#F6C343', d2: 'M32 18 L35 28 H44 L37 33 L40 42 L32 37 L24 42 L27 33 L20 28 H29Z', f2: '#FFFFFF' },
  newspaper: { d1: 'M10 10 H54 V54 H10Z', f1: '#FFFFFF', d2: 'M16 18 H48 V26 H16Z', f2: '#3A3F48', d3: 'M16 34 h14 M16 41 h14 M16 48 h14 M36 34 h12 M36 41 h12 M36 48 h12' },
  papers: { d1: 'M16 16 H52 V58 H16Z', f1: '#E9ECF1', d2: 'M10 8 H44 V50 H10Z', f2: '#FFFFFF', d3: 'M16 18 h22 M16 26 h22 M16 34 h14' },
  server: { d1: 'M10 6 H54 V24 H10Z M10 26 H54 V44 H10Z', f1: '#3A3F48', d2: 'M10 46 H54 V58 H10Z', f2: '#555B66', d3: 'M18 15 h4 M18 35 h4 M30 15 h16 M30 35 h16 M18 52 h4' },
  satellite: { d1: 'M24 24 L40 40 L34 46 L18 30Z', f1: '#9AA3B2', d2: 'M6 18 L18 6 L28 16 L16 28Z M36 48 L48 36 L58 46 L46 58Z', f2: '#4AA8F0', d3: 'M40 24 L48 16 M48 10 q6 0 6 6' },
  cloud: { d1: 'M16 48 a12 12 0 0 1 0 -24 a16 16 0 0 1 30 -4 a12 12 0 0 1 4 28Z', f1: '#FFFFFF', d2: 'M24 40 h18', f2: 'none', d3: 'M22 40 h20' },
  // ── Controlling 6–12 ──
  magnifier: { d1: 'M26 6 a20 20 0 1 0 0.1 0Z', f1: '#9FD0F5', d2: 'M40 40 L48 36 L60 52 L52 58Z', f2: '#8A5530', d3: 'M16 20 q4 -6 10 -6' },
  drop: { d1: 'M32 4 C44 22 52 32 52 42 a20 20 0 0 1 -40 0 C12 32 20 22 32 4Z', f1: '#4AA8F0', d2: 'M20 44 a12 12 0 0 0 12 10', f2: 'none', d3: 'M22 42 a10 10 0 0 0 10 10' },
  robot: { d1: 'M12 18 H52 V50 H12Z', f1: '#9AA3B2', d2: 'M20 28 H28 V36 H20Z M36 28 H44 V36 H36Z', f2: '#7FD3F2', d3: 'M32 18 V8 M28 6 h8 M24 44 h16 M12 30 H6 M52 30 H58' },
  atom: { d1: 'M32 26 a6 6 0 1 0 0.1 0Z', f1: '#E0402E', d2: 'M32 8 C40 8 40 56 32 56 C24 56 24 8 32 8Z', f2: 'none', d3: 'M8 22 C12 14 56 36 56 42 C52 50 8 28 8 22Z M8 42 C8 36 52 14 56 22 C56 28 12 50 8 42Z' },
  gavel: { d1: 'M14 18 L30 6 L42 22 L26 34Z', f1: '#8A5530', d2: 'M8 50 H40 V58 H8Z', f2: '#C98B4E', d3: 'M34 28 L54 48 M20 12 l14 18' },
  moon: { d1: 'M40 6 A26 26 0 1 0 58 40 A20 20 0 1 1 40 6Z', f1: '#F2D27A', d2: 'M20 30 a3 3 0 1 0 0.1 0Z M28 44 a4 4 0 1 0 0.1 0Z', f2: '#CFA757' },
  eye: { d1: 'M32 6 L58 54 H6Z', f1: '#7BD650', d2: 'M18 38 C24 30 40 30 46 38 C40 46 24 46 18 38Z', f2: '#FFFFFF', d3: 'M32 35 a3 3 0 1 0 0.1 0' },
  // ── Strategy 6–12 ──
  bulb: { d1: 'M32 4 a18 18 0 0 1 10 33 V44 H22 V37 A18 18 0 0 1 32 4Z', f1: '#F6C343', d2: 'M22 44 H42 V56 H22Z', f2: '#9AA3B2', d3: 'M26 50 h12 M28 20 q4 -6 10 0' },
  mic: { d1: 'M22 6 H42 V34 a10 10 0 0 1 -20 0Z', f1: '#3A3F48', d2: 'M28 46 H36 V56 H28Z', f2: '#9AA3B2', d3: 'M14 30 a18 18 0 0 0 36 0 M20 58 H44 M26 16 h12 M26 24 h12' },
  book: { d1: 'M8 12 C18 8 26 10 32 16 V56 C26 50 18 48 8 52Z', f1: '#4AA8F0', d2: 'M56 12 C46 8 38 10 32 16 V56 C38 50 46 48 56 52Z', f2: '#2F8BD6', d3: 'M14 22 q8 -2 12 2 M14 30 q8 -2 12 2 M38 24 q4 -4 12 -2' },
  pyramid: { d1: 'M32 6 L58 56 H6Z', f1: '#F6C343', d2: 'M20 32 H44 L50 44 H14Z', f2: '#E58FA6', d3: 'M26 20 h12' },
  mountain: { d1: 'M4 56 L24 18 L34 34 L42 24 L60 56Z', f1: '#7895C2', d2: 'M24 18 L30 30 L26 28 L22 32 L18 28Z', f2: '#FFFFFF', d3: 'M42 6 V20 M42 6 L54 10 L42 14' },
  crystal: { d1: 'M32 6 a20 20 0 1 0 0.1 0Z', f1: '#C3B1F2', d2: 'M14 46 H50 L54 58 H10Z', f2: '#8A5530', d3: 'M22 22 q4 -6 10 -6 M28 30 l4 -4 l4 4' },
  spiral: { d1: 'M32 4 a28 28 0 1 0 0.1 0Z', f1: '#9E7BEA', d2: 'M32 32 m-4 0 a4 4 0 1 1 8 0 a10 10 0 1 1 -20 0 a16 16 0 1 1 32 0', f2: 'none', d3: 'M28 32 a4 4 0 1 1 8 0 a10 10 0 1 1 -20 0 a16 16 0 1 1 32 0' },
  // ── Meetings 6–12 ──
  podium: { d1: 'M16 28 H48 L44 58 H20Z', f1: '#8A5530', d2: 'M28 14 a6 6 0 1 0 0.1 0Z', f2: '#9AA3B2', d3: 'M32 20 V28 M22 38 h20' },
  ticket: { d1: 'M6 18 H58 V28 a4 4 0 0 0 0 8 V46 H6 V36 a4 4 0 0 0 0 -8Z', f1: '#F6C343', d2: 'M42 18 V46', f2: 'none', d3: 'M42 20 V44 M14 28 h20 M14 36 h14' },
  tent: { d1: 'M4 54 L32 10 L60 54Z', f1: '#E0402E', d2: 'M24 54 L32 34 L40 54Z', f2: '#FFFFFF', d3: 'M32 10 V4 L40 7 L32 10 M18 32 L12 42 M46 32 L52 42' },
  pie: { d1: 'M30 8 A24 24 0 1 0 54 32 H30Z', f1: '#4AA8F0', d2: 'M36 4 A24 24 0 0 1 60 28 H36Z', f2: '#F6C343' },
  flags: { d1: 'M12 8 H34 L30 18 L34 28 H12Z', f1: '#E0402E', d2: 'M34 22 H56 L52 32 L56 42 H34Z', f2: '#4AA8F0', d3: 'M12 8 V58 M34 22 V58' },
  vr: { d1: 'M6 22 H58 V44 H38 L32 38 L26 44 H6Z', f1: '#3A3F48', d2: 'M12 28 H26 V36 H12Z M38 28 H52 V36 H38Z', f2: '#9E7BEA', d3: 'M6 30 H2 M58 30 H62' },
  hourglass: { d1: 'M14 6 H50 C50 22 38 28 34 32 C38 36 50 42 50 58 H14 C14 42 26 36 30 32 C26 28 14 22 14 6Z', f1: '#FFFFFF', d2: 'M22 50 C26 44 38 44 42 50 V54 H22Z M26 16 H38 C36 22 34 24 32 26 C30 24 28 22 26 16Z', f2: '#F2D27A', d3: 'M10 6 H54 M10 58 H54' },
};

export const DEPT_ICONS: Record<DeptId, IconSpec> = {
  kitchen: { d1: 'M12 22 H44 V48 a8 8 0 0 1 -8 8 H20 a8 8 0 0 1 -8 -8Z', f1: '#FFFFFF', d2: 'M44 28 h6 a7 7 0 0 1 0 14 h-6', f2: 'none' },
  comms: { d1: 'M6 14 H58 V50 H6Z', f1: '#FFFFFF', d2: 'M8 16 L32 34 L56 16', f2: 'none' },
  controlling: { d1: 'M8 56 V8 H56 V56Z', f1: '#E9ECF1', d2: 'M16 46 V34 H24 V46 M30 46 V24 H38 V46 M44 46 V16 H50 V46', f2: '#7BD650' },
  strategy: { d1: 'M6 10 H58 V44 H6Z', f1: '#F6C343', d2: 'M32 44 V58 M22 58 H42 M14 34 L26 24 L36 30 L50 18', f2: 'none' },
  meetings: { d1: 'M8 14 H56 V56 H8Z', f1: '#E58FA6', d2: 'M8 26 H56 M20 6 V18 M44 6 V18', f2: 'none' },
};

export function Icon({ spec, size, stroke = 4 }: { spec: IconSpec; size: number; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path d={spec.d1} fill={spec.f1} stroke={O} strokeWidth={stroke} strokeLinejoin="round" />
      {spec.d2 && <path d={spec.d2} fill={spec.f2 ?? 'none'} stroke={O} strokeWidth={stroke} strokeLinejoin="round" />}
      {spec.d3 && <path d={spec.d3} fill="none" stroke={O} strokeWidth={stroke} strokeLinecap="round" />}
    </svg>
  );
}

export function VisIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2 12 C6 5 18 5 22 12 C18 19 6 19 2 12Z" fill="#F6C343" stroke={O} strokeWidth="2" />
      <circle cx="12" cy="12" r="3.5" fill={O} />
    </svg>
  );
}

export function InsightIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size * (20 / 24)} height={size} viewBox="0 0 20 24" aria-hidden="true">
      <path d="M10 2 C4 2 2 7 3.5 10.5 C5 13.5 6.5 14 7 17 H13 C13.5 14 15 13.5 16.5 10.5 C18 7 16 2 10 2Z" fill="#7FD3F2" stroke={O} strokeWidth="2" />
      <rect x="7" y="18" width="6" height="4" rx="1" fill="#9AA3B2" stroke={O} strokeWidth="1.5" />
    </svg>
  );
}

export function StockIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size * (20 / 24)} viewBox="0 0 24 20" aria-hidden="true">
      <rect x="2" y="3" width="20" height="14" rx="2" fill="#F2D27A" stroke={O} strokeWidth="2" />
      <path d="M6 8 H14 M6 12 H11" stroke="#8A6A1E" strokeWidth="2" />
      <circle cx="17" cy="12" r="2.5" fill="#D94C3D" stroke={O} strokeWidth="1.2" />
    </svg>
  );
}

/** Four-leaf clover (luck). */
export function CloverIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 11 C9 4 3 6 6 10 C2 12 6 18 11 12 C9 20 15 20 13 12 C18 18 22 12 18 10 C21 6 15 4 12 11Z" fill="#7BD650" stroke={O} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12 12 Q13 18 16 22" fill="none" stroke={O} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function CardsIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size * (20 / 24)} height={size} viewBox="0 0 20 24" aria-hidden="true">
      <rect x="2" y="2" width="16" height="20" rx="2" fill="#7A4FD6" stroke={O} strokeWidth="2" />
      <rect x="5" y="5" width="10" height="14" rx="1" fill="#9E7BEA" />
    </svg>
  );
}

export function EndorseIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2 L14.8 8.6 L22 9.2 L16.5 13.9 L18.2 21 L12 17.2 L5.8 21 L7.5 13.9 L2 9.2 L9.2 8.6Z" fill="#E58FA6" stroke={O} strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export function LockIcon({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="12" y="28" width="40" height="30" rx="5" fill="#F6C343" stroke={O} strokeWidth="4" />
      <path d="M20 28 V20 a12 12 0 0 1 24 0 V28" fill="none" stroke={O} strokeWidth="5" />
      <circle cx="32" cy="42" r="4" fill={O} />
    </svg>
  );
}

export function UpgradeCardIcon() {
  return (
    <svg width="24" height="26" viewBox="0 0 24 26" aria-hidden="true">
      <rect x="5" y="3" width="15" height="20" rx="2" fill="#E9ECF1" stroke={O} strokeWidth="2" />
      <path d="M2 14 L8 7 L14 14 H10 V20 H6 V14Z" fill="#7FD3F2" stroke={O} strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 5 L19 19 M19 5 L5 19" stroke={O} strokeWidth="7" strokeLinecap="round" />
      <path d="M5 5 L19 19 M19 5 L5 19" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

export const BUFF_ICONS: Record<'speed' | 'power' | 'discount' | 'luck', { d: string; c: string }> = {
  speed: { d: 'M13 2 L5 13 H11 L9 22 L19 9 H13Z', c: '#F6C343' },
  power: { d: 'M12 3 L20 12 H15 V21 H9 V12 H4Z', c: '#7BD650' },
  discount: { d: 'M3 12 L12 3 H21 V12 L12 21Z', c: '#E58FA6' },
  luck: { d: 'M12 3 L14.5 9 L21 9.5 L16 13.5 L17.5 20 L12 16.5 L6.5 20 L8 13.5 L3 9.5 L9.5 9Z', c: '#7FD3F2' },
};

export function TabIcon({ name }: { name: 'office' | 'coworkers' | 'okrs' | 'event' | 'shop' }) {
  switch (name) {
    case 'office':
      return (
        <svg width="38" height="38" viewBox="0 0 64 64" aria-hidden="true">
          <path d="M14 58 V12 L38 6 V58Z" fill="#9FB7D9" stroke={O} strokeWidth="4" strokeLinejoin="round" />
          <path d="M38 58 V22 L52 26 V58Z" fill="#7895C2" stroke={O} strokeWidth="4" strokeLinejoin="round" />
          <path d="M21 18 h10 M21 28 h10 M21 38 h10 M21 48 h10" stroke={O} strokeWidth="4" />
        </svg>
      );
    case 'coworkers':
      return (
        <svg width="40" height="36" viewBox="0 0 64 60" aria-hidden="true">
          <rect x="6" y="10" width="28" height="40" rx="4" fill="#E0402E" stroke={O} strokeWidth="4" transform="rotate(-12 20 30)" />
          <rect x="30" y="10" width="28" height="40" rx="4" fill="#F6C343" stroke={O} strokeWidth="4" transform="rotate(12 44 30)" />
          <rect x="18" y="6" width="28" height="42" rx="4" fill="#7A4FD6" stroke={O} strokeWidth="4" />
        </svg>
      );
    case 'okrs':
      return (
        <svg width="40" height="36" viewBox="0 0 64 56" aria-hidden="true">
          <path d="M4 14 H24 L28 8 H58 V50 H4Z" fill="#E9A23B" stroke={O} strokeWidth="4" strokeLinejoin="round" />
          <rect x="12" y="20" width="40" height="22" fill="#FFFFFF" stroke={O} strokeWidth="3" transform="rotate(-6 32 31)" />
          <path d="M18 30 h22" stroke="#D94C3D" strokeWidth="4" />
        </svg>
      );
    case 'event':
      return (
        <svg width="40" height="32" viewBox="0 0 64 48" aria-hidden="true">
          <path d="M2 46 L22 12 L32 26 L42 8 L62 46Z" fill="#7895C2" stroke={O} strokeWidth="4" strokeLinejoin="round" />
          <path d="M36 18 L42 8 L48 18 L44 16 L40 19Z" fill="#FFFFFF" stroke={O} strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
      );
    case 'shop':
      return (
        <svg width="34" height="34" viewBox="0 0 64 64" aria-hidden="true">
          <path d="M22 22 V16 a10 10 0 0 1 20 0 V22" fill="none" stroke={O} strokeWidth="4" />
          <path d="M8 22 H56 L52 58 H12Z" fill="#4AA8F0" stroke={O} strokeWidth="4" strokeLinejoin="round" />
          <path d="M24 38 h16 M32 30 v16" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
        </svg>
      );
  }
}
