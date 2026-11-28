import { useGame, useGameStore } from '../store/gameStore';
import { Toasts } from './components/basics';
import { TabBar } from './components/TabBar';
import { Office } from './screens/Office';
import { OkrsScreen } from './screens/Okrs';
import { CoworkersScreen } from './screens/Coworkers';
import { CardDetailModal, HeadhuntModal, PackModal, RecruitModal } from './modals/CoworkerModals';
import { JobHopModal, ReviewModal } from './modals/ReviewModal';
import { BoostModal, EventToast, UpgradeGenModal, WelcomeModal } from './modals/OfficeModals';

function Placeholder({ name }: { name: string }) {
  return (
    <div className="screen carpet" style={{ alignItems: 'center', justifyContent: 'center' }}>
      <span className="ol" style={{ fontSize: 28 }}>{name}</span>
    </div>
  );
}

function Modals() {
  const modal = useGameStore((s) => s.modal);
  if (!modal) return null;
  switch (modal.type) {
    case 'upgradeGen':
      return <UpgradeGenModal dept={modal.dept} tier={modal.tier} />;
    case 'boost':
      return <BoostModal />;
    case 'review':
      return <ReviewModal />;
    case 'jobhop':
      return <JobHopModal />;
    case 'card':
      return <CardDetailModal id={modal.id} />;
    case 'recruit':
      return <RecruitModal />;
    case 'pack':
      return <PackModal cards={modal.cards} />;
    case 'headhunt':
      return <HeadhuntModal />;
    case 'welcome':
      return <WelcomeModal report={modal.report} />;
    default:
      return null;
  }
}

function Game() {
  const screen = useGameStore((s) => s.screen);
  const reduced = useGame((s) => s.settings.reducedMotion);
  return (
    <div className={`app ${reduced ? 'reduce-motion' : ''}`}>
      {screen === 'office' ? <Office /> : screen === 'okrs' ? <OkrsScreen /> : screen === 'coworkers' ? <CoworkersScreen /> : <Placeholder name={screen.toUpperCase()} />}
      <EventToast />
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
