import { describe, expect, it } from 'vitest';
import { addXP, createProfile, levelFromXp, mergeLevel } from './store';

describe('levelFromXp / mergeLevel / addXP', () => {
  it('keeps a diagnostic level when the first quest XP would otherwise reset it to 1', () => {
    const afterTest = { ...createProfile('Вася', 10, 'minecraft', 4), level: 5, xp: 0 };
    const afterAnswer = addXP(afterTest, 12);
    expect(afterAnswer.xp).toBe(12);
    expect(afterAnswer.level).toBe(5);
  });

  it('does not let a weak retest lower an earned level', () => {
    const played = { ...createProfile('Вася', 10, 'minecraft', 4), xp: 250, level: 3 };
    expect(mergeLevel(played, 1)).toBe(3);
    expect(mergeLevel(played, 5)).toBe(5);
  });

  it('still raises the level from XP once 100 points are earned', () => {
    const start = createProfile('Вася', 10, 'minecraft', 4);
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(99)).toBe(1);
    expect(levelFromXp(100)).toBe(2);
    expect(addXP(start, 100).level).toBe(2);
  });

  it('caps normal mode at 5 and advanced at 6', () => {
    const normal = { ...createProfile('Вася', 10, 'minecraft', 4), xp: 800, level: 5 };
    expect(addXP(normal, 100).level).toBe(5);
    const advanced = {
      ...createProfile('Вася', 10, 'minecraft', 4),
      difficultyMode: 'advanced' as const,
      xp: 500,
      level: 6,
    };
    expect(addXP(advanced, 100).level).toBe(6);
  });
});
