import { TabIcon } from '../../assets/icons';
import { BALANCE } from '../../content/balance';
import { DEPT_IDS, TIER_COUNT } from '../../content/departments';
import { t } from '../../content/strings/i18n';
import { upgradableCvCount } from '../../engine/cvs';
import { canUpgradeVision } from '../../engine/vision';
import { formatDuration } from '../../engine/format';
import { claimableCount } from '../../engine/okrs';
import { maxAffordable } from '../../engine/production';
import { isDeptUnlocked } from '../../engine/state';
import { shopFolderStatus } from '../../engine/advisors';
import { getMods, useGame, useGameStore, type Screen } from '../../store/gameStore';
import { useNow } from '../hooks';

export function liveEventStartsIn(createdWall: number, now: number): number {
  return createdWall + BALANCE.liveEventStartDays * 86400_000 - now;
}


function Tab({
  screen,
  bg,
  children,
  label,
  current,
}: {
  screen: Screen;
  bg?: string;
  children: React.ReactNode;
  label: string;
  current: Screen;
}) {
  const setScreen = useGameStore((s) => s.setScreen);
  const on = current === screen;
  return (
    <button
      type="button"
      aria-label={label}
      aria-current={on ? 'page' : undefined}
      onClick={() => setScreen(screen)}
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: on && !bg ? 'var(--slate-hi)' : bg ?? 'transparent',
        border: 0,
        borderRight: '3px solid var(--outline)',
        padding: 0,
        minHeight: 44,
        boxShadow: on && bg ? 'inset 0 0 0 4px rgba(255,255,255,0.45)' : undefined,
      }}
    >
      {children}
    </button>
  );
}

const bubble = (text: string, color = '#4FA83A') => (
  <span
    className="ol"
    style={{
      position: 'absolute',
      top: -16,
      left: '50%',
      transform: 'translateX(-50%)',
      background: '#fff',
      color,
      border: '2px solid var(--outline)',
      borderRadius: 6,
      fontSize: 13,
      padding: '0 5px',
      textShadow: 'none',
      whiteSpace: 'nowrap',
    }}
  >
    {text}
  </span>
);

const numBadge = (n: number, bg: string) => (
  <span className="ol ol-sm" style={{ position: 'absolute', top: -14, right: 6, background: bg, border: '2px solid var(--outline)', borderRadius: 6, fontSize: 13, padding: '0 4px' }}>
    {n}
  </span>
);

const timer = (text: string, color: string) => (
  <span className="ol ol-sm" style={{ fontSize: 13, background: 'var(--topbar-dark)', borderRadius: 6, padding: '0 5px', color, marginTop: 2 }}>
    {text}
  </span>
);

export function TabBar() {
  const current = useGameStore((s) => s.screen);
  const now = useNow(1000);
  const affordable = useGame((s) => {
    let n = 0;
    for (const d of DEPT_IDS) {
      if (!isDeptUnlocked(s, d)) continue;
      for (let i = 0; i < TIER_COUNT; i++) if (maxAffordable(s, d, i, getMods()).gt(0)) n++;
    }
    return n;
  });
  const cardsBadge = useGame((s) => s.packs + upgradableCvCount(s));
  const visionBadge = useGame((s) => DEPT_IDS.filter((d) => canUpgradeVision(s, d)).length);
  const claim = useGame((s) => claimableCount(s) > 0 || s.reviewReady);
  const createdWall = useGame((s) => s.createdWall);
  const shopReady = useGame((s) => shopFolderStatus(s, now).ready);
  const shopNext = useGame((s) => shopFolderStatus(s, now).nextIn);
  const eventIn = liveEventStartsIn(createdWall, now);

  return (
    <nav
      aria-label="Main"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: 'calc(var(--tabbar-h) + var(--safe-bottom))',
        paddingBottom: 'var(--safe-bottom)',
        display: 'grid',
        gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
        background: 'var(--slate)',
        borderTop: '4px solid var(--outline)',
        zIndex: 30,
      }}
    >
      <Tab screen="office" label={t('tabs.office')} current={current}>
        <TabIcon name="office" />
        {affordable > 0 && numBadge(affordable, 'var(--green)')}
      </Tab>
      <Tab screen="vision" label={t('vision.tab')} current={current}>
        <svg width="38" height="30" viewBox="0 0 24 18" aria-hidden="true">
          <path d="M1 9 C5 1.5 19 1.5 23 9 C19 16.5 5 16.5 1 9Z" fill="#F6C343" stroke="#1B1D22" strokeWidth="1.8" />
          <circle cx="12" cy="9" r="4" fill="#1B1D22" />
          <circle cx="13.5" cy="7.5" r="1.3" fill="#FFFFFF" />
        </svg>
        {current === 'vision' && (
          <span className="ol ol-sm" style={{ fontSize: 11, color: 'var(--gold)' }}>
            {t('vision.title')}
          </span>
        )}
        {visionBadge > 0 && numBadge(visionBadge, 'var(--green)')}
      </Tab>
      <Tab screen="coworkers" label={t('tabs.coworkers')} current={current}>
        <TabIcon name="coworkers" />
        {current === 'coworkers' && (
          <span className="ol ol-sm" style={{ fontSize: 12, color: 'var(--gold)' }}>
            {t('tabs.coworkers').toUpperCase()}
          </span>
        )}
        {cardsBadge > 0 && numBadge(cardsBadge, 'var(--blue)')}
      </Tab>
      <Tab screen="okrs" label={t('tabs.okrs')} current={current}>
        <TabIcon name="okrs" />
        {claim && bubble(t('tabs.claim'))}
      </Tab>
      <Tab screen="event" label={t('tabs.event')} current={current} bg="var(--pink)">
        <TabIcon name="event" />
        {timer(eventIn > 0 ? formatDuration(eventIn) : 'LIVE', 'var(--green)')}
      </Tab>
      <Tab screen="shop" label={t('tabs.shop')} current={current} bg="var(--gold)">
        <TabIcon name="shop" />
        {shopReady > 0 ? numBadge(shopReady, 'var(--green)') : null}
        {shopReady > 0 && current !== 'shop' && (
          <span className="shop-notice bounce ol ol-sm" aria-hidden="true">
            {t('tabs.freeFolder')}
          </span>
        )}
        {timer(shopReady > 0 ? t('tabs.free') : formatDuration(shopNext), 'var(--gold)')}
      </Tab>
    </nav>
  );
}
