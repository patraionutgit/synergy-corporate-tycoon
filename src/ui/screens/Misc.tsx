import { useRef, useState } from 'react';
import { EndorseIcon } from '../../assets/icons';
import { BALANCE } from '../../content/balance';
import { t } from '../../content/strings/i18n';
import { formatNumber } from '../../engine/format';
import { canJobHop } from '../../engine/rank';
import { exportBackup, parseBackup } from '../../services/backup';
import type { GameState } from '../../engine/types';
import { useGame, useGameStore } from '../../store/gameStore';
import { askNotificationPermission } from '../../services/notifications';
import { ChunkyButton, Modal, OutlinedText } from '../components/basics';
import { canChangeAdConsent, changeAdConsent } from '../../services/ads';
import { rankName } from '../helpers';

/** Bundled copy of the privacy policy (also host it publicly for the Play listing). */
export const PRIVACY_URL = './privacy.html';
export const APP_VERSION = '0.1.0';

export function ScreenHeader({ title, bg = 'var(--topbar)' }: { title: string; bg?: string }) {
  const setScreen = useGameStore((s) => s.setScreen);
  return (
    <header
      style={{
        background: bg,
        borderBottom: '4px solid var(--outline)',
        padding: 'calc(16px + var(--safe-top)) 10px 12px 14px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <OutlinedText size={26}>{title}</OutlinedText>
      <ChunkyButton tone="red" onClick={() => setScreen('office')} ariaLabel={t('common.close')} style={{ width: 44, padding: 0 }}>
        ✕
      </ChunkyButton>
    </header>
  );
}

// ── Live event stub ───────────────────────────────────────────────────

export function EventScreen() {
  return (
    <div className="screen" style={{ background: 'linear-gradient(#9FD0F5, #E58FA6)' }}>
      <ScreenHeader title={t('event.title')} bg="#C96F88" />
      <div className="scroll" style={{ padding: '18px 14px calc(var(--tabbar-h) + var(--safe-bottom) + 16px)', display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center', textAlign: 'center' }}>
        <svg width="220" height="140" viewBox="0 0 220 140" aria-hidden="true">
          <path d="M4 136 L70 40 L104 84 L140 20 L216 136Z" fill="#7895C2" stroke="#1B1D22" strokeWidth="5" strokeLinejoin="round" />
          <path d="M124 48 L140 20 L156 48 L146 42 L136 50Z" fill="#FFFFFF" stroke="#1B1D22" strokeWidth="4" strokeLinejoin="round" />
          <path d="M60 54 L70 40 L80 54 L74 50Z" fill="#FFFFFF" stroke="#1B1D22" strokeWidth="3" strokeLinejoin="round" />
          <path d="M140 20 V2 L160 8 L140 14" fill="#E0402E" stroke="#1B1D22" strokeWidth="3" strokeLinejoin="round" />
        </svg>
        <OutlinedText size={28}>{t('event.name')}</OutlinedText>
        <div className="card-white" style={{ font: '700 15px/1.4 var(--font-body)' }}>
          {t('event.body')}
        </div>
        <div className="event-banner">
          <OutlinedText size={38}>{t('event.banner')}</OutlinedText>
          <span>{t('event.bannerNote')}</span>
        </div>
        <div style={{ font: '800 13px var(--font-body)', color: 'var(--outline)' }}>{t('event.note')}</div>
      </div>
    </div>
  );
}

// ── Settings ──────────────────────────────────────────────────────────

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="card-white" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '6px 10px' }}>
      <span style={{ font: '900 15px var(--font-body)' }}>{label}</span>
      <ChunkyButton tone={on ? 'green' : 'grey'} onClick={() => onChange(!on)} size={15} style={{ minWidth: 72 }} ariaLabel={`${label}: ${on ? t('settings.on') : t('settings.off')}`}>
        {on ? t('settings.on') : t('settings.off')}
      </ChunkyButton>
    </div>
  );
}

