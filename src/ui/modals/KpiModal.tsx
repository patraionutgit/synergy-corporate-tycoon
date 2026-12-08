import { InsightIcon } from '../../assets/icons';
import { FOLDER_CVS, FOLDER_INSIGHTS, folderInsightScale } from '../../content/folders';
import { OKRS, okrTarget } from '../../content/okrs';
import { t } from '../../content/strings/i18n';
import { formatNumber } from '../../engine/format';
import { dmin } from '../../engine/decimal';
import { kpiFolder, okrProgress, okrRatio } from '../../engine/okrs';
import { useGame, useGameStore } from '../../store/gameStore';
import { ChunkyButton, Modal } from '../components/basics';
import { Folder } from '../components/Folder';
import { OkrIcon } from '../components/OkrIcon';
import { okrTitle } from '../helpers';

/** A KPI up close: what to do, how far you are, and the folder it pays. */
export function KpiModal({ okrId }: { okrId: string }) {
  const close = useGameStore((s) => s.closeModal);
  const okr = OKRS.flat().find((o) => o.id === okrId);
  const notation = useGame((s) => s.settings.notation);
  const title = useGame((s) => (okr ? okrTitle(okr, s.settings.notation) : ''));
  const ratio = useGame((s) => (okr ? okrRatio(s, okr) : 0));
  const progress = useGame((s) =>
    okr ? `${formatNumber(dmin(okrProgress(s, okr), okrTarget(okr.goal)), s.settings.notation)} / ${formatNumber(okrTarget(okr.goal), s.settings.notation)}` : '',
  );
  const years = useGame((s) => s.years);
  const kind = useGame((s) => kpiFolder(s, okrId));
  if (!okr) return null;
  const scale = folderInsightScale(years);
  const range = `${formatNumber(Math.round(FOLDER_INSIGHTS[kind][0] * scale), notation)}–${formatNumber(Math.round(FOLDER_INSIGHTS[kind][1] * scale), notation)}`;

  return (
    <Modal
      title={t('kpi.title')}
      onClose={close}
      headBg="var(--manila)"
      headColor="var(--outline)"
      kicker={<div style={{ font: '900 12px var(--font-body)', letterSpacing: '0.08em', color: 'var(--outline)' }}>{t('kpi.kicker', { n: years })}</div>}
    >
      <div className="card-white" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ flexShrink: 0 }}>
          <OkrIcon goal={okr.goal} size={44} />
        </span>
        <span style={{ font: '900 18px/1.25 var(--font-body)' }}>{title}</span>
      </div>
      <div style={{ position: 'relative', height: 30, border: '3px solid var(--outline)', borderRadius: 999, background: 'var(--panel-border)', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${ratio * 100}%`, background: 'var(--gold)' }} />
        <span className="ol ol-sm" style={{ position: 'absolute', inset: 0, textAlign: 'center', fontSize: 16, lineHeight: '24px' }}>
          {progress}
        </span>
      </div>

      <div style={{ font: '900 15px var(--font-body)', textAlign: 'center' }}>{t('kpi.reward')}</div>
      <div className="card-white" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 12 }}>
        <div className={kind === 'gold' ? 'bounce' : ''} style={{ flexShrink: 0 }}>
          <Folder kind={kind} width={96} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ font: '900 18px var(--font-body)', color: kind === 'gold' ? 'var(--gold-shade)' : 'var(--outline)' }}>{t(kind === 'gold' ? 'kpi.gold' : 'kpi.normal')}</span>
          <span style={{ font: '800 14px var(--font-body)' }}>{t('kpi.cvs', { n: FOLDER_CVS[kind] })}</span>
          <span style={{ font: '800 14px var(--font-body)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <InsightIcon size={15} /> {t('kpi.insights', { range })}
          </span>
          {kind === 'gold' && years >= 2 && <span style={{ font: '800 12px/1.3 var(--font-body)', color: '#6B5A1E' }}>{t('kpi.goldManager')}</span>}
        </div>
      </div>
      <ChunkyButton onClick={close} size={20} style={{ minHeight: 54 }}>
        {t('kpi.getToWork')}
      </ChunkyButton>
    </Modal>
  );
}
