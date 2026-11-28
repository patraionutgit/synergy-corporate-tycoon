import { useEffect, useState } from 'react';
import { InsightIcon, StockIcon } from '../../assets/icons';
import { OKRS } from '../../content/okrs';
import { t } from '../../content/strings/i18n';
import type { OkrLetter } from '../../engine/okrs';
import { useGame, useGameStore } from '../../store/gameStore';
import { ChunkyButton, Modal, OutlinedText } from '../components/basics';
import { CoworkerCard } from '../components/CoworkerCard';
import { cardName, okrTitle } from '../helpers';

/** Original envelope art: manila envelope with a wax seal; the flap opens. */
function Envelope({ open }: { open: boolean }) {
  return (
    <svg width="220" height="160" viewBox="0 0 220 160" aria-hidden="true" style={{ overflow: 'visible' }}>
      <rect x="10" y="40" width="200" height="112" rx="10" fill="#E9C77B" stroke="#1B1D22" strokeWidth="5" />
      <path d="M10 150 L110 90 L210 150" fill="none" stroke="#CFA757" strokeWidth="5" strokeLinejoin="round" />
      {open && (
        <g>
          <rect x="34" y="6" width="152" height="90" rx="6" fill="#FFFFFF" stroke="#1B1D22" strokeWidth="4" />
          <path d="M52 30 h80 M52 46 h110 M52 62 h96" stroke="#9AA3B2" strokeWidth="5" strokeLinecap="round" />
        </g>
      )}
      <path
        d={open ? 'M10 44 L110 -14 L210 44' : 'M10 44 L110 112 L210 44'}
        fill="#F2D27A"
        stroke="#1B1D22"
        strokeWidth="5"
        strokeLinejoin="round"
        style={{ transition: 'd 0.35s ease' }}
      />
      {!open && (
        <g>
          <circle cx="110" cy="104" r="17" fill="#E0402E" stroke="#1B1D22" strokeWidth="4" />
          <path d="M101 104 l6 6 l12 -12" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}

function Cards({ letter }: { letter: OkrLetter }) {
  const [shown, setShown] = useState(0);
  const levels = useGame((s) => letter.cards.map((c) => s.cards[c.id]?.level ?? 1).join(','));
  const lv = levels.split(',').map(Number);
  useEffect(() => {
    if (shown >= letter.cards.length) return;
    const id = setTimeout(() => setShown((n) => n + 1), 260);
    return () => clearTimeout(id);
  }, [shown, letter.cards.length]);
  const cols = Math.min(3, letter.cards.length);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: 10, maxWidth: cols === 1 ? 130 : undefined, margin: '0 auto', width: '100%' }}>
      {letter.cards.map((c, i) => (
        <div
          key={i}
          style={{
            paddingTop: 8,
            transition: 'transform 0.35s cubic-bezier(0.2, 1.4, 0.4, 1), opacity 0.25s',
            transform: i < shown ? 'translateY(0) rotate(0)' : 'translateY(60px) rotate(-8deg)',
            opacity: i < shown ? 1 : 0,
          }}
          aria-label={cardName(c.id)}
        >
          <CoworkerCard id={c.id} level={lv[i]} have={0} need={1} owned showProgress={false} />
          <div className="ol ol-sm" style={{ textAlign: 'center', fontSize: 14, marginTop: 4, color: c.isNew ? 'var(--gold)' : 'var(--insight)' }}>
            {c.isNew ? t('coworkers.newCard') : t('coworkers.dupe')}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Completed-OKR letter: a closed envelope you open to pull out coworker CVs. */
export function LetterModal({ okrId, letter }: { okrId: string; letter?: OkrLetter }) {
  const openLetter = useGameStore((s) => s.openLetter);
  const closeModal = useGameStore((s) => s.closeModal);
  const notation = useGame((s) => s.settings.notation);
  const okr = OKRS.flat().find((o) => o.id === okrId);
  const opened = !!letter;

  return (
    <Modal
      title={opened ? t('letter.openedTitle') : t('letter.title')}
      headBg="var(--manila)"
      headColor="var(--outline)"
      onClose={closeModal}
      kicker={<div style={{ font: '900 12px var(--font-body)', letterSpacing: '0.08em', color: 'var(--outline)' }}>{t('letter.kicker')}</div>}
    >
      <div style={{ font: '800 15px/1.35 var(--font-body)', textAlign: 'center' }}>
        {t('letter.done')} <b>{okr ? okrTitle(okr, notation) : ''}</b>
      </div>
      {!opened ? (
        <>
          <button
            type="button"
            onClick={() => openLetter(okrId)}
            className="bounce"
            style={{ background: 'none', border: 0, padding: '16px 0 4px', display: 'flex', justifyContent: 'center' }}
            aria-label={t('letter.open')}
          >
            <Envelope open={false} />
          </button>
          <ChunkyButton tone="gold" className="glow" onClick={() => openLetter(okrId)} style={{ minHeight: 54 }} size={20}>
            {t('letter.open')}
          </ChunkyButton>
        </>
      ) : (
        <>
          <Cards letter={letter} />
          <div style={{ display: 'flex', justifyContent: 'center', gap: 16, flexWrap: 'wrap' }}>
            <OutlinedText size={18} color="var(--insight)" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <InsightIcon size={18} /> +{letter.insights}
            </OutlinedText>
            {letter.stockOptions > 0 && (
              <OutlinedText size={18} color="var(--stock)" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <StockIcon /> +{letter.stockOptions}
              </OutlinedText>
            )}
          </div>
          <ChunkyButton onClick={closeModal}>{t('coworkers.collect')}</ChunkyButton>
        </>
      )}
    </Modal>
  );
}
