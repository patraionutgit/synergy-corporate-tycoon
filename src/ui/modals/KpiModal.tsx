import { InsightIcon } from '../../assets/icons';
import { FOLDER_CVS, FOLDER_INSIGHTS, folderInsightScale, kpiStep } from '../../content/folders';
import { OKRS, okrTarget } from '../../content/okrs';
import { t } from '../../content/strings/i18n';
import { formatNumber } from '../../engine/format';
import { okrProgress, okrRatio } from '../../engine/okrs';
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
    okr ? `${formatNumber(Math.min(okrProgress(s, okr), okrTarget(okr.goal)), s.settings.notation)} / ${formatNumber(okrTarget(okr.goal), s.settings.notation)}` : '',
  );
  const years = useGame((s) => s.years);
  const goldLeft = useGame((s) => Math.max(0, kpiStep(s.years).gold - Object.values(s.folders).filter((k) => k === 'gold').length));
  if (!okr) return null;
  const scale = folderInsightScale(years);
  const range = (k: 'normal' | 'gold') => `${formatNumber(Math.round(FOLDER_INSIGHTS[k][0] * scale), notation)}–${formatNumber(Math.round(FOLDER_INSIGHTS[k][1] * scale), notation)}`;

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

      <div style={{ font: '900 15px var(--font-body)' }}>{t('kpi.reward')}</div>
      <div style={{ display: 'flex', gap: 10 }}>
        {(['normal', 'gold'] as const).map((k) => (
          <div
            key={k}
            className="card-white"
            style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: 8, opacity: k === 'gold' && goldLeft === 0 ? 0.45 : 1 }}
          >
            <Folder kind={k} width={78} />
            <span style={{ font: '900 13px var(--font-body)' }}>{t(k === 'gold' ? 'kpi.gold' : 'kpi.normal')}</span>
            <span style={{ font: '800 12px var(--font-body)' }}>{t('kpi.cvs', { n: FOLDER_CVS[k] })}</span>
            <span style={{ font: '800 12px var(--font-body)', display: 'flex', alignItems: 'center', gap: 3 }}>
              <InsightIcon size={13} /> {range(k)}
            </span>
          </div>
        ))}
      </div>
      <div style={{ font: '800 13px/1.35 var(--font-body)', color: 'var(--text-soft)', textAlign: 'center' }}>
        {goldLeft > 0 ? t(goldLeft === 1 ? 'kpi.goldLeftOne' : 'kpi.goldLeft', { n: goldLeft }) : t('kpi.noGoldLeft')}
      </div>
      <ChunkyButton onClick={close} size={20} style={{ minHeight: 54 }}>
        {t('kpi.getToWork')}
      </ChunkyButton>
    </Modal>
  );
}
