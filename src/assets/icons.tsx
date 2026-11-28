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
