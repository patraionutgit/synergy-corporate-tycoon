import { GEN_ICONS, Icon, StockIcon } from '../../assets/icons';
import { t } from '../../content/strings/i18n';
import { mailPassiveSec, mailStackPct, mailStockOptions, type MailBonus } from '../../engine/mail';
import { useGame, useGameStore } from '../../store/gameStore';
import { ChunkyButton, Modal } from '../components/basics';

const time = (sec: number) => (sec < 60 ? t('mail.sec', { n: sec }) : t('mail.min', { n: sec / 60 }));

/** The bonus of a caught email: take it as it is, or watch an ad for the bigger one. */
export function MailModal({ bonus }: { bonus: MailBonus }) {
  const claim = useGameStore((s) => s.claimMail);
  const busy = useGameStore((s) => s.adBusy);
  const plainSo = useGame((s) => mailStockOptions(s, false));
  const adSo = useGame((s) => mailStockOptions(s, true));
  const reward = (ad: boolean) =>
    bonus === 'stock'
      ? t('mail.stock.reward', { n: ad ? adSo : plainSo })
      : bonus === 'stack'
        ? t('mail.stack.reward', { n: mailStackPct(ad) })
        : t('mail.passive.reward', { time: time(mailPassiveSec(ad)) });
  return (
    <Modal title={t('mail.title')} onClose={busy ? undefined : () => void claim(false)} headBg={bonus === 'stock' ? 'var(--gold)' : 'var(--blue)'}>
      <div className="card-white" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {bonus === 'stock' ? <StockIcon size={56} /> : <Icon spec={GEN_ICONS.envelope} size={60} />}
        <div>
          <div style={{ font: '900 15px/1.25 var(--font-body)' }}>{t(`mail.${bonus}.subject`)}</div>
          <div style={{ font: '700 14px/1.35 var(--font-body)', marginTop: 4 }}>{t(`mail.${bonus}.body`)}</div>
        </div>
      </div>
      <ChunkyButton tone={busy ? 'grey' : 'green'} disabled={busy} onClick={() => void claim(true)} style={{ width: '100%', flexDirection: 'column', gap: 0 }}>
        <span>{reward(true)}</span>
        <span style={{ fontSize: 13 }}>{busy ? t('ads.loading') : t('ads.watch')}</span>
      </ChunkyButton>
      <ChunkyButton tone={busy ? 'grey' : 'blue'} size={15} disabled={busy} onClick={() => void claim(false)} style={{ width: '100%', flexDirection: 'column', gap: 0 }}>
        <span>{reward(false)}</span>
        <span style={{ fontSize: 12 }}>{t('mail.noAd')}</span>
      </ChunkyButton>
    </Modal>
  );
}
