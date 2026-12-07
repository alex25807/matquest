import { describe, expect, it } from 'vitest';
import { createProfile } from '../store';
import { clampProfile } from '../data/progress';
import { StudentProfile } from '../types';
import {
  shouldCompletePracticeTopic,
  updateStudentProfile,
} from './useAdaptiveLogic';

function withFractionsTier(tier: 1 | 2 | 3 | 4, extra: Partial<StudentProfile> = {}): StudentProfile {
  const base = createProfile('Вася', 10, 'minecraft', 4);
  return clampProfile({
    ...base,
    ...extra,
    currentTier: { ...base.currentTier, fractions: tier },
  });
}

describe('practice isolation', () => {
  it('does not drop the quest tier or the global streak on two show-answer events', () => {
    const start = withFractionsTier(3, {
      streak: 6,
      bestStreak: 6,
      topicStreak: { fractions: 2 },
    });
    const once = updateStudentProfile(start, 'fractions', false, 0, { practice: true });
    const twice = updateStudentProfile(once, 'fractions', false, 0, { practice: true });
    expect(twice.currentTier?.fractions).toBe(3);
    expect(twice.streak).toBe(6);
    expect(twice.bestStreak).toBe(6);
    expect(twice.topicStreak?.fractions).toBe(2);
    expect(twice.weakTopics ?? []).not.toContain('fractions');
  });

  it('does not raise the quest tier after three easy practice corrects', () => {
    let cur = withFractionsTier(2, { streak: 1 });
    cur = updateStudentProfile(cur, 'fractions', true, 12, { practice: true });
    cur = updateStudentProfile(cur, 'fractions', true, 12, { practice: true });
    cur = updateStudentProfile(cur, 'fractions', true, 12, { practice: true });
    expect(cur.currentTier?.fractions).toBe(2);
    expect(cur.streak).toBe(1);
    expect(cur.topicCorrect?.fractions).toBe(3);
    expect(cur.xp).toBe(36);
  });

  it('still lowers the quest tier after two show-answer events in the mixed quest', () => {
    const start = withFractionsTier(3, { streak: 4 });
    const once = updateStudentProfile(start, 'fractions', false, 0);
    const twice = updateStudentProfile(once, 'fractions', false, 0);
    expect(twice.currentTier?.fractions).toBe(2);
    expect(twice.streak).toBe(0);
  });
});

describe('shouldCompletePracticeTopic', () => {
  it('requires at least 3 correct answers in a 5-task set', () => {
    expect(shouldCompletePracticeTopic(0, 5)).toBe(false);
    expect(shouldCompletePracticeTopic(2, 5)).toBe(false);
    expect(shouldCompletePracticeTopic(3, 5)).toBe(true);
    expect(shouldCompletePracticeTopic(5, 5)).toBe(true);
  });
});
