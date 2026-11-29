import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { InsightIcon, StockIcon } from '../../assets/icons';
import { t } from '../../content/strings/i18n';
import { cvCardsNeeded, cvState, type CvDraw } from '../../engine/cvs';
import { useGame } from '../../store/gameStore';
import { ChunkyButton } from '../components/basics';
import { CvCard } from '../components/CvCard';
import { Folder } from '../components/Folder';
import { CvModal } from './CvModals';
import type { FolderLook } from '../components/Folder';
import type { AdvisorId } from '../../content/advisors';
import { AdvisorCard } from '../screens/Shop';
import { advisorState } from '../../engine/advisors';

/** Floating sparks in the background. */
function Sparks() {
  const sparks = useMemo(
    () => Array.from({ length: 16 }, (_, i) => ({ left: (i * 37) % 100, top: (i * 53) % 100, delay: (i % 7) * 0.5, size: 4 + (i % 3) * 3 })),
    [],
  );
  return (
    <div aria-hidden="true" style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      {sparks.map((s, i) => (
        <span
          key={i}
          className="spark"
          style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, animationDelay: `${s.delay}s` }}
        />
      ))}
    </div>
  );
}

/** Square resource tile of the summary (Insights, Stock Options). */
function ResourceTile({ icon, value, bg, inner }: { icon: ReactNode; value: string; bg: string; inner: string }) {
  return (
    <div className="reward-tile" style={{ background: '#1B2A47' }}>
      <div style={{ background: bg, border: '4px solid ' + inner, borderRadius: 6, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        {icon}
        <span className="ol" style={{ fontSize: 24 }}>
          {value}
        </span>
      </div>
    </div>
  );
}

/** Frame, name line and progress bar around a CV portrait, so the whole card is as tall as a resource tile. */
const CV_TILE_CHROME = 66;

function CvTile({ id, count, isNew, onOpen }: { id: string; count: number; isNew?: boolean; onOpen: (id: string) => void }) {
  const level = useGame((s) => cvState(s, id).level);
  const cards = useGame((s) => cvState(s, id).cards);
  // Same size as the Insights tile: that one is width / 0.82 tall.
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(100);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setHeight(Math.max(60, Math.round(el.clientWidth / 0.82 - CV_TILE_CHROME)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <CvCard id={id} level={level} cards={cards} need={cvCardsNeeded(level)} height={height} onClick={() => onOpen(id)} />
      <span className="ol ol-sm" style={{ position: 'absolute', right: -6, top: -10, zIndex: 4, fontSize: 16, background: 'var(--outline)', border: '2px solid #fff', borderRadius: 999, padding: '1px 7px', pointerEvents: 'none' }}>
        x{count}
      </span>
      {isNew && (
        <span className="ol ol-sm new-tag" style={{ position: 'absolute', left: -6, top: -10, zIndex: 4 }}>
          {t('letter.new')}
        </span>
      )}
    </div>
  );
}

type Item =
  | { kind: 'insights'; n: number }
  | { kind: 'stock'; n: number }
  | { kind: 'advisor'; id: AdvisorId }
  | { kind: 'cv'; id: string; count: number; cards: number; isNew: boolean };

function AdvisorTile({ id }: { id: AdvisorId }) {
  const level = useGame((s) => advisorState(s, id).level);
  return (
    <div style={{ paddingTop: 10 }}>
      <AdvisorCard id={id} level={level} />
    </div>
  );
}

/**
 * Full-screen reward reveal for OKR letters and CV packs: a sealed envelope
 * wiggles until you open it, then the rewards pop out one by one into a
 * "Reward summary" grid, with each CV's progress towards its next level.
 */
export function RewardScreen({
  kicker,
  subtitle,
  folder = 'normal',
  draws,
  insights = 0,
  stockOptions = 0,
  advisors = [],
  opened,
  onOpen,
  onClose,
}: {
  kicker: string;
  subtitle?: string;
  folder?: FolderLook;
  /** Advisor cards inside (red shop folders). */
  advisors?: AdvisorId[];
  /** Null until the envelope is opened (the letter is claimed on open). */
  draws: CvDraw[] | null;
  insights?: number;
  stockOptions?: number;
  opened: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const [phase, setPhase] = useState<'sealed' | 'opening' | 'summary'>(opened ? 'opening' : 'sealed');
  const [shown, setShown] = useState(0);

  const items = useMemo<Item[]>(() => {
    const list: Item[] = [];
    if (insights > 0) list.push({ kind: 'insights', n: insights });
    if (stockOptions > 0) list.push({ kind: 'stock', n: stockOptions });
    for (const id of advisors) list.push({ kind: 'advisor', id });
    const byId = new Map<string, { count: number; cards: number; isNew: boolean }>();
    for (const d of draws ?? []) {
      const cur = byId.get(d.id);
      byId.set(d.id, { count: (cur?.count ?? 0) + 1, cards: Math.max(cur?.cards ?? 0, d.cards), isNew: !!(cur?.isNew || d.isNew) });
    }
    for (const [id, v] of byId) list.push({ kind: 'cv', id, ...v });
    return list;
  }, [draws, insights, stockOptions, advisors]);

  // The flap opens, then the envelope bursts into the summary.
  useEffect(() => {
    if (phase !== 'opening' || !opened) return;
    const id = setTimeout(() => setPhase('summary'), 650);
    return () => clearTimeout(id);
  }, [phase, opened]);

  // Rewards pop out one at a time.
  useEffect(() => {
    if (phase !== 'summary' || shown >= items.length) return;
    const id = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 150 : 320);
    return () => clearTimeout(id);
  }, [phase, shown, items.length]);

  const [instant, setInstant] = useState(false);
  // "OPEN IT" shows everything at once; tapping anywhere else reveals the CVs one by one.
  const open = (all: boolean) => {
    if (phase !== 'sealed') return;
    setInstant(all);
    setPhase('opening');
    onOpen();
  };
  useEffect(() => {
    if (phase === 'summary' && instant && shown < items.length) setShown(items.length);
  }, [phase, instant, shown, items.length]);
  const done = phase === 'summary' && shown >= items.length;
  // Once everything is shown, the screen can't be left for 1 s (no skipping the reveal by accident).
  const [canLeave, setCanLeave] = useState(false);
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => setCanLeave(true), 1000);
    return () => clearTimeout(id);
  }, [done]);
  // Tapping a CV in the summary opens its CV window on top (upgrade right there), closing it returns here.
  const [viewing, setViewing] = useState<string | null>(null);

  return (
    <div className="reward-screen" role="dialog" aria-modal="true" aria-label={kicker} onClick={phase === 'sealed' ? () => open(false) : phase === 'summary' && !done ? () => setShown(items.length) : undefined}>
      <Sparks />
      {phase !== 'summary' ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: '0 24px' }}>
          <span className="ol" style={{ fontSize: 26, textAlign: 'center' }}>
            {kicker}
          </span>
          {subtitle && <span style={{ font: '800 15px/1.35 var(--font-body)', textAlign: 'center', color: 'var(--text-soft)', maxWidth: 320 }}>{subtitle}</span>}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              open(false);
            }}
            aria-label={t('letter.open')}
            className={phase === 'sealed' ? 'env-wiggle' : 'env-burst'}
            style={{ background: 'none', border: 0, padding: '30px 0 0', width: '100%', display: 'flex', justifyContent: 'center' }}
          >
            <Folder kind={folder} open={phase === 'opening'} width="86%" />
          </button>
        </div>
      ) : (
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 'calc(28px + var(--safe-top)) 16px 16px', display: 'flex', flexDirection: 'column' }}>
          <div className="ol" style={{ fontSize: 30, textAlign: 'center', marginBottom: 4, marginTop: 'auto' }}>
            {t('letter.summary')}
          </div>
          <div style={{ font: '800 13px var(--font-body)', color: 'var(--text-soft)', textAlign: 'center', marginBottom: 14, visibility: done && items.some((it) => it.kind === 'cv') ? 'visible' : 'hidden' }}>
            {t('letter.tapCv')}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 12, rowGap: 16, marginBottom: 'auto' }}>
            {items.map((it, i) => (
              <div key={i} className={i < shown ? 'reward-pop' : ''} style={{ position: 'relative', width: 'calc((100% - 24px) / 3)', visibility: i < shown ? 'visible' : 'hidden' }}>
                {i < shown && i === shown - 1 && <span className="puff" aria-hidden="true" />}
                {it.kind === 'insights' && <ResourceTile icon={<InsightIcon size={48} />} value={`+${it.n}`} bg="#2F8BD6" inner="#4AA8F0" />}
                {it.kind === 'stock' && <ResourceTile icon={<StockIcon size={54} />} value={`+${it.n}`} bg="#C99A22" inner="#F6C343" />}
                {it.kind === 'cv' && <CvTile id={it.id} count={it.count} isNew={it.isNew} onOpen={(id) => (done ? setViewing(id) : setShown(items.length))} />}
                {it.kind === 'advisor' && <AdvisorTile id={it.id} />}
              </div>
            ))}
          </div>
        </div>
      )}
      {viewing && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 70 }} onClick={(e) => e.stopPropagation()}>
          <CvModal id={viewing} onClose={() => setViewing(null)} />
        </div>
      )}
      <div style={{ padding: '12px 24px calc(20px + var(--safe-bottom))', position: 'relative' }} onClick={(e) => e.stopPropagation()}>
        {phase === 'sealed' && (
          <ChunkyButton
            onClick={() => open(true)}
            className="glow"
            size={22}
            style={{ width: '100%', minHeight: 60 }}
          >
            {t('letter.openNow')}
          </ChunkyButton>
        )}
        {phase === 'summary' && (
          <ChunkyButton onClick={done ? (canLeave ? onClose : undefined) : () => setShown(items.length)} size={22} style={{ width: '100%', minHeight: 60, opacity: canLeave ? 1 : 0.6 }}>
            {t('letter.continue')}
          </ChunkyButton>
        )}
      </div>
    </div>
  );
}
