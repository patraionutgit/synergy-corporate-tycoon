import { useState } from 'react';
import { CardsIcon, CloseIcon, InsightIcon, StockIcon } from '../../assets/icons';
import { COWORKERS, RARITIES, type Rarity } from '../../content/coworkers';
import { t } from '../../content/strings/i18n';
import { dupesNeeded } from '../../engine/coworkers';
import { formatNumber } from '../../engine/format';
import { useGame, useGameStore } from '../../store/gameStore';
import { ChunkyButton, CurrencyPill } from '../components/basics';
import { CoworkerCard } from '../components/CoworkerCard';

const RARITY_ORDER: Record<Rarity, number> = { nephew: 0, key: 1, full: 2, free: 3 };

function CardSlot({ id }: { id: string }) {
  const level = useGame((s) => s.cards[id]?.level ?? 0);
  const have = useGame((s) => s.cards[id]?.dupes ?? 0);
  const benched = useGame((s) => s.cards[id]?.benched ?? false);
  const openModal = useGameStore((s) => s.openModal);
  return (
    <CoworkerCard
      id={id}
      level={level}
      have={have}
      need={dupesNeeded(id, Math.max(1, level))}
      owned={level > 0}
      benched={benched}
      onClick={() => openModal({ type: 'card', id })}
    />
  );
}

export function CoworkersScreen() {
  const [filter, setFilter] = useState<Rarity | 'all'>('all');
  const owned = useGame((s) => Object.values(s.cards).filter((c) => c.level > 0).length);
  const insights = useGame((s) => formatNumber(s.insights, s.settings.notation));
  const so = useGame((s) => formatNumber(s.stockOptions, s.settings.notation));
  const ownedIds = useGame((s) => Object.keys(s.cards).filter((id) => s.cards[id].level > 0).sort().join(','));
  const packs = useGame((s) => s.packs);
  const setScreen = useGameStore((s) => s.setScreen);
  const openModal = useGameStore((s) => s.openModal);

  const ownedSet = new Set(ownedIds.split(','));
  const list = COWORKERS.filter((c) => filter === 'all' || c.rarity === filter).sort(
    (a, b) => Number(ownedSet.has(b.id)) - Number(ownedSet.has(a.id)) || RARITY_ORDER[a.rarity] - RARITY_ORDER[b.rarity],
  );
  const cycleFilter = () => {
    const order: (Rarity | 'all')[] = ['all', ...RARITIES];
    setFilter(order[(order.indexOf(filter) + 1) % order.length]);
  };

  return (
    <div className="screen cork">
      <header
        style={{
          background: 'var(--topbar)',
          borderBottom: '4px solid var(--topbar-dark)',
          padding: 'calc(18px + var(--safe-top)) 10px 12px',
          display: 'flex',
          gap: 6,
          alignItems: 'center',
        }}
      >
        <CurrencyPill icon={<CardsIcon />} value={`${owned}/${COWORKERS.length}`} color="var(--green)" label={t('tabs.coworkers')} style={{ flex: 1, height: 36 }} />
        <CurrencyPill icon={<InsightIcon size={18} />} value={insights} color="var(--insight)" plusColor="var(--blue)" onPlus={() => setScreen('okrs')} label={t('currency.insights')} style={{ flex: 1, height: 36 }} />
        <CurrencyPill icon={<StockIcon />} value={so} color="var(--stock)" plusColor="var(--gold)" onPlus={() => setScreen('shop')} label={t('currency.stockOptions')} style={{ flex: 0.8, height: 36 }} />
        <ChunkyButton tone="dark" size={14} onClick={cycleFilter} style={{ height: 40, minHeight: 40, padding: '0 8px', ['--c' as string]: 'var(--slate-hi)', ['--cs' as string]: '#4A4F5A' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10" cy="10" r="6.5" fill="#FFFFFF" stroke="#1B1D22" strokeWidth="3" />
            <path d="M15 15 L21 21" stroke="#1B1D22" strokeWidth="4" strokeLinecap="round" />
          </svg>
          {filter === 'all' ? t('coworkers.rarityFilter') : t(`coworkers.rarity.${filter}`).toUpperCase().slice(0, 10)}
        </ChunkyButton>
      </header>

      <div style={{ position: 'relative', height: 54, marginTop: 6, flexShrink: 0 }}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 10,
            right: 54,
            height: 40,
            background: 'var(--manila)',
            border: '4px solid var(--outline)',
            borderLeft: 0,
            borderRadius: '0 10px 0 0',
            boxShadow: 'inset 0 -5px 0 var(--manila-shade)',
            display: 'flex',
            alignItems: 'center',
            paddingLeft: 14,
          }}
        >
          <span className="ol" style={{ fontSize: 22 }}>
            {t('coworkers.title')}
          </span>
        </div>
        <div style={{ position: 'absolute', left: '49%', top: 0, width: 70, height: 16, background: 'var(--manila)', border: '4px solid var(--outline)', borderBottom: 0, borderRadius: '8px 8px 0 0' }} />
        <ChunkyButton tone="red" onClick={() => setScreen('office')} ariaLabel={t('coworkers.close')} style={{ position: 'absolute', right: 8, top: 8, width: 42, height: 42, minHeight: 42, padding: 0 }}>
          <CloseIcon />
        </ChunkyButton>
      </div>

      <div className="scroll" style={{ paddingBottom: 'calc(var(--tabbar-h) + var(--safe-bottom) + 84px)' }}>
        <section style={{ padding: '14px 12px 0', display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', columnGap: 10, rowGap: 18 }}>
          {list.map((c) => (
            <CardSlot key={c.id} id={c.id} />
          ))}
        </section>
      </div>

      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 'calc(var(--tabbar-h) + var(--safe-bottom))',
          padding: '8px 10px',
          display: 'flex',
          gap: 8,
          background: 'linear-gradient(transparent, rgba(27,29,34,0.55) 40%)',
          zIndex: 5,
        }}
      >
        <ChunkyButton tone="purple" onClick={() => openModal({ type: 'recruit' })} style={{ flex: 1, minHeight: 52 }} className={packs > 0 ? 'glow' : ''}>
          {t('coworkers.recruit')}
          {packs > 0 && (
            <span className="badge ol ol-sm" style={{ position: 'static', background: 'var(--green)' }}>
              {packs}
            </span>
          )}
        </ChunkyButton>
        <ChunkyButton tone="blue" onClick={() => openModal({ type: 'headhunt' })} style={{ flex: 1, minHeight: 52 }}>
          {t('coworkers.headhunt')}
        </ChunkyButton>
      </div>
    </div>
  );
}
