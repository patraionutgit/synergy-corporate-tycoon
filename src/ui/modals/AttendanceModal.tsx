import { useState } from 'react';
import { InsightIcon, StockIcon } from '../../assets/icons';
import { ATTENDANCE_WEEK, type AttendanceReward } from '../../content/attendance';
import { folderInsightScale } from '../../content/folders';
import { t } from '../../content/strings/i18n';
import { attendanceStatus, type AttendanceClaim } from '../../engine/attendance';
import { formatNumber } from '../../engine/format';
import { useGame, useGameStore } from '../../store/gameStore';
import { ChunkyButton, Modal } from '../components/basics';
import { Folder } from '../components/Folder';
import { useNow } from '../hooks';
import { RewardScreen } from './RewardScreen';

function RewardIcon({ r }: { r: AttendanceReward }) {
  if (r.type === 'folder') return <Folder kind={r.kind} width={44} />;
  if (r.type === 'stockOptions') return <StockIcon size={30} />;
  return <InsightIcon size={30} />;
}

function rewardText(r: AttendanceReward, years: number): string {
  if (r.type === 'folder') return t(r.kind === 'gold' ? 'attendance.goldFolder' : 'attendance.folder');
  if (r.type === 'stockOptions') return `+${r.amount}`;
  return `+${formatNumber(Math.round(r.amount * folderInsightScale(years)), 'letters')}`;
}

/** Perfect attendance: the week of daily rewards, today's highlighted. */
export function AttendanceModal() {
  const now = useNow(1000);
  const status = useGame((s) => JSON.stringify(attendanceStatus(s, now)));
  const years = useGame((s) => s.years);
  const claim = useGameStore((s) => s.claimAttendance);
  const close = useGameStore((s) => s.closeModal);
  const st = JSON.parse(status) as ReturnType<typeof attendanceStatus>;
  return (
    <Modal
      title={t('attendance.title')}
      onClose={close}
      headBg="var(--green)"
      kicker={<div style={{ font: '900 12px var(--font-body)', letterSpacing: '0.08em' }}>{t('attendance.streak', { n: st.canClaim ? st.streak - 1 : st.streak })}</div>}
    >
      <div style={{ font: '800 14px/1.35 var(--font-body)' }}>{t('attendance.body')}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6 }}>
        {ATTENDANCE_WEEK.map((r, i) => {
          const day = i + 1;
          const done = st.canClaim ? day < st.day : day <= st.day;
          const today = st.canClaim && day === st.day;
          return (
            <div
              key={day}
              className={today ? 'card-white glow' : 'card-white'}
              style={{
                gridColumn: day === 7 ? 'span 2' : undefined,
                padding: 6,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 2,
                position: 'relative',
                background: today ? '#E9FBD9' : done ? '#D7DCE4' : '#fff',
                outline: today ? '4px solid var(--green)' : undefined,
              }}
            >
              <span style={{ font: '900 11px var(--font-body)', color: 'var(--outline)' }}>{t('attendance.day', { n: day })}</span>
              <span style={{ height: 34, display: 'flex', alignItems: 'center', opacity: done ? 0.45 : 1 }}>
                <RewardIcon r={r} />
              </span>
              <span style={{ font: '900 12px var(--font-body)', color: 'var(--outline)', textAlign: 'center', opacity: done ? 0.45 : 1 }}>{rewardText(r, years)}</span>
              {done && (
                <span className="ol" aria-label={t('attendance.claimed')} style={{ position: 'absolute', top: 14, fontSize: 28, color: 'var(--green)' }}>
                  ✓
                </span>
              )}
            </div>
          );
        })}
      </div>
      <ChunkyButton tone={st.canClaim ? 'green' : 'grey'} disabled={!st.canClaim} className={st.canClaim ? 'glow' : ''} onClick={claim} size={20} style={{ minHeight: 54 }}>
        {st.canClaim ? t('attendance.claim', { n: st.day }) : t('attendance.comeBack')}
      </ChunkyButton>
      <div style={{ font: '800 12px/1.35 var(--font-body)', color: 'var(--text-soft)', textAlign: 'center' }}>{t('attendance.miss')}</div>
    </Modal>
  );
}

/** Today's attendance reward, revealed like a folder. */
export function AttendanceRewardModal({ claim }: { claim: AttendanceClaim }) {
  const close = useGameStore((s) => s.closeModal);
  const [opened, setOpened] = useState(false);
  return (
    <RewardScreen
      kicker={t('attendance.rewardKicker', { n: claim.day })}
      folder={claim.folder}
      draws={claim.cvs}
      insights={claim.insights}
      stockOptions={claim.stockOptions}
      opened={opened}
      onOpen={() => setOpened(true)}
      onClose={close}
    />
  );
}
