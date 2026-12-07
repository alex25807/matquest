import { StudentProfile } from '../types';
import { addXP } from '../store';

/** Сколько головоломок уже ответили (верно или нет), если уходим из набора. */
export function puzzlesAnswered(currentPuzzle: number, showResult: boolean): number {
  return showResult ? currentPuzzle + 1 : currentPuzzle;
}

export function applyPuzzleSession(
  profile: StudentProfile,
  sessionXP: number,
  score: number,
  answered: number
): StudentProfile {
  let next = sessionXP > 0 ? addXP(profile, sessionXP) : { ...profile };
  next = {
    ...next,
    totalCorrect: next.totalCorrect + Math.max(0, score),
    totalAttempted: next.totalAttempted + Math.max(0, answered),
    lastSession: new Date().toISOString(),
  };
  return next;
}

/** После финиша «Меню» должно снять экран «Готово», иначе категории не откроются. */
export function menuAfterPuzzleFinish(): { showComplete: boolean; mode: 'menu' } {
  return { showComplete: false, mode: 'menu' };
}
