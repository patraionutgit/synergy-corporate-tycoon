import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { InsightIcon, StockIcon } from '../../assets/icons';
import { t } from '../../content/strings/i18n';
import { cvCardsNeeded, cvState, type CvDraw } from '../../engine/cvs';
import { useGame } from '../../store/gameStore';
import { ChunkyButton } from '../components/basics';
import { CvCard } from '../components/CvCard';

/** Big manila envelope with a wax seal (original art). `open` lifts the flap. */
function BigEnvelope({ open, tint = '#E9C77B' }: { open: boolean; tint?: string }) {
  return (
    <svg viewBox="0 0 260 190" width="100%" aria-hidden="true" style={{ overflow: 'visible', maxWidth: 300 }}>
      <rect x="10" y="40" width="240" height="140" rx="12" fill={tint} stroke="#1B1D22" strokeWidth="6" />
      <path d="M10 178 L130 104 L250 178" fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth="6" strokeLinejoin="round" />
      <rect x="22" y="150" width="70" height="10" rx="5" fill="rgba(0,0,0,0.12)" />
      <path
        d={open ? 'M10 44 L130 -40 L250 44' : 'M10 44 L130 128 L250 44'}
        fill="#F2D27A"
        stroke="#1B1D22"
        strokeWidth="6"
        strokeLinejoin="round"
        style={{ transition: 'd 0.3s ease' }}
      />
      {!open && (
        <g>
          <circle cx="130" cy="120" r="22" fill="#E0402E" stroke="#1B1D22" strokeWidth="5" />
          <circle cx="130" cy="120" r="13" fill="none" stroke="#A82A1C" strokeWidth="3" />
          <path d="M122 120 l6 6 l11 -12" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {open && (
        <g>
          <rect x="40" y="0" width="180" height="70" rx="6" fill="#FFFFFF" stroke="#1B1D22" strokeWidth="5" />
          <path d="M60 22 h90 M60 40 h130" stroke="#9AA3B2" strokeWidth="6" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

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
    <div className="reward-tile" style={{ background: '#5A606B' }}>
      <div style={{ background: bg, border: '4px solid ' + inner, borderRadius: 6, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        {icon}
        <span className="ol" style={{ fontSize: 24 }}>
          {value}
        </span>
      </div>
    </div>
  );
}

function CvTile({ id, count, cards }: { id: string; count: number; cards: number }) {
  const level = useGame((s) => cvState(s, id).level);
  return (
    <div style={{ position: 'relative', paddingTop: 10 }}>
      <CvCard id={id} level={level} cards={cards} need={cvCardsNeeded(level)} height={86} />
      <span className="ol" style={{ position: 'absolute', left: 0, right: 0, top: '38%', textAlign: 'center', fontSize: 26, pointerEvents: 'none' }}>
        <span style={{ background: 'rgba(27,29,34,0.55)', borderRadius: 8, padding: '0 6px' }}>x{count}</span>
      </span>
    </div>
  );
}

type Item = { kind: 'insights'; n: number } | { kind: 'stock'; n: number } | { kind: 'cv'; id: string; count: number; cards: number };

/**
 * Full-screen reward reveal for OKR letters and CV packs: a sealed envelope
 * wiggles until you open it, then the rewards pop out one by one into a
 * "Reward summary" grid, with each CV's progress towards its next level.
 */
export function RewardScreen({
  kicker,
  subtitle,
  tint,
  draws,
  insights = 0,
  stockOptions = 0,
  opened,
  onOpen,
  onClose,
}: {
  kicker: string;
  subtitle?: string;
  tint?: string;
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
    const byId = new Map<string, { count: number; cards: number }>();
    for (const d of draws ?? []) {
      const cur = byId.get(d.id);
      byId.set(d.id, { count: (cur?.count ?? 0) + 1, cards: Math.max(cur?.cards ?? 0, d.cards) });
    }
    for (const [id, v] of byId) list.push({ kind: 'cv', id, ...v });
    return list;
  }, [draws, insights, stockOptions]);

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

  const open = () => {
    if (phase !== 'sealed') return;
    setPhase('opening');
    onOpen();
  };
  const done = phase === 'summary' && shown >= items.length;

  return (
    <div className="reward-screen" role="dialog" aria-modal="true" aria-label={kicker} onClick={phase === 'summary' && !done ? () => setShown(items.length) : undefined}>
      <Sparks />
      {phase !== 'summary' ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: '0 24px' }}>
          <span className="ol" style={{ fontSize: 26, textAlign: 'center' }}>
            {kicker}
          </span>
          {subtitle && <span style={{ font: '800 15px/1.35 var(--font-body)', textAlign: 'center', color: 'var(--text-soft)', maxWidth: 320 }}>{subtitle}</span>}
          <button
            type="button"
            onClick={open}
            aria-label={t('letter.open')}
            className={phase === 'sealed' ? 'env-wiggle' : 'env-burst'}
            style={{ background: 'none', border: 0, padding: '30px 0 0', width: '100%', display: 'flex', justifyContent: 'center' }}
          >
            <BigEnvelope open={phase === 'opening'} tint={tint} />
          </button>
        </div>
      ) : (
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 'calc(28px + var(--safe-top)) 16px 16px' }}>
          <div className="ol" style={{ fontSize: 30, textAlign: 'center', marginBottom: 18 }}>
            {t('letter.summary')}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', columnGap: 12, rowGap: 16 }}>
            {items.map((it, i) => (
              <div key={i} className={i < shown ? 'reward-pop' : ''} style={{ position: 'relative', visibility: i < shown ? 'visible' : 'hidden' }}>
                {i < shown && i === shown - 1 && <span className="puff" aria-hidden="true" />}
                {it.kind === 'insights' && <ResourceTile icon={<InsightIcon size={48} />} value={`+${it.n}`} bg="#2F8BD6" inner="#4AA8F0" />}
                {it.kind === 'stock' && <ResourceTile icon={<StockIcon size={54} />} value={`+${it.n}`} bg="#C99A22" inner="#F6C343" />}
                {it.kind === 'cv' && <CvTile id={it.id} count={it.count} cards={it.cards} />}
              </div>
            ))}
          </div>
        </div>
      )}
      <div style={{ padding: '12px 24px calc(20px + var(--safe-bottom))', position: 'relative' }}>
        {phase === 'sealed' && (
          <ChunkyButton onClick={open} className="glow" size={22} style={{ width: '100%', minHeight: 60 }}>
            {t('letter.openNow')}
          </ChunkyButton>
        )}
        {phase === 'summary' && (
          <ChunkyButton onClick={done ? onClose : () => setShown(items.length)} size={22} style={{ width: '100%', minHeight: 60, opacity: done ? 1 : 0.6 }}>
            {t('letter.continue')}
          </ChunkyButton>
        )}
      </div>
    </div>
  );
}
