import { BALANCE } from '../../content/balance';
import { DEPARTMENTS, DEPT_IDS, type DeptId } from '../../content/departments';
import { GEN_ICONS, Icon, InsightIcon } from '../../assets/icons';
import { t } from '../../content/strings/i18n';
import { formatDuration, formatNumber } from '../../engine/format';
import { genUpgradeCost } from '../../engine/production';
import type { OfflineReport } from '../../engine/offline';
import { EVENT_BY_ID } from '../../engine/events';
import { useGame, useGameStore } from '../../store/gameStore';
import { ChunkyButton, Modal, OutlinedText, SpeechBubble } from '../components/basics';
import { genName, resName } from '../helpers';

export function UpgradeGenModal({ dept, tier }: { dept: DeptId; tier: number }) {
  const level = useGame((s) => s.genLevels[dept][tier]);
  const cost = useGame((s) => genUpgradeCost(s, dept, tier));
  const insights = useGame((s) => s.insights);
  const upgrade = useGameStore((s) => s.upgradeGenerator);
  const close = useGameStore((s) => () => s.openModal(null));
  const name = genName(dept, tier);
  const ok = insights >= cost;
  return (
    <Modal title={t('office.upgradeTitle', { name })} onClose={close}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <div
          style={{
            width: 70,
            height: 70,
            flexShrink: 0,
            borderRadius: 999,
            background: 'var(--blue)',
            border: '4px solid var(--outline)',
            boxShadow: 'inset 0 -7px 0 var(--blue-shade)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon spec={GEN_ICONS[DEPARTMENTS[dept].tiers[tier].icon]} size={44} stroke={3.5} />
        </div>
        <div>
          <div style={{ font: '800 14px/1.35 var(--font-body)', color: 'var(--text-soft)' }}>{t(`gen.${dept}.${tier}.desc`)}</div>
          <div style={{ font: '800 14px/1.35 var(--font-body)', marginTop: 6 }}>
            {t('office.upgradeBody', { lvl: level, next: level + 1, pct: BALANCE.genUpgradePctPerLevel, name })}
          </div>
        </div>
      </div>
      <ChunkyButton tone={ok ? 'blue' : 'grey'} disabled={!ok} onClick={() => upgrade(dept, tier)} style={{ width: '100%' }}>
        <InsightIcon size={18} /> {t('office.upgradeBuy', { cost })}
      </ChunkyButton>
    </Modal>
  );
}

export function BoostModal() {
  const left = useGame((s) => (s.time < s.boostUntil ? s.boostUntil - s.time : 0));
  const coffeeBreak = useGameStore((s) => s.coffeeBreak);
  const close = useGameStore((s) => () => s.openModal(null));
  return (
    <Modal title={t('boost.title')} onClose={close} headBg="var(--green)">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Icon spec={GEN_ICONS.mug} size={64} />
        <div style={{ font: '800 15px/1.35 var(--font-body)' }}>{t('boost.body')}</div>
      </div>
      {left > 0 && <div style={{ font: '800 14px var(--font-body)', color: 'var(--gold)' }}>{t('boost.active', { time: formatDuration(left) })}</div>}
      <ChunkyButton tone="green" onClick={() => void coffeeBreak()} style={{ width: '100%' }}>
        {t('boost.watch')}
      </ChunkyButton>
    </Modal>
  );
}

export function WelcomeModal({ report }: { report: OfflineReport }) {
  const notation = useGame((s) => s.settings.notation);
  const close = useGameStore((s) => () => s.openModal(null));
  const emails = report.produced.comms;
  const fmt = (v: Parameters<typeof formatNumber>[0]) => formatNumber(v, notation);
  return (
    <Modal title={t('welcome.title')} headBg="var(--green)" onClose={close}>
      <SpeechBubble name={t('hr.short')}>
        {emails.gt(0)
          ? t('welcome.team', { emails: fmt(emails), unread: fmt(emails.mul(0.003).floor().add(1)) })
          : t('welcome.teamNoEmails')}
      </SpeechBubble>
      <div style={{ font: '800 14px var(--font-body)', color: 'var(--text-soft)' }}>
        {t('welcome.away', { time: formatDuration(report.awaySec * 1000) })}
        {report.capped && <> {t('welcome.capped', { h: Math.round(report.creditedSec / 3600) })}</>}
      </div>
      {report.visGained.gt(0) && (
        <div className="card-white" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ font: '900 14px var(--font-body)' }}>{t('welcome.earned')}</span>
          <OutlinedText size={20} color="var(--gold)">
            +{fmt(report.visGained)}
          </OutlinedText>
        </div>
      )}
      <div className="card-white">
        <div style={{ font: '900 14px var(--font-body)', marginBottom: 4 }}>{t('welcome.produced')}</div>
        {DEPT_IDS.filter((d) => report.produced[d].gt(0)).map((d) => (
          <div key={d} style={{ display: 'flex', justifyContent: 'space-between', font: '800 14px var(--font-body)' }}>
            <span>{resName(d)}</span>
            <span>+{fmt(report.produced[d])}</span>
          </div>
        ))}
      </div>
      <div style={{ font: '800 13px var(--font-body)', color: 'var(--green)' }}>✔ {t('welcome.morale')}</div>
      <ChunkyButton onClick={close} style={{ width: '100%' }}>
        {t('welcome.collect')}
      </ChunkyButton>
    </Modal>
  );
}

/** Random office event toast (bottom sheet above the tab bar). */
export function EventToast() {
  const ev = useGame((s) => s.event);
  const left = useGame((s) => (s.event ? Math.ceil((s.event.expires - s.time) / 1000) : 0));
  const answer = useGameStore((s) => s.answerEvent);
  if (!ev) return null;
  const cfg = EVENT_BY_ID[ev.id];
  return (
    <div
      role="alertdialog"
      aria-label={t(`events.${ev.id}.title`)}
      style={{
        position: 'absolute',
        left: 8,
        right: 8,
        bottom: 'calc(var(--tabbar-h) + var(--safe-bottom) + 10px)',
        zIndex: 40,
        background: '#fff',
        color: 'var(--outline)',
        border: '4px solid var(--outline)',
        borderRadius: 14,
        padding: '10px 12px',
        boxShadow: '0 6px 0 rgba(0,0,0,0.4)',
        animation: 'pop-in 0.25s ease',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ font: '400 18px/1.1 var(--font-display)' }}>{t(`events.${ev.id}.title`)}</div>
        <span style={{ font: '900 13px var(--font-body)', color: '#9AA3B2' }}>{left}s</span>
      </div>
      <div style={{ font: '700 14px/1.3 var(--font-body)', margin: '4px 0 8px' }}>{t(`events.${ev.id}.body`)}</div>
      <div style={{ display: 'flex', gap: 8 }}>
        {cfg.choices.map((c, i) => (
          <ChunkyButton key={c.id} tone={i === 0 ? 'green' : 'blue'} size={15} onClick={() => answer(c.id)} style={{ flex: 1, flexDirection: 'column', gap: 0 }}>
            <span>{t(`events.${ev.id}.${c.id}`)}</span>
            {t(`events.${ev.id}.${c.id}Hint`) !== `events.${ev.id}.${c.id}Hint` && (
              <span style={{ fontSize: 11, fontFamily: 'var(--font-body)', fontWeight: 900, textShadow: 'none' }}>{t(`events.${ev.id}.${c.id}Hint`)}</span>
            )}
          </ChunkyButton>
        ))}
      </div>
    </div>
  );
}
