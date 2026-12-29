import { useEffect } from 'react';
import { useGame, useGameStore } from '../store/gameStore';
import { onBackButton } from '../services/platform';
import { Toasts } from './components/basics';
import { TabBar } from './components/TabBar';
import { Office } from './screens/Office';
import { OkrsScreen } from './screens/Okrs';
import { EventScreen, SettingsScreen } from './screens/Misc';
import { ShopScreen } from './screens/Shop';
import { ShopFolderModal } from './modals/CvModals';
import { KpiModal } from './modals/KpiModal';
import { RoleInfoModal } from './modals/RoleInfoModal';
import { NewCvsScreen } from './modals/NewCvsScreen';
import { AttendanceModal, AttendanceRewardModal } from './modals/AttendanceModal';
import { CoworkersScreen } from './screens/Coworkers';
import { CvModal, HeadhuntModal, PackModal, RecruitModal } from './modals/CvModals';
import { VisionScreen } from './screens/Vision';
import { JobHopModal, ReviewModal } from './modals/ReviewModal';
import { LetterModal } from './modals/LetterModal';
import { MailModal } from './modals/MailModal';
import { BoostModal, ConfirmBuyModal, TapBoostModal, WelcomeModal } from './modals/OfficeModals';

function Modals() {
  const modal = useGameStore((s) => s.modal);
  if (!modal) return null;
  switch (modal.type) {
    case 'boost':
      return <BoostModal />;
    case 'tapBoost':
      return <TapBoostModal />;
    case 'mail':
      return <MailModal bonus={modal.bonus} />;
    case 'confirmBuy':
      return <ConfirmBuyModal dept={modal.dept} tier={modal.tier} />;
    case 'review':
      return <ReviewModal />;
    case 'jobhop':
      return <JobHopModal />;
    case 'cv':
      return <CvModal id={modal.id} />;
    case 'recruit':
      return <RecruitModal />;
    case 'pack':
      return <PackModal draws={modal.draws} />;
    case 'kpi':
      return <KpiModal okrId={modal.okrId} />;
    case 'newCvs':
      return <NewCvsScreen ids={modal.ids} year={modal.year} />;
    case 'roleInfo':
      return <RoleInfoModal dept={modal.dept} tier={modal.tier} />;
    case 'attendance':
      return <AttendanceModal />;
    case 'attendanceReward':
      return <AttendanceRewardModal claim={modal.claim} />;
    case 'shopFolder':
      return <ShopFolderModal folder={modal.folder} />;
    case 'headhunt':
      return <HeadhuntModal />;
    case 'letter':
      return <LetterModal okrId={modal.okrId} letter={modal.letter} />;
    case 'welcome':
      return <WelcomeModal report={modal.report} />;
    default:
      return null;
  }
}

function Screen() {
  const screen = useGameStore((s) => s.screen);
  switch (screen) {
    case 'office':
      return <Office />;
    case 'vision':
      return <VisionScreen />;
    case 'okrs':
      return <OkrsScreen />;
    case 'coworkers':
      return <CoworkersScreen />;
    case 'shop':
      return <ShopScreen />;
    case 'event':
      return <EventScreen />;
    case 'settings':
      return <SettingsScreen />;
  }
}

function useBackButton() {
  useEffect(
    () =>
      onBackButton(() => {
        const st = useGameStore.getState();
        // Folders and packs being revealed must be collected with their own button.
        if (st.modal && (st.modal.type === 'pack' || st.modal.type === 'letter' || st.modal.type === 'shopFolder' || st.modal.type === 'attendanceReward')) return true;
        if (st.adBusy) return true;
        if (st.modal?.type === 'mail') {
          void st.claimMail(false);
          return true;
        }
        if (st.modal) {
          st.openModal(null);
          return true;
        }
        if (st.screen !== 'office') {
          st.setScreen('office');
          return true;
        }
        return false; // minimise the app
      }),
    [],
  );
}

function Game() {
  useBackButton();
  const reduced = useGame((s) => s.settings.reducedMotion);
  return (
    <div className={`app ${reduced ? 'reduce-motion' : ''}`}>
      <Screen />
      <TabBar />
      <Modals />
      <Toasts />
    </div>
  );
}

export function App() {
  const ready = useGameStore((s) => s.ready);
  if (!ready) return <div className="app carpet" />;
  return <Game />;
}
