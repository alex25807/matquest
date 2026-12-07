import { describe, expect, it } from 'vitest';
import { ALL_TOPICS } from '../types';
import { createProfile } from '../store';
import { grantAchievements } from './achievements';

describe('grantAchievements', () => {
  it('keeps old achievements and adds new ones without wiping progress fields', () => {
    const profile = {
      ...createProfile('Тест', 10, 'minecraft', 4),
      totalCorrect: 12,
      streak: 5,
      xp: 100,
      level: 2,
      achievements: ['first_correct'],
    };

    const granted = grantAchievements(profile);
    expect(granted.achievements).toEqual(
      expect.arrayContaining(['first_correct', 'ten_correct', 'streak_3', 'streak_5', 'level_up'])
    );
    expect(granted.xp).toBe(profile.xp);
    expect(granted.totalCorrect).toBe(12);
  });

  it('grants perfect_test from the diagnostic score without counting it as quest XP', () => {
    const profile = createProfile('Тест', 10, 'minecraft', 4);
    const granted = grantAchievements(profile, { testScore: 10, testTotal: 10 });
    expect(granted.achievements).toContain('perfect_test');
    expect(granted.lastTestScore).toBe(10);
    expect(granted.lastTestTotal).toBe(10);
    expect(granted.totalCorrect).toBe(0);
    expect(granted.xp).toBe(0);
  });

  it('does not grant level_up for a high diagnostic level with no XP', () => {
    const profile = { ...createProfile('Тест', 10, 'minecraft', 4), level: 5, xp: 0 };
    expect(grantAchievements(profile).achievements).not.toContain('level_up');
  });

  it('grants explorer after every topic has a correct answer', () => {
    const topicCorrect = Object.fromEntries(ALL_TOPICS.map((topic) => [topic, 1]));
    const profile = { ...createProfile('Тест', 10, 'minecraft', 4), topicCorrect };
    expect(grantAchievements(profile).achievements).toContain('explorer');
  });
});