export function SettingsScreen() {
  const sound = useGame((s) => s.settings.sound);
  const haptics = useGame((s) => s.settings.haptics);
  const notifications = useGame((s) => s.settings.notifications);
  const notation = useGame((s) => s.settings.notation);
  const reduced = useGame((s) => s.settings.reducedMotion);
  const morale = useGame((s) => Math.round(s.morale));
  const rank = useGame((s) => s.rank);
  const endorsements = useGame((s) => s.endorsements);
  const life = useGame((s) => `${s.life.promotions}|${s.life.jobHops}|${s.life.taps}|${formatNumber(s.life.visEarned, s.settings.notation)}`);
  const canHop = useGame((s) => canJobHop(s));
  const update = useGameStore((s) => s.updateSettings);
  const resetSave = useGameStore((s) => s.resetSave);
  const openModal = useGameStore((s) => s.openModal);
  const [confirm, setConfirm] = useState(false);
  const [credits, setCredits] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [restoreCandidate, setRestoreCandidate] = useState<GameState | null>(null);
  const toast = useGameStore((s) => s.toast);
  const restoreBackup = useGameStore((s) => s.restoreBackup);
  const fileInput = useRef<HTMLInputElement>(null);

  const doExport = async () => {
    try {
      const res = await exportBackup(useGameStore.getState().game);
      if (res !== 'cancelled') toast(t('settings.backupSaved'));
    } catch {
      toast(t('settings.backupFailed'));
    }
  };
  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      setRestoreCandidate(parseBackup(await file.text()));
    } catch {
      toast(t('settings.backupInvalid'));
    }
    if (fileInput.current) fileInput.current.value = '';
  };
  const [promotions, hops, presents, vis] = life.split('|');

  return (
    <div className="screen carpet">
      <ScreenHeader title={t('settings.title')} />
      <div className="scroll" style={{ padding: '14px 12px calc(var(--tabbar-h) + var(--safe-bottom) + 16px)', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="panel" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <OutlinedText size={20}>{rankName(rank)}</OutlinedText>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="ol ol-sm" style={{ fontSize: 14 }}>
              {t('morale.label')}
            </span>
            <div style={{ flex: 1, height: 16, border: '3px solid var(--outline)', borderRadius: 999, background: 'var(--panel-border)', overflow: 'hidden' }} role="meter" aria-valuenow={morale} aria-valuemin={0} aria-valuemax={100} aria-label={t('morale.label')}>
              <div style={{ height: '100%', width: `${morale}%`, background: morale < BALANCE.moraleLowThreshold ? 'var(--red)' : 'var(--green)' }} />
            </div>
            <span className="ol ol-sm" style={{ fontSize: 14 }}>
              {morale}%
            </span>
          </div>
          {morale < BALANCE.moraleLowThreshold && <div style={{ font: '800 13px var(--font-body)', color: '#FFB4A8' }}>{t('morale.low')}</div>}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, font: '800 14px var(--font-body)' }}>
            <EndorseIcon /> {endorsements} {t('currency.endorsements')} (+{endorsements * BALANCE.endorsementPct}%)
          </div>
          <ChunkyButton tone={canHop ? 'red' : 'grey'} onClick={() => openModal({ type: 'jobhop' })} size={15}>
            {t('review.jobHop')}
          </ChunkyButton>
        </div>
        <Toggle label={t('settings.sound')} on={sound} onChange={(v) => update({ sound: v })} />
        <Toggle label={t('settings.haptics')} on={haptics} onChange={(v) => update({ haptics: v })} />
        <Toggle
          label={t('settings.notifications')}
          on={notifications}
          onChange={(v) => {
            update({ notifications: v });
            if (v) void askNotificationPermission();
          }}
        />
        <Toggle label={t('settings.reducedMotion')} on={reduced} onChange={(v) => update({ reducedMotion: v })} />
        <div className="card-white" style={{ padding: '8px 10px' }}>
          <div style={{ font: '900 15px var(--font-body)', marginBottom: 6 }}>{t('settings.notation')}</div>
          <div style={{ display: 'flex', gap: 6 }}>
            <ChunkyButton tone={notation === 'letters' ? 'blue' : 'grey'} size={13} onClick={() => update({ notation: 'letters' })} style={{ flex: 1 }}>
              {t('settings.letters')}
            </ChunkyButton>
            <ChunkyButton tone={notation === 'scientific' ? 'blue' : 'grey'} size={13} onClick={() => update({ notation: 'scientific' })} style={{ flex: 1 }}>
              {t('settings.scientific')}
            </ChunkyButton>
          </div>
        </div>
        <div className="card-white" style={{ font: '800 14px/1.6 var(--font-body)' }}>
          <div style={{ fontWeight: 900 }}>{t('settings.stats')}</div>
          <div>
            {t('settings.statPromotions')}: {promotions}
          </div>
          <div>
            {t('settings.statJobHops')}: {hops}
          </div>
          <div>
            {t('settings.statPresents')}: {presents}
          </div>
          <div>
            {t('settings.statVis')}: {vis}
          </div>
        </div>
        <div className="card-white" style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ font: '900 15px var(--font-body)' }}>{t('settings.backup')}</div>
          <div style={{ font: '700 13px/1.35 var(--font-body)', color: '#555B66' }}>{t('settings.backupBody')}</div>
          <div style={{ display: 'flex', gap: 6 }}>
            <ChunkyButton tone="green" size={14} onClick={() => void doExport()} style={{ flex: 1 }}>
              {t('settings.backupExport')}
            </ChunkyButton>
            <ChunkyButton tone="blue" size={14} onClick={() => fileInput.current?.click()} style={{ flex: 1 }}>
              {t('settings.backupImport')}
            </ChunkyButton>
          </div>
          <input ref={fileInput} type="file" accept=".json,application/json,text/plain" style={{ display: 'none' }} onChange={(e) => void onFile(e.target.files?.[0])} />
        </div>
        <ChunkyButton tone="blue" onClick={() => setCredits(true)}>
          {t('settings.credits')}
        </ChunkyButton>
        <ChunkyButton tone="blue" onClick={() => setPrivacy(true)}>
          {t('settings.privacy')}
        </ChunkyButton>
        {canChangeAdConsent() && (
          <ChunkyButton tone="blue" onClick={() => void changeAdConsent()}>
            {t('settings.adChoices')}
          </ChunkyButton>
        )}
        <ChunkyButton tone="red" onClick={() => setConfirm(true)}>
          {t('settings.reset')}
        </ChunkyButton>
        <div style={{ textAlign: 'center', font: '800 12px var(--font-body)', color: 'var(--text-soft)' }}>{t('settings.version', { v: APP_VERSION })}</div>
      </div>
      {confirm && (
        <Modal title={t('settings.reset')} onClose={() => setConfirm(false)} headBg="var(--red)">
          <div style={{ font: '800 15px var(--font-body)' }}>{t('settings.resetConfirm')}</div>
          <ChunkyButton
            tone="red"
            onClick={() => {
              setConfirm(false);
              void resetSave();
            }}
          >
            {t('settings.resetYes')}
          </ChunkyButton>
          <ChunkyButton tone="dark" onClick={() => setConfirm(false)}>
            {t('common.cancel')}
          </ChunkyButton>
        </Modal>
      )}
      {restoreCandidate && (
        <Modal title={t('settings.backupImport')} onClose={() => setRestoreCandidate(null)} headBg="var(--blue)">
          <div style={{ font: '800 15px/1.4 var(--font-body)' }}>
            {t('settings.backupConfirm', { rank: rankName(restoreCandidate.rank), vis: formatNumber(restoreCandidate.vis, notation) })}
          </div>
          <ChunkyButton
            tone="green"
            onClick={() => {
              restoreBackup(restoreCandidate);
              setRestoreCandidate(null);
            }}
          >
            {t('settings.backupRestore')}
          </ChunkyButton>
          <ChunkyButton tone="dark" onClick={() => setRestoreCandidate(null)}>
            {t('common.cancel')}
          </ChunkyButton>
        </Modal>
      )}
      {privacy && (
        <Modal title={t('settings.privacy')} onClose={() => setPrivacy(false)} bodyStyle={{ padding: 0 }}>
          <iframe title={t('settings.privacy')} src={PRIVACY_URL} style={{ width: '100%', height: '60vh', border: 0, background: '#fff' }} />
        </Modal>
      )}
      {credits && (
        <Modal title={t('settings.credits')} onClose={() => setCredits(false)}>
          <div style={{ font: '700 15px/1.45 var(--font-body)' }}>{t('settings.creditsBody')}</div>
        </Modal>
      )}
    </div>
  );
}
