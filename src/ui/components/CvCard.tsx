import { memo } from 'react';
import { BoltIcon, CloverIcon, DEPT_ICONS, GEN_ICONS, Icon, VisIcon } from '../../assets/icons';
import { CV_BY_ID, type CvConfig } from '../../content/cvs';
import { CV_PORTRAITS } from '../../content/cvPortraits';
import { Portrait } from './Portrait';
import { DEPARTMENTS } from '../../content/departments';
import { t } from '../../content/strings/i18n';
import { cvName } from '../helpers';

export const CV_STYLE = {
  employee: { frame: '#B8BEC9', pin: '#9AA3B2', inner: 'linear-gradient(#F4F5F7, #C9CED8)' },
  manager: { frame: '#4AA8F0', pin: '#2F8BD6', inner: 'linear-gradient(#EAF5FF, #A9D3F7)' },
  vision: { frame: '#F6C343', pin: '#C99A22', inner: 'linear-gradient(#FFF8E1, #F7DC8A)' },
  luck: { frame: '#7BD650', pin: '#4FA83A', inner: 'linear-gradient(#F0FFE8, #BDEBA6)' },
  crit: { frame: '#E5533D', pin: '#B53A28', inner: 'linear-gradient(#FFEDEA, #F5B3A8)' },
} as const;

/** Icon of what a CV boosts: the work or the unit below (employee), the department (manager), Visibility (Vision manager). */
export function CvTargetIcon({ cfg, size = 14 }: { cfg: CvConfig; size?: number }) {
  if (cfg.kind === 'vision') return <VisIcon size={size} />;
  if (cfg.kind === 'luck') return <CloverIcon size={size} />;
  if (cfg.kind === 'crit') return <BoltIcon size={size} />;
  if (cfg.kind === 'manager' || cfg.tier === 0) return <Icon spec={DEPT_ICONS[cfg.dept]} size={size} stroke={2.5} />;
  return <Icon spec={GEN_ICONS[DEPARTMENTS[cfg.dept].tiers[cfg.tier! - 1].icon]} size={size} stroke={2.5} />;
}

/** A pinned CV card: grey for employees (one per generator), blue for managers (one per department). */
export const CvCard = memo(function CvCard({
  id,
  level,
  cards,
  need,
  onClick,
  showProgress = true,
  height = 104,
}: {
  id: string;
  level: number;
  cards: number;
  /** Cards needed for the next level (null at max level). */
  need: number | null;
  onClick?: () => void;
  showProgress?: boolean;
  height?: number;
}) {
  const cfg = CV_BY_ID[id];
  const style = CV_STYLE[cfg.kind];
  const ready = need !== null && cards >= need;
  const icon = cfg.kind === 'employee' ? GEN_ICONS[DEPARTMENTS[cfg.dept].tiers[cfg.tier!].icon] : DEPT_ICONS[cfg.dept];
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${cvName(id)}, ${t(`cv.kind.${cfg.kind}`)}, ${t('coworkers.level', { n: level })}`}
      style={{ position: 'relative', display: 'flex', flexDirection: 'column', background: 'none', border: 0, padding: 0, minWidth: 0, width: '100%' }}
    >
      <span
        aria-hidden="true"
        style={{ position: 'absolute', left: '50%', top: -9, marginLeft: -8, width: 16, height: 16, borderRadius: 999, background: style.pin, border: '3px solid var(--outline)', zIndex: 3 }}
      />
      <div style={{ width: '100%', background: style.frame, border: '4px solid var(--outline)', borderRadius: 8, padding: 4, boxShadow: '0 5px 0 rgba(27,29,34,0.45)' }}>
        <div
          style={{
            position: 'relative',
            background: style.inner,
            border: '3px solid var(--outline)',
            borderRadius: 4,
            height,
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* The character on the CV, with the job's icon in the corner */}
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'flex-end' }} aria-hidden="true">
            <Portrait p={CV_PORTRAITS[id]} height={height} />
          </div>
          <span
            aria-hidden="true"
            style={{ position: 'absolute', top: 3, left: 3, background: 'rgba(255,255,255,0.85)', border: '2px solid var(--outline)', borderRadius: 6, padding: 1, display: 'flex' }}
          >
            <Icon spec={icon} size={Math.round(height * 0.2)} stroke={3} />
          </span>
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, background: 'rgba(27,29,34,0.72)', textAlign: 'center', padding: '2px 0' }}>
            <span className="ol ol-sm" style={{ fontSize: 14, color: 'var(--insight)' }}>
              {t('coworkers.level', { n: level })}
            </span>
          </div>
        </div>
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3, padding: '3px 0 1px', minWidth: 0 }}>
          <span style={{ flexShrink: 0, display: 'flex' }} aria-hidden="true">
            <CvTargetIcon cfg={cfg} size={13} />
          </span>
          <span
            style={{
              font: '900 9px var(--font-body)',
              color: 'var(--outline)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {cvName(id).toUpperCase()}
          </span>
        </span>
      </div>
      {showProgress && (
        <>
          <div style={{ position: 'relative', marginTop: 4, marginLeft: 12, height: 22, border: '3px solid var(--outline)', borderRadius: 6, background: 'var(--panel-border)', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${need === null ? 100 : Math.min(100, (cards / need) * 100)}%`, background: ready || need === null ? 'var(--green)' : 'var(--blue)' }} />
            <span className="ol ol-sm" style={{ position: 'absolute', left: 0, right: 0, top: 0, textAlign: 'center', fontSize: 13, lineHeight: '16px' }}>
              {need === null ? t('cv.max') : `${cards}/${need}`}
            </span>
          </div>
          <svg className={ready ? 'bounce' : ''} width="28" height="30" viewBox="0 0 28 30" aria-hidden="true" style={{ position: 'absolute', left: -6, bottom: -4 }}>
            <path d="M14 2 L26 16 H19 V28 H9 V16 H2Z" fill={ready ? 'var(--green)' : 'var(--blue)'} stroke="#1B1D22" strokeWidth="3" strokeLinejoin="round" />
          </svg>
        </>
      )}
    </button>
  );
});
