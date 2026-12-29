import { useState } from 'react';
import { GEN_ICONS, Icon } from '../../assets/icons';
import { BALANCE } from '../../content/balance';
import { t } from '../../content/strings/i18n';
import { useGame, useGameStore } from '../../store/gameStore';

function Lane({ left }: { left: number }) {
  const open = useGameStore((s) => s.openMail);
  // Coming back to the office mid-flight: carry on from where the email is.
  const [delay] = useState(() => left - BALANCE.mailFlySec * 1000);
  return (
    <div className="mail-lane">
      <span className="ol ol-sm mail-hint" aria-hidden="true">
        {t('mail.hint')}
      </span>
      <button type="button" className="mail-fly" onClick={open} aria-label={t('mail.aria')} style={{ animationDuration: `${BALANCE.mailFlySec}s`, animationDelay: `${delay}ms` }}>
        <span className="mail-bob">
          <Icon spec={GEN_ICONS.envelope} size={58} />
          <span className="badge ol ol-sm" style={{ top: -2, right: -4, background: 'var(--red)', color: '#fff' }}>
            1
          </span>
        </span>
      </button>
    </div>
  );
}

/** A bonus email crossing the screen, in place of the KPIs, for 10 s. */
export function FlyingMail() {
  const until = useGame((s) => (s.time < s.mailUntil ? s.mailUntil : 0));
  if (!until) return null;
  return <Lane key={until} left={until - useGameStore.getState().game.time} />;
}
