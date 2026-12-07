import { describe, expect, it } from 'vitest';
import { createProfile } from '../store';
import { applyPuzzleSession, menuAfterPuzzleFinish, puzzlesAnswered } from './puzzleSession';

describe('puzzle session XP', () => {
  it('saves XP when leaving a set midway', () => {
    const start = createProfile('Вася', 10, 'minecraft', 4);
    const next = applyPuzzleSession(start, 30, 2, 3);
    expect(next.xp).toBe(30);
    expect(next.totalCorrect).toBe(2);
    expect(next.totalAttempted).toBe(3);
  });

  it('counts the current answered card when leaving after a reveal', () => {
    expect(puzzlesAnswered(2, false)).toBe(2);
    expect(puzzlesAnswered(2, true)).toBe(3);
  });

  it('returns to the category menu after the finish screen', () => {
    expect(menuAfterPuzzleFinish()).toEqual({ showComplete: false, mode: 'menu' });
  });
});
