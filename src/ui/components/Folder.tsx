/** normal / gold (KPI and shop folders) and red (every 50th shop folder). */
export type FolderLook = 'normal' | 'gold' | 'red';

export const FOLDER_COLORS: Record<FolderLook, { body: string; flap: string; fold: string }> = {
  normal: { body: '#E9C77B', flap: '#F2D27A', fold: 'rgba(0,0,0,0.18)' },
  gold: { body: '#F6B81E', flap: '#FFE27A', fold: 'rgba(150,90,0,0.35)' },
  red: { body: '#D9362A', flap: '#F0604F', fold: 'rgba(80,0,0,0.35)' },
};

/**
 * CV folder (original art): a sealed envelope, manila or gold. `open` lifts the
 * flap and shows the CV sheet. Used on KPI tiles and on the reward screen.
 */
export function Folder({ kind = 'normal', open = false, width = 64 }: { kind?: FolderLook; open?: boolean; width?: number | string }) {
  const c = FOLDER_COLORS[kind];
  return (
    <svg viewBox="0 0 260 190" width={width} aria-hidden="true" style={{ overflow: 'visible', maxWidth: 300, display: 'block' }}>
      {kind !== 'normal' && <ellipse cx="130" cy="110" rx="150" ry="100" fill={kind === 'red' ? 'rgba(255,120,100,0.35)' : 'rgba(255,226,122,0.35)'} />}
      <rect x="10" y="40" width="240" height="140" rx="12" fill={c.body} stroke="#1B1D22" strokeWidth="8" />
      <path d="M10 178 L130 104 L250 178" fill="none" stroke={c.fold} strokeWidth="7" strokeLinejoin="round" />
      <path
        d={open ? 'M10 44 L130 -40 L250 44' : 'M10 44 L130 128 L250 44'}
        fill={c.flap}
        stroke="#1B1D22"
        strokeWidth="8"
        strokeLinejoin="round"
        style={{ transition: 'd 0.3s ease' }}
      />
      {kind !== 'normal' && !open && (
        <path d="M40 60 l10 -14 l10 14 l-10 14z M205 150 l7 -10 l7 10 l-7 10z" fill="#FFFFFF" opacity="0.9" />
      )}
      {!open && (
        <g>
          <circle cx="130" cy="120" r="24" fill={kind === 'gold' ? '#2F8BD6' : kind === 'red' ? '#F6C343' : '#E0402E'} stroke="#1B1D22" strokeWidth="6" />
          <path d="M120 120 l7 7 l13 -14" fill="none" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {open && (
        <g>
          <rect x="40" y="0" width="180" height="70" rx="6" fill="#FFFFFF" stroke="#1B1D22" strokeWidth="6" />
          <path d="M60 22 h90 M60 40 h130" stroke="#9AA3B2" strokeWidth="7" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
