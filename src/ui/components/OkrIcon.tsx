import { CardsIcon, DEPT_ICONS, GEN_ICONS, Icon, VisIcon } from '../../assets/icons';
import { DEPARTMENTS } from '../../content/departments';
import type { OkrGoal } from '../../content/okrs';

/** Picture of what an objective asks you to collect: the role, the resource or a CV. */
export function OkrIcon({ goal, size = 26 }: { goal: OkrGoal; size?: number }) {
  switch (goal.type) {
    case 'own':
      return <Icon spec={GEN_ICONS[DEPARTMENTS[goal.dept].tiers[goal.tier - 1].icon]} size={size} stroke={3} />;
    case 'produce':
      return <Icon spec={DEPT_ICONS[goal.dept]} size={size} stroke={3} />;
    case 'taps':
      return goal.dept ? <Icon spec={DEPT_ICONS[goal.dept]} size={size} stroke={3} /> : <VisIcon size={size} />;
    case 'earnVis':
    case 'visRate':
      return <VisIcon size={size} />;
    default:
      return <CardsIcon size={size * 0.8} />;
  }
}
