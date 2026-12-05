import { describe, expect, it } from 'vitest';
import {
  COMEBACK_LINES,
  CORRECT_LINES,
  MIN_PREVIOUS_BEST_FOR_RECORD,
  RECORD_SUMMARY_LINE,
  getPraiseFor,
  isFloweryPraise,
  praiseBand,
  shouldAnnounceStreakRecord,
} from './motivation';

describe('praise after a correct answer', () => {
  it('stays brief for diagnostic and easy tasks', () => {
    expect(praiseBand({ isDiagnostic: true })).toBe('brief');
    expect(praiseBand({ tier: 1 })).toBe('brief');
    expect(praiseBand({ helpUsed: true, tier: 3 })).toBe('brief');
  });

  it('does not upgrade to a speech because the task is hard or the streak grew', () => {
    expect(praiseBand({ tier: 3 })).toBe('brief');
    expect(praiseBand({ topicStreak: 3 })).toBe('brief');
    expect(praiseBand({ streak: 10, personalBest: true })).toBe('brief');
  });

  it('keeps on-task lines short and without story', () => {
    const line = getPraiseFor({ isDiagnostic: true, theme: 'minecraft' });
    expect(CORRECT_LINES).toContain(line);
    expect(line.toLowerCase()).not.toMatch(/гений|эйнштейн|суперкомпьютер|молодец/);
    expect(isFloweryPraise(line)).toBe(false);
  });
});

describe('growing streak is not a mid-task record', () => {
  it('would have fired the old «рекорд» on almost every answer after the third', () => {
    let best = 0;
    let oldConditionHits = 0;
    for (let streak = 1; streak <= 10; streak++) {
      if (streak >= 3 && streak > best) oldConditionHits += 1;
      best = Math.max(best, streak);
    }
    expect(oldConditionHits).toBe(8);
  });

  it('does not mention a record after each of 10 correct answers in a row', () => {
    const lines: string[] = [];
    let best = 0;
    let topicStreak = 0;
    let tier = 3;
    for (let i = 0; i < 10; i++) {
      const streak = i + 1;
      topicStreak += 1;
      let tierUp = false;
      if (topicStreak >= 3 && tier < 4) {
        tier += 1;
        topicStreak = 0;
        tierUp = true;
      }
      const personalBest = streak >= 3 && streak > best;
      best = Math.max(best, streak);
      lines.push(
        getPraiseFor({
          theme: 'spiderman',
          tier,
          streak,
          topicStreak,
          personalBest,
          tierUp,
          helpUsed: false,
        })
      );
    }

    expect(lines).toHaveLength(10);
    for (const line of lines) {
      expect(CORRECT_LINES).toContain(line);
      expect(isFloweryPraise(line)).toBe(false);
      expect(line).not.toMatch(/рекорд/i);
      expect(line).not.toContain('Город может на тебя рассчитывать');
    }
    const special = lines.filter((line) => !CORRECT_LINES.includes(line));
    expect(special.length).toBeLessThanOrEqual(2);
  });

  it('announces a record only against an earlier non-tiny best, and only as a summary', () => {
    expect(shouldAnnounceStreakRecord(0, 10)).toBe(false);
    expect(shouldAnnounceStreakRecord(3, 10)).toBe(false);
    expect(shouldAnnounceStreakRecord(MIN_PREVIOUS_BEST_FOR_RECORD, MIN_PREVIOUS_BEST_FOR_RECORD)).toBe(
      false
    );
    expect(shouldAnnounceStreakRecord(7, 10)).toBe(true);
    expect(RECORD_SUMMARY_LINE).toMatch(/раунде/);
    expect(isFloweryPraise(RECORD_SUMMARY_LINE)).toBe(false);
  });

  it('keeps a comeback after a mistype short', () => {
    const line = getPraiseFor({ cameBack: true, theme: 'dragon', tier: 4 });
    expect(COMEBACK_LINES).toContain(line);
    expect(isFloweryPraise(line)).toBe(false);
  });

  it('keeps puzzle praise short even on a long set of solves', () => {
    const line = getPraiseFor({ isPuzzle: true, streak: 10, theme: 'space' });
    expect(line.length).toBeLessThan(40);
    expect(isFloweryPraise(line)).toBe(false);
  });
});
