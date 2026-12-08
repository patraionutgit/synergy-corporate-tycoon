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
  // ── kitchen 13–22 ──
  fedora: { d1: 'M16 36 C16 22 20 12 32 15 C44 12 48 22 48 36Z', f1: '#555B66', d2: 'M4 40 C14 31 50 31 60 40 C50 50 14 50 4 40Z', f2: '#3A3F48', d3: 'M17 29 H47 M28 16 q4 6 8 0' },
  futures: { d1: 'M6 6 H58 V40 H6Z', f1: '#E9ECF1', d2: 'M36 50 C36 42 58 42 58 50 C58 58 36 58 36 50Z', f2: '#8A5530', d3: 'M12 32 L22 22 L30 28 L46 12 M38 12 h8 v8 M18 40 V58 M38 50 q10 -4 20 0' },
  robotarm: { d1: 'M8 50 H32 V58 H8Z M16 50 L20 26 L28 26 L24 50Z M20 22 L44 12 L48 20 L24 30Z', f1: '#F6C343', d2: 'M40 34 H56 V48 a4 4 0 0 1 -4 4 H44 a4 4 0 0 1 -4 -4Z', f2: '#FFFFFF', d3: 'M24 26 h1 M42 22 V30 M52 22 V30 M42 22 H52' },
  spacestation: { d1: 'M4 22 H18 V42 H4Z M48 22 H62 V42 H48Z', f1: '#4AA8F0', d2: 'M22 24 H40 V42 a4 4 0 0 1 -4 4 H26 a4 4 0 0 1 -4 -4Z', f2: '#FFFFFF', d3: 'M11 22 V42 M55 22 V42 M18 32 H22 M40 28 h3 a5 5 0 0 1 0 10 h-3 M45 32 H48 M27 18 q3 -3 0 -7 M35 18 q3 -3 0 -7' },
  dome: { d1: 'M4 48 H60 V58 H4Z', f1: '#C9CED8', d2: 'M9 48 A23 23 0 0 1 55 48Z', f2: '#9FD0F5', d3: 'M32 48 V34 M32 40 q-6 -2 -8 -8 M32 38 q6 -2 8 -8 M17 38 q2 -8 9 -11 M12 54 h6 M40 54 h8' },
  mars: { d1: 'M10 37 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0Z', f1: '#E0402E', d2: 'M18 28 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0Z M34 44 a7 6 0 1 0 14 0 a7 6 0 1 0 -14 0Z M22 48 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0Z', f2: '#8A5530', d3: 'M24 10 q4 -3 0 -6 M32 10 q4 -3 0 -6 M40 10 q4 -3 0 -6' },
  portal: { d1: 'M32 4 C50 4 58 18 58 32 C58 46 50 60 32 60 C14 60 6 46 6 32 C6 18 14 4 32 4Z', f1: '#9E7BEA', d2: 'M16 22 H48 L45 30 H19Z M20 30 H44 V50 H20Z', f2: '#FFFFFF', d3: 'M28 50 V40 H36 V50 M24 22 L23 30 M32 22 V30 M40 22 L41 30' },
  beanking: { d1: 'M32 16 C46 14 54 26 52 38 C50 52 42 58 30 58 C18 58 10 48 12 36 C14 24 20 17 32 16Z', f1: '#8A5530', d2: 'M16 18 L18 4 L25 11 L32 2 L39 11 L46 4 L48 18Z', f2: '#F6C343', d3: 'M30 20 C24 30 38 44 30 56' },
  supernova: { d1: 'M32 2 L35.9 17.5 L47 6 L42.6 21.4 L58 17 L46.5 28.1 L62 32 L46.5 35.9 L58 47 L42.6 42.6 L47 58 L35.9 46.5 L32 62 L28.1 46.5 L17 58 L21.4 42.6 L6 47 L17.5 35.9 L2 32 L17.5 28.1 L6 17 L21.4 21.4 L17 6 L28.1 17.5Z', f1: '#F6C343', d2: 'M22 24 H38 V38 a5 5 0 0 1 -5 5 H27 a5 5 0 0 1 -5 -5Z', f2: '#FFFFFF', d3: 'M38 28 h3 a4 4 0 0 1 0 8 h-3' },
  bigbean: { d1: 'M32 12 C46 10 54 22 52 34 C50 48 42 54 30 54 C18 54 10 44 12 32 C14 20 20 13 32 12Z', f1: '#8A5530', d2: 'M10 5 L12.1 9.9 L17 12 L12.1 14.1 L10 19 L7.9 14.1 L3 12 L7.9 9.9Z M54 47 L56.1 51.9 L61 54 L56.1 56.1 L54 61 L51.9 56.1 L47 54 L51.9 51.9Z M54 6 L55.2 8.8 L58 10 L55.2 11.2 L54 14 L52.8 11.2 L50 10 L52.8 8.8Z', f2: '#F6C343', d3: 'M30 16 C24 26 38 40 30 52 M6 36 a28 10 -20 0 0 52 -14' },
  // ── comms 13–22 ──
  fishhook: { d1: 'M10 30 H48 V56 H10Z', f1: '#FFFFFF', d2: 'M46 2 H54 V8 H46Z', f2: '#E0402E', d3: 'M10 33 L29 46 L48 33 M50 8 V24 a9 9 0 0 1 -18 0 V18 M32 18 l5 5' },
  mindwave: { d1: 'M18 60 V48 C8 42 6 24 16 14 C26 4 44 6 50 18 L56 30 L50 32 V40 C50 45 46 48 41 48 H36 V60Z', f1: '#F2C9A0', d2: 'M18 18 H40 V34 H18Z', f2: '#FFFFFF', d3: 'M18 20 L29 28 L40 20 M4 10 q4 -6 10 -6 M2 18 q2 -12 14 -16' },
  sleep: { d1: 'M4 44 C4 34 12 34 32 36 C52 34 60 34 60 44 C60 54 52 56 32 54 C12 56 4 54 4 44Z', f1: '#FFFFFF', d2: 'M28 24 a7 7 0 0 1 4 -13 a10 10 0 0 1 19 -2 a7 7 0 0 1 5 13Z', f2: '#C3B1F2', d3: 'M6 8 h8 l-8 9 h8 M16 22 h5 l-5 6 h5 M36 16 h12 M20 44 q12 4 24 0' },
  hologram: { d1: 'M32 50 L8 6 H56Z', f1: '#7FD3F2', d2: 'M14 50 H50 V58 H14Z', f2: '#3A3F48', d3: 'M32 14 a5 5 0 1 0 0.1 0 M23 38 q9 -18 18 0 M14 6 H50' },
  shades: { d1: 'M12 4 H52 V60 H12Z', f1: '#FFFFFF', d2: 'M4 18 H28 V26 a12 10 0 0 1 -24 0Z M36 18 H60 V26 a12 10 0 0 1 -24 0Z', f2: '#2A2E35', d3: 'M28 21 q4 -3 8 0 M20 46 h24 M20 53 h16' },
  notes: { d1: 'M6 46 a9 7 0 1 0 18 0 a9 7 0 1 0 -18 0Z M34 40 a9 7 0 1 0 18 0 a9 7 0 1 0 -18 0Z', f1: '#E58FA6', d2: 'M20 12 L54 4 V14 L20 22Z', f2: '#3A3F48', d3: 'M22 44 V16 M50 38 V8 M8 22 q-4 6 0 12 M60 30 q-2 6 0 12' },
  ringplanet: { d1: 'M12 34 a20 20 0 1 0 40 0 a20 20 0 1 0 -40 0Z', f1: '#F2D27A', d2: 'M5.7 43.6 A28 9 -20 1 0 58.3 24.4 A28 9 -20 1 0 5.7 43.6Z M12.3 41.2 A21 4.5 -20 1 1 51.7 26.8 A21 4.5 -20 1 1 12.3 41.2Z', f2: '#9E7BEA', d3: 'M24 20 q-6 4 -6 10 M54 6 h1 M8 12 h1' },
  alien: { d1: 'M32 4 C50 4 58 16 58 28 C58 44 40 60 32 60 C24 60 6 44 6 28 C6 16 14 4 32 4Z', f1: '#7BD650', d2: 'M12 28 C12 20 24 22 28 32 C26 40 14 38 12 28Z M52 28 C52 20 40 22 36 32 C38 40 50 38 52 28Z', f2: '#2A2E35', d3: 'M28 50 h8' },
  wormhole: { d1: 'M4 18 C4 6 60 6 60 18 C60 32 40 34 36 58 H28 C24 34 4 32 4 18Z', f1: '#9E7BEA', d2: 'M10 18 C10 11 54 11 54 18 C54 25 10 25 10 18Z', f2: '#2A2E35', d3: 'M14 32 C24 36 40 36 50 32 M22 43 C28 45 36 45 42 43' },
  thermometer: { d1: 'M24 10 a6 6 0 0 1 12 0 V38 a11 11 0 1 1 -12 0Z', f1: '#FFFFFF', d2: 'M23 48 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0Z', f2: '#4AA8F0', d3: 'M30 41 V34 M42 12 h6 M42 20 h6 M42 28 h6 M48 44 l8 8 M56 44 l-8 8 M52 42 V54' },
  // ── controlling 13–22 ──
  hood: { d1: 'M32 4 C46 4 54 18 54 34 L58 58 H6 L10 34 C10 18 18 4 32 4Z', f1: '#555B66', d2: 'M23 27 H30 V32 H23Z M34 27 H41 V32 H34Z', f2: '#F6C343', d3: 'M18 32 C18 18 46 18 46 32 C46 44 18 44 18 32 M32 46 V58' },
  rewind: { d1: 'M12 36 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0Z', f1: '#FFFFFF', d2: 'M2 18 L18 16 L10 30Z', f2: '#E0402E', d3: 'M34 36 V22 M34 36 L24 42 M54 14 A30 30 0 0 0 12 20' },
  ledger: { d1: 'M20 6 H56 V46 H20Z', f1: '#C3B1F2', d2: 'M8 18 H44 V58 H8Z', f2: '#7BD650', d3: 'M14 30 H38 M14 38 H38 M14 46 H38 M26 24 V54 M48 12 V40' },
  dyson: { d1: 'M32 2 L37.7 10.7 L47 6 L47.6 16.4 L58 17 L53.3 26.3 L62 32 L53.3 37.7 L58 47 L47.6 47.6 L47 58 L37.7 53.3 L32 62 L26.3 53.3 L17 58 L16.4 47.6 L6 47 L10.7 37.7 L2 32 L10.7 26.3 L6 17 L16.4 16.4 L17 6 L26.3 10.7Z', f1: '#F6C343', d2: 'M11 32 a21 21 0 1 0 42 0 a21 21 0 1 0 -42 0Z', f2: '#9AA3B2', d3: 'M11 32 H53 M32 11 V53 M15 22 C26 28 38 28 49 22 M15 42 C26 36 38 36 49 42' },
  asteroid: { d1: 'M8 42 C4 32 14 24 22 28 C28 18 46 20 50 30 C60 32 62 46 52 52 C44 60 20 60 12 52 C8 50 8 46 8 42Z', f1: '#9AA3B2', d2: 'M32 6 H50 L46 12 L50 18 H32Z', f2: '#7BD650', d3: 'M32 6 V26 M18 44 h1 M40 48 a4 3 0 1 0 0.1 0 M26 52 h1' },
  stamp: { d1: 'M24 12 a8 8 0 1 1 16 0 C40 18 36 22 36 28 H28 C28 22 24 18 24 12Z', f1: '#E0402E', d2: 'M14 28 H50 V38 H14Z M8 38 H56 V46 H8Z', f2: '#8A5530', d3: 'M10 56 H54' },
  scroll: { d1: 'M14 10 H50 V54 H14Z', f1: '#F2D27A', d2: 'M10 4 H54 a5 5 0 0 1 0 10 H10 a5 5 0 0 1 0 -10Z M10 50 H54 a5 5 0 0 1 0 10 H10 a5 5 0 0 1 0 -10Z', f2: '#C98B4E', d3: 'M20 23 h24 M20 42 L28 34 L34 38 L44 28' },
  cubegrid: { d1: 'M8 24 H40 V56 H8Z', f1: '#7BD650', d2: 'M8 24 L22 8 H56 L40 24Z M40 24 L56 8 V40 L40 56Z', f2: '#4E9A35', d3: 'M19 24 V56 M29 24 V56 M8 35 H40 M8 45 H40' },
  telescope: { d1: 'M8 32 L42 12 L48 24 L14 44Z', f1: '#9AA3B2', d2: 'M42 12 L54 5 L60 19 L48 24Z', f2: '#4AA8F0', d3: 'M30 30 L20 58 M30 30 L40 58 M30 30 V58 M10 8 l6 6 M16 8 l-6 6 M50 40 h1' },
  scales: { d1: 'M29 14 H35 V52 H29Z M16 52 H48 V58 H16Z', f1: '#C98B4E', d2: 'M4 34 A10 8 0 0 0 24 34Z M40 34 A10 8 0 0 0 60 34Z', f2: '#F6C343', d3: 'M10 12 H54 M32 6 V12 M14 12 L4 34 M14 12 L24 34 M50 12 L40 34 M50 12 L60 34' },
  // ── strategy 13–22 ──
  candle: { d1: 'M22 30 H42 V58 H22Z', f1: '#FFFFFF', d2: 'M32 6 C41 14 41 24 32 26 C23 24 23 14 32 6Z', f2: '#F6C343', d3: 'M32 26 V30 M22 36 q5 6 8 0 M12 12 l4 4 M52 12 l-4 4 M8 26 h6 M50 26 h6' },
  zodiac: { d1: 'M5 32 a27 27 0 1 0 54 0 a27 27 0 1 0 -54 0Z', f1: '#3A3F48', d2: 'M30 12 A16 16 0 1 0 46 40 A13 13 0 1 1 30 12Z M44 12 L46.1 17.2 L51.6 17.5 L47.3 21.1 L48.7 26.5 L44 23.5 L39.3 26.5 L40.7 21.1 L36.4 17.5 L41.9 17.2Z', f2: '#F6C343', d3: 'M16 20 h1 M20 48 h1' },
  mirror: { d1: 'M32 4 C46 4 52 14 52 24 C52 36 44 44 32 44 C20 44 12 36 12 24 C12 14 18 4 32 4Z M28 44 H36 V60 H28Z', f1: '#C98B4E', d2: 'M32 10 C41 10 46 17 46 24 C46 32 40 38 32 38 C24 38 18 32 18 24 C18 17 23 10 32 10Z', f2: '#9FD0F5', d3: 'M26 22 h2 M36 22 h2 M27 30 q5 4 10 0' },
  reactor: { d1: 'M14 58 C20 44 20 30 16 20 H48 C44 30 44 44 50 58Z', f1: '#C9CED8', d2: 'M12 18 a8 8 0 0 1 10 -9 a11 11 0 0 1 19 -2 a8 8 0 0 1 11 11Z', f2: '#FFFFFF', d3: 'M19 36 H45 M26 48 l6 -8 l6 8' },
  sun: { d1: 'M11 24 a13 13 0 1 0 26 0 a13 13 0 1 0 -26 0Z', f1: '#F6C343', d2: 'M16 56 a10 10 0 0 1 0 -20 a14 14 0 0 1 26 -2 a10 10 0 0 1 6 22Z', f2: '#FFFFFF', d3: 'M24 4 V6 M4 24 H6 M10 10 l2 2 M38 10 l-2 2 M10 38 l2 -2 M44 24 h2' },
  gear: { d1: 'M27.3 11.5 L28.1 4.3 L35.9 4.3 L36.7 11.5 L41.6 13.3 L46.8 8.3 L52.8 13.3 L48.7 19.3 L51.4 23.9 L58.6 23.3 L60 31 L53 33 L52.1 38.2 L58 42.5 L54.1 49.2 L47.4 46.3 L43.4 49.7 L45.1 56.7 L37.8 59.4 L34.6 52.8 L29.4 52.8 L26.2 59.4 L18.9 56.7 L20.6 49.7 L16.6 46.3 L9.9 49.2 L6 42.5 L11.9 38.2 L11 33 L4 31 L5.4 23.3 L12.6 23.9 L15.3 19.3 L11.2 13.3 L17.2 8.3 L22.4 13.3Z', f1: '#9AA3B2', d2: 'M22 32 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0Z', f2: '#F6C343', d3: 'M32 28 a4 4 0 1 0 0.1 0' },
  matrix4: { d1: 'M8 8 H56 V56 H8Z', f1: '#FFFFFF', d2: 'M32 8 H56 V32 H32Z', f2: '#7BD650', d3: 'M32 8 V56 M8 32 H56 M20 8 V32 M8 20 H32 M44 32 V56 M32 44 H56' },
  galaxybrain: { d1: 'M20 52 C8 52 4 42 8 34 C4 24 12 14 22 16 C26 8 38 8 42 14 C52 12 60 22 56 32 C62 42 54 52 44 52Z', f1: '#C3B1F2', d2: 'M14 2 L15.8 6.2 L20 8 L15.8 9.8 L14 14 L12.2 9.8 L8 8 L12.2 6.2Z M54 5 L55.5 8.5 L59 10 L55.5 11.5 L54 15 L52.5 11.5 L49 10 L52.5 8.5Z M52 51 L53.5 54.5 L57 56 L53.5 57.5 L52 61 L50.5 57.5 L47 56 L50.5 54.5Z', f2: '#F6C343', d3: 'M32 16 V50 M18 28 q6 4 2 10 M46 28 q-6 4 -2 10 M24 46 q4 -4 8 -2' },
  flame: { d1: 'M14 42 C8 30 16 24 18 14 C24 20 26 12 32 4 C38 12 42 20 44 12 C52 22 56 32 50 42Z', f1: '#E0402E', d2: 'M22 42 C20 34 26 30 28 24 C30 30 34 28 36 22 C40 30 44 36 42 42Z', f2: '#F6C343', d3: 'M6 44 H58 M14 44 L10 60 M50 44 L54 60 M13 52 H51' },
  tablet: { d1: 'M32 2 L36.3 10.4 L43.5 4.3 L44.2 13.7 L53.2 10.8 L50.3 19.8 L59.7 20.5 L53.6 27.7 L62 32 L53.6 36.3 L59.7 43.5 L50.3 44.2 L53.2 53.2 L44.2 50.3 L43.5 59.7 L36.3 53.6 L32 62 L27.7 53.6 L20.5 59.7 L19.8 50.3 L10.8 53.2 L13.7 44.2 L4.3 43.5 L10.4 36.3 L2 32 L10.4 27.7 L4.3 20.5 L13.7 19.8 L10.8 10.8 L19.8 13.7 L20.5 4.3 L27.7 10.4Z', f1: '#F6C343', d2: 'M14 58 V22 C14 10 30 10 32 18 C34 10 50 10 50 22 V58Z', f2: '#C9CED8', d3: 'M32 18 V58 M19 28 h8 M19 36 h8 M19 44 h8 M37 28 h8 M37 36 h8 M37 44 h8' },
  // ── meetings 13–22 ──
  nestedcal: { d1: 'M6 12 H58 V58 H6Z', f1: '#FFFFFF', d2: 'M6 12 H58 V22 H6Z M20 30 H44 V37 H20Z', f2: '#E58FA6', d3: 'M18 6 V16 M46 6 V16 M20 30 H44 V52 H20Z M26 26 V33 M38 26 V33 M26 45 h4 M34 45 h4' },
  door: { d1: 'M12 4 H52 V60 H12Z', f1: '#8A5530', d2: 'M18 10 H46 V60 H18Z', f2: '#9E7BEA', d3: 'M32 22 a11 11 0 1 0 0.1 0 M32 33 V27 M32 33 l5 3' },
  lizard: { d1: 'M18 42 C12 34 12 18 20 12 C28 6 44 8 52 16 C58 22 56 30 48 32 C42 34 40 38 40 44Z', f1: '#7BD650', d2: 'M6 62 C6 50 16 44 32 44 C48 44 58 50 58 62Z', f2: '#2A2E35', d3: 'M30 18 a3 3 0 1 0 0.1 0 M30 18 V24 M40 26 h10 M50 18 h1 M24 45 L32 56 L40 45' },
  vat: { d1: 'M16 8 H48 V52 H16Z', f1: '#7FD3F2', d2: 'M12 4 H52 V10 H12Z M10 50 H54 V60 H10Z', f2: '#9AA3B2', d3: 'M32 17 a5 5 0 1 0 0.1 0 M32 28 V40 M25 32 h14 M27 47 L32 40 L37 47 M22 22 h1 M42 36 h1 M22 42 h1' },
  bunker: { d1: 'M4 58 C8 30 56 30 60 58Z', f1: '#7BD650', d2: 'M20 58 V46 a12 12 0 0 1 24 0 V58Z', f2: '#9AA3B2', d3: 'M28 52 h8 M32 40 V46 M50 36 V22 h6' },
  hollowearth: { d1: 'M6 32 a26 26 0 1 0 52 0 a26 26 0 1 0 -52 0Z', f1: '#4AA8F0', d2: 'M32 32 L32 6 A26 26 0 0 1 58 32Z', f2: '#F6C343', d3: 'M32 16 A16 16 0 0 1 48 32 M37 32 a5 5 0 0 0 -5 -5 M14 24 q6 2 6 10 q6 2 4 12 M30 50 q6 0 8 -6' },
  clapper: { d1: 'M8 26 H56 V58 H8Z', f1: '#3A3F48', d2: 'M6 14 L54 4 L56 14 L8 24Z', f2: '#FFFFFF', d3: 'M16 12 L22 22 M28 10 L34 20 M40 8 L46 17' },
  ufo: { d1: 'M20 32 C20 16 44 16 44 32Z', f1: '#7FD3F2', d2: 'M4 38 C4 30 60 30 60 38 C60 46 4 46 4 38Z', f2: '#9AA3B2', d3: 'M14 38 h1 M24 40 h1 M40 40 h1 M50 38 h1 M22 48 L14 58 M42 48 L50 58' },
  loop: { d1: 'M32 6 a26 26 0 1 0 0.1 0Z M32 16 a16 16 0 1 1 -0.1 0Z', f1: '#9E7BEA', d2: 'M26 1 L40 11 L26 21Z M38 43 L24 53 L38 63Z M26 26 H38 V38 H26Z', f2: '#F6C343' },
  raisedhand: { d1: 'M18 40 V16 a4 4 0 0 1 8 0 V30 V8 a4 4 0 0 1 8 0 V30 V10 a4 4 0 0 1 8 0 V32 V20 a4 4 0 0 1 8 0 V42 C50 52 44 56 34 56 C26 56 20 52 16 46 L8 36 a4 4 0 0 1 7 -4 Z', f1: '#F2C9A0', d2: 'M20 52 H48 V62 H20Z', f2: '#4AA8F0' },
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

/** Critical strike (Crisis Manager CVs). */
export function BoltIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M14 2 L4 14 H11 L9 22 L20 9 H13 Z" fill="#E5533D" stroke={O} strokeWidth="1.8" strokeLinejoin="round" />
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
