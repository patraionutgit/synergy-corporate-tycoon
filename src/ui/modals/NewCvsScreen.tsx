import { useEffect, useState } from 'react';
import { t } from '../../content/strings/i18n';
import { useGameStore } from '../../store/gameStore';
import { ChunkyButton } from '../components/basics';
import { CvCard } from '../components/CvCard';

/**
 * New year: the CVs that can now be found pop out one by one, side by side,
 * in the same style as opening a folder.
 */
export function NewCvsScreen({ ids, year }: { ids: string[]; year: number }) {
  const close = useGameStore((s) => s.closeModal);
  const [shown, setShown] = useState(0);
  const [canLeave, setCanLeave] = useState(false);
  const done = shown >= ids.length;

  useEffect(() => {
    if (done) return;
    const id = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 450 : 380);
    return () => clearTimeout(id);
  }, [shown, done]);
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => setCanLeave(true), 1000);
    return () => clearTimeout(id);
  }, [done]);

  return (
    <div className="reward-screen" role="dialog" aria-modal="true" aria-label={t('newCvs.title', { n: year })} onClick={done ? undefined : () => setShown(ids.length)}>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 'calc(28px + var(--safe-top)) 16px 16px', display: 'flex', flexDirection: 'column' }}>
        <div style={{ marginTop: 'auto', textAlign: 'center', font: '900 14px var(--font-body)', letterSpacing: '0.1em', color: 'var(--gold)' }}>{t('newCvs.kicker', { n: year })}</div>
        <div className="ol" style={{ fontSize: 30, textAlign: 'center', marginBottom: 4 }}>
          {t('newCvs.title', { n: year })}
        </div>
        <div style={{ font: '800 13px var(--font-body)', color: 'var(--text-soft)', textAlign: 'center', marginBottom: 18 }}>{t('newCvs.body')}</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 12, rowGap: 18, marginBottom: 'auto' }}>
          {ids.map((id, i) => (
            <div key={id} className={i < shown ? 'reward-pop' : ''} style={{ position: 'relative', width: 'calc((100% - 24px) / 3)', visibility: i < shown ? 'visible' : 'hidden' }}>
              {i === shown - 1 && <span className="puff" aria-hidden="true" />}
              {/* Not found yet: greyed out with "NOT FOUND" across the picture. */}
              <div style={{ filter: 'grayscale(1) brightness(0.75)', opacity: 0.85 }}>
                <CvCard id={id} level={1} cards={0} need={null} showProgress={false} height={110} />
              </div>
              <span className="ol" style={{ position: 'absolute', left: 0, right: 0, top: '38%', textAlign: 'center', pointerEvents: 'none', zIndex: 3 }}>
                <span style={{ display: 'inline-block', fontSize: 15, background: 'rgba(27,29,34,0.8)', border: '2px solid #fff', borderRadius: 6, padding: '1px 6px', transform: 'rotate(-8deg)' }}>
                  {t('newCvs.notFound')}
                </span>
              </span>
              <span className="ol ol-sm new-tag" style={{ position: 'absolute', left: -6, top: -10, zIndex: 4 }}>
                {t('letter.new')}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ padding: '12px 24px calc(20px + var(--safe-bottom))', position: 'relative' }} onClick={(e) => e.stopPropagation()}>
        <ChunkyButton onClick={done ? (canLeave ? close : undefined) : () => setShown(ids.length)} size={22} style={{ width: '100%', minHeight: 60, opacity: canLeave ? 1 : 0.6 }}>
          {t('letter.continue')}
        </ChunkyButton>
      </div>
    </div>
  );
}
