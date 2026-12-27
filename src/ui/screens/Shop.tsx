import { useEffect, useState } from 'react';
import { CloverIcon, GEN_ICONS, Icon, InsightIcon, StockIcon, VisIcon } from '../../assets/icons';
import { ADVISOR_IDS, ADVISOR_LUCK, ADVISOR_MAX_LEVEL, INSIGHT_PACKS, SHOP_FOLDER_CAP, advisorMult, insightPackAmount, type AdvisorId } from '../../content/advisors';
import { t } from '../../content/strings/i18n';
import { attendanceStatus } from '../../engine/attendance';
import { advisorCardCost, advisorCardsNeeded, advisorState, canUpgradeAdvisor, nextShopFolderKind, shopFolderStatus } from '../../engine/advisors';
import { formatDuration, formatNumber } from '../../engine/format';
import { purchaseService, type Product } from '../../services/monetization';
import { useGame, useGameStore } from '../../store/gameStore';
import { ChunkyButton, LevelUpBurst, OutlinedText } from '../components/basics';
import { Folder } from '../components/Folder';
import { useNow } from '../hooks';
import { ScreenHeader } from './Misc';

export const ADVISOR_STYLE: Record<AdvisorId, { frame: string; icon: () => JSX.Element }> = {
  vision: { frame: '#F6C343', icon: () => <VisIcon size={40} /> },
  production: { frame: '#E0402E', icon: () => <Icon spec={GEN_ICONS.factory} size={40} stroke={3} /> },
  luck: { frame: '#7BD650', icon: () => <CloverIcon size={40} /> },
};

/** What an Advisor does at a level, as text. */
export function advisorEffect(id: AdvisorId, level: number): string {
  if (level <= 0) return t('advisor.notOwned');
  if (id === 'luck') return t('advisor.effectLuck', { pct: Math.round((ADVISOR_LUCK[level] ?? 0) * 100) });
  return t(id === 'vision' ? 'advisor.effectVision' : 'advisor.effectProduction', { x: advisorMult(level) });
}

/** Square Advisor card (shop and reward screen). */
export function AdvisorCard({ id, level }: { id: AdvisorId; level: number }) {
  const st = ADVISOR_STYLE[id];
  return (
    <div style={{ background: st.frame, border: '4px solid var(--outline)', borderRadius: 10, padding: 4, boxShadow: '0 5px 0 rgba(0,0,0,0.4)', width: '100%' }}>
      <div style={{ background: 'linear-gradient(#FFFFFF, #E9ECF1)', border: '3px solid var(--outline)', borderRadius: 6, height: 76, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
        {st.icon()}
        <span className="ol ol-sm" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, background: 'rgba(27,29,34,0.72)', textAlign: 'center', fontSize: 13, color: 'var(--gold)' }}>
          {level > 0 ? t('coworkers.level', { n: level }) : t('advisor.new')}
        </span>
      </div>
      <div style={{ font: '900 10px var(--font-body)', color: 'var(--outline)', textAlign: 'center', paddingTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {t(`advisor.name.${id}`).toUpperCase()}
      </div>
    </div>
  );
}

function AdvisorRow({ id }: { id: AdvisorId }) {
  const level = useGame((s) => advisorState(s, id).level);
  const cards = useGame((s) => advisorState(s, id).cards);
  const so = useGame((s) => s.stockOptions);
  const canUp = useGame((s) => canUpgradeAdvisor(s, id));
  const cost = useGame((s) => advisorCardCost(s, id));
  const buyCard = useGameStore((s) => s.buyAdvisorCard);
  const upgrade = useGameStore((s) => s.upgradeAdvisor);
  const [burst, setBurst] = useState(0);
  const need = advisorCardsNeeded(level);
  const maxed = level >= ADVISOR_MAX_LEVEL;
  return (
    <div className="panel" style={{ padding: 10, display: 'flex', gap: 10, alignItems: 'center' }}>
      <div style={{ width: 86, flexShrink: 0 }}>
        <LevelUpBurst trigger={burst} text={t('cv.levelUp', { n: level })}>
          <AdvisorCard id={id} level={level} />
        </LevelUpBurst>
      </div>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ font: '800 13px/1.3 var(--font-body)' }}>{advisorEffect(id, level)}</div>
        {!maxed && level > 0 && (
          <div style={{ font: '800 12px var(--font-body)', color: 'var(--text-soft)' }}>
            {t('advisor.next', { effect: advisorEffect(id, level + 1), have: cards, need: need ?? 0 })}
          </div>
        )}
        <div style={{ display: 'flex', gap: 6 }}>
          {!maxed && (
            <ChunkyButton tone={so >= cost ? 'gold' : 'grey'} disabled={so < cost} onClick={() => buyCard(id)} size={13} style={{ flex: 1, padding: '2px 6px' }}>
              <StockIcon size={16} /> {t('advisor.buyCard', { n: cost })}
            </ChunkyButton>
          )}
          {need !== null && (
            <ChunkyButton tone={canUp ? 'green' : 'grey'} disabled={!canUp} className={canUp ? 'glow' : ''} onClick={() => {
                upgrade(id);
                setBurst((b) => b + 1);
              }} size={13} style={{ flex: 1, padding: '2px 6px' }}>
              {t('advisor.upgrade', { have: cards, need })}
            </ChunkyButton>
          )}
          {maxed && <span className="ol" style={{ color: 'var(--gold)' }}>{t('cv.max')}</span>}
        </div>
      </div>
    </div>
  );
}

