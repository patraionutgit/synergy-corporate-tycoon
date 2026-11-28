import { OKRS } from '../../content/okrs';
import { t } from '../../content/strings/i18n';
import type { OkrLetter } from '../../engine/okrs';
import { useGame, useGameStore } from '../../store/gameStore';
import { okrTitle } from '../helpers';
import { RewardScreen } from './RewardScreen';

/** Completed-OKR letter: a sealed envelope you open to pull out CVs and the rewards. */
export function LetterModal({ okrId, letter }: { okrId: string; letter?: OkrLetter }) {
  const openLetter = useGameStore((s) => s.openLetter);
  const closeModal = useGameStore((s) => s.closeModal);
  const notation = useGame((s) => s.settings.notation);
  const okr = OKRS.flat().find((o) => o.id === okrId);
  return (
    <RewardScreen
      key={okrId}
      kicker={t('letter.title')}
      subtitle={okr ? `${t('letter.done')} ${okrTitle(okr, notation)}` : undefined}
      draws={letter?.cvs ?? null}
      insights={letter?.insights}
      stockOptions={letter?.stockOptions}
      opened={!!letter}
      onOpen={() => openLetter(okrId)}
      onClose={closeModal}
    />
  );
}
