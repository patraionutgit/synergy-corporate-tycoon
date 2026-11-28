import { memo } from 'react';
import { BUFF_ICONS, DEPT_ICONS, Icon } from '../../assets/icons';
import { COWORKER_BY_ID, type Rarity } from '../../content/coworkers';
import { t } from '../../content/strings/i18n';
import { Portrait } from './Portrait';
import { cardName } from '../helpers';

export const RARITY_STYLE: Record<Rarity, { frame: string; pin: string }> = {
  free: { frame: '#B8BEC9', pin: '#9AA3B2' },
  full: { frame: '#4AA8F0', pin: '#4AA8F0' },
  key: { frame: '#9E7BEA', pin: '#7A4FD6' },
  nephew: { frame: '#F6A33B', pin: '#E0402E' },
};

/** Pinned card on the cork board (mockup 11). */
export const CoworkerCard = memo(function CoworkerCard({
  id,
  level,
  have,
  need,
  owned,
  benched,
  onClick,
  showProgress = true,
}: {
  id: string;
  level: number;
  have: number;
  need: number;
  owned: boolean;
  benched?: boolean;
  onClick?: () => void;
  showProgress?: boolean;
}) {
  const cfg = COWORKER_BY_ID[id];
  const rs = RARITY_STYLE[cfg.rarity];
  const ready = owned && have >= need;
  const buff = BUFF_ICONS[cfg.buff];
  const name = cardName(id).toUpperCase();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${cardName(id)}, ${t(`coworkers.rarity.${cfg.rarity}`)}, ${owned ? t('coworkers.level', { n: level }) : t('coworkers.notHired')}`}
      style={{ position: 'relative', display: 'flex', flexDirection: 'column', background: 'none', border: 0, padding: 0, textAlign: 'left', minWidth: 0 }}
    >
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '50%',
          top: -9,
          marginLeft: -8,
          width: 16,
          height: 16,
          borderRadius: 999,
          background: rs.pin,
          border: '3px solid var(--outline)',
          zIndex: 3,
        }}
      />
      <div
        style={{
          width: '100%',
          background: rs.frame,
          border: '4px solid var(--outline)',
          borderRadius: 8,
          padding: 4,
          boxShadow: '0 5px 0 rgba(27,29,34,0.45)',
          filter: owned ? (benched ? 'grayscale(0.7)' : undefined) : 'grayscale(1) brightness(0.75)',
        }}
      >
        <div
          style={{
            position: 'relative',
            background: 'linear-gradient(#F4F5F7, #C9CED8)',
            border: '3px solid var(--outline)',
            borderRadius: 4,
            height: 118,
            overflow: 'hidden',
          }}
        >
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
            <Portrait p={cfg.portrait} />
          </div>
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 4,
              top: 4,
              width: 24,
              height: 24,
              borderRadius: 999,
              background: '#fff',
              border: '2px solid var(--outline)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24">
              <path d={buff.d} fill={buff.c} stroke="#1B1D22" strokeWidth="2" strokeLinejoin="round" />
            </svg>
          </span>
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              right: 4,
              top: 4,
              width: 26,
              height: 26,
              borderRadius: 5,
              background: 'var(--panel)',
              border: '2px solid var(--outline)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon spec={DEPT_ICONS[cfg.dept]} size={16} stroke={5} />
          </span>
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, background: 'rgba(27,29,34,0.72)', textAlign: 'center', padding: '2px 0' }}>
            <span className="ol ol-sm" style={{ fontSize: 14, color: 'var(--insight)' }}>
              {owned ? (benched ? t('coworkers.benched') : t('coworkers.level', { n: level })) : t('coworkers.notHired')}
            </span>
          </div>
        </div>
        <span
          style={{
            display: 'block',
            textAlign: 'center',
            font: '900 9px var(--font-body)',
            color: 'var(--outline)',
            padding: '3px 0 1px',
            letterSpacing: '0.02em',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {name}
        </span>
      </div>
      {showProgress && (
        <>
          <div
            style={{
              position: 'relative',
              marginTop: 4,
              marginLeft: 12,
              height: 22,
              border: '3px solid var(--outline)',
              borderRadius: 6,
              background: 'var(--panel-border)',
              overflow: 'hidden',
            }}
          >
            <div style={{ height: '100%', width: `${owned ? Math.min(100, (have / need) * 100) : 0}%`, background: ready ? 'var(--green)' : 'var(--blue)' }} />
            <span className="ol ol-sm" style={{ position: 'absolute', left: 0, right: 0, top: 0, textAlign: 'center', fontSize: 13, lineHeight: '16px' }}>
              {owned ? `${have}/${need}` : '—'}
            </span>
          </div>
          <svg
            className={ready ? 'bounce' : ''}
            width="28"
            height="30"
            viewBox="0 0 28 30"
            aria-hidden="true"
            style={{ position: 'absolute', left: -6, bottom: -4 }}
          >
            <path d="M14 2 L26 16 H19 V28 H9 V16 H2Z" fill={ready ? 'var(--green)' : 'var(--blue)'} stroke="#1B1D22" strokeWidth="3" strokeLinejoin="round" />
          </svg>
        </>
      )}
    </button>
  );
});