function AttendanceRow() {
  const now = useNow(1000);
  const status = useGame((s) => JSON.stringify(attendanceStatus(s, now)));
  const openModal = useGameStore((s) => s.openModal);
  const st = JSON.parse(status) as ReturnType<typeof attendanceStatus>;
  return (
    <button type="button" className="panel" onClick={() => openModal({ type: 'attendance' })} style={{ padding: 12, display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', width: '100%' }}>
      <span className={st.canClaim ? 'bounce' : ''} style={{ width: 52, height: 52, flexShrink: 0, borderRadius: 10, border: '3px solid var(--outline)', background: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--outline)' }}>
        <span style={{ font: '900 10px var(--font-body)', background: 'var(--red, #E0402E)', color: '#fff', alignSelf: 'stretch', textAlign: 'center' }}>{t('attendance.dayShort')}</span>
        <span style={{ font: '900 22px var(--font-body)' }}>{st.day}</span>
      </span>
      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <OutlinedText size={18}>{t('attendance.title')}</OutlinedText>
        <span style={{ font: '800 13px var(--font-body)', color: 'var(--text-soft)' }}>
          {st.canClaim ? t('attendance.ready', { n: st.day }) : t('attendance.comeBack')}
        </span>
      </span>
      <span className={`chunky ol ${st.canClaim ? 'green glow' : 'grey'}`} style={{ fontSize: 15, padding: '6px 12px' }}>
        {st.canClaim ? t('attendance.claimShort') : '✓'}
      </span>
    </button>
  );
}

function FreeFolder() {
  const now = useNow(1000);
  const status = useGame((s) => JSON.stringify(shopFolderStatus(s, now)));
  const kind = useGame((s) => nextShopFolderKind(s));
  const opened = useGame((s) => s.shop.opened);
  const open = useGameStore((s) => s.openShopFolder);
  const { ready, nextIn } = JSON.parse(status) as { ready: number; nextIn: number };
  return (
    <div className="panel" style={{ padding: 12, display: 'flex', alignItems: 'center', gap: 12 }}>
      <div className={ready > 0 ? 'bounce' : ''} style={{ width: 84, flexShrink: 0 }}>
        <Folder kind={kind} width={84} />
      </div>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <OutlinedText size={18}>{t(`shop.folder.${kind}`)}</OutlinedText>
        <div style={{ font: '800 12px/1.3 var(--font-body)', color: 'var(--text-soft)' }}>
          {t('shop.folderRhythm', { n: opened })}
        </div>
        <div style={{ font: '800 13px var(--font-body)' }}>
          {t('shop.folderReady', { n: ready, cap: SHOP_FOLDER_CAP })}
          {nextIn > 0 && ` · ${t('shop.folderNext', { time: formatDuration(nextIn) })}`}
        </div>
      </div>
      <ChunkyButton tone={ready > 0 ? 'green' : 'grey'} disabled={ready <= 0} className={ready > 0 ? 'glow' : ''} onClick={open}>
        {t('shop.open')}
      </ChunkyButton>
    </div>
  );
}

export function ShopScreen() {
  const so = useGame((s) => formatNumber(s.stockOptions, s.settings.notation));
  const soNum = useGame((s) => s.stockOptions);
  const years = useGame((s) => s.years);
  const notation = useGame((s) => s.settings.notation);
  const buyPack = useGameStore((s) => s.buyInsightPack);
  const toast = useGameStore((s) => s.toast);
  const [products, setProducts] = useState<Product[]>([]);
  useEffect(() => {
    void purchaseService.listProducts().then(setProducts);
  }, []);
  const buy = async (p: Product) => {
    const res = await purchaseService.purchase(p.id);
    if (res !== 'purchased') toast(t('shop.soon'));
  };

  return (
    <div className="screen carpet">
      <ScreenHeader title={t('shop.title')} bg="var(--gold-shade)" />
      <div className="scroll" style={{ padding: '14px 12px calc(var(--tabbar-h) + var(--safe-bottom) + 16px)', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <span className="pill" style={{ height: 34 }}>
            <StockIcon /> <span className="ol" style={{ color: 'var(--stock)' }}>{so}</span>
          </span>
        </div>
        <AttendanceRow />
        <FreeFolder />

        <OutlinedText size={20}>{t('shop.advisors')}</OutlinedText>
        <div style={{ font: '800 13px/1.35 var(--font-body)', color: 'var(--text-soft)' }}>{t('shop.advisorsBody')}</div>
        {ADVISOR_IDS.map((id) => (
          <AdvisorRow key={id} id={id} />
        ))}

        <OutlinedText size={20}>{t('shop.insightPacks')}</OutlinedText>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
          {INSIGHT_PACKS.map((p) => (
            <div key={p.id} className="card-white" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: 10 }}>
              <InsightIcon size={p.id === 'big' ? 46 : 34} />
              <span style={{ font: '900 13px var(--font-body)' }}>{t(`shop.pack.${p.id}`)}</span>
              <span style={{ font: '900 18px var(--font-body)', color: '#2F8BD6' }}>+{formatNumber(insightPackAmount(p.base, years), notation)}</span>
              <ChunkyButton tone={soNum >= p.cost ? 'gold' : 'grey'} disabled={soNum < p.cost} size={14} onClick={() => buyPack(p.id)} style={{ width: '100%', padding: '2px 4px' }}>
                <StockIcon size={16} /> {p.cost}
              </ChunkyButton>
            </div>
          ))}
        </div>
        <div style={{ font: '800 12px var(--font-body)', color: 'var(--text-soft)', textAlign: 'center' }}>{t('shop.packsGrow')}</div>

        {/* Real-money items stay hidden until billing exists. */}
        {purchaseService.isAvailable() && (
        <>
        <OutlinedText size={20}>{t('shop.cosmetics')}</OutlinedText>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, marginBottom: 6 }}>
          {products
            .filter((p) => p.kind === 'cosmetic')
            .map((p) => (
              <div key={p.id} className="card-white" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: 8 }}>
                <Icon spec={GEN_ICONS[p.id === 'mug' ? 'mug' : p.id === 'plant' ? 'palm' : 'laptop']} size={40} />
                <span style={{ font: '900 12px/1.2 var(--font-body)', textAlign: 'center', minHeight: 44 }}>{t(`shop.items.${p.id}`)}</span>
                <ChunkyButton tone="grey" size={12} onClick={() => void buy(p)} style={{ width: '100%', padding: '2px 4px' }}>
                  {p.price || t('shop.buy')}
                </ChunkyButton>
              </div>
            ))}
        </div>
        </>
        )}
        <div style={{ font: '800 12px var(--font-body)', color: 'var(--text-soft)', textAlign: 'center', marginTop: 8 }}>{t('shop.version', { v: __APP_VERSION__ })}</div>
      </div>
    </div>
  );
}
