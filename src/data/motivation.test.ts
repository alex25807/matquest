import { describe, expect, it } from 'vitest';
import { getPraiseFor, praiseBand } from './motivation';

describe('praise matching effort', () => {
  it('stays brief for easy diagnostic and tier-1 tasks', () => {
    expect(praiseBand({ isDiagnostic: true })).toBe('brief');
    expect(praiseBand({ tier: 1 })).toBe('brief');
    expect(praiseBand({ helpUsed: true, tier: 3 })).toBe('brief');
  });

  it('warms up for hard work, streaks, comeback and a personal best', () => {
    expect(praiseBand({ tier: 3 })).toBe('warm');
    expect(praiseBand({ topicStreak: 3 })).toBe('warm');
    expect(praiseBand({ cameBack: true })).toBe('warm');
    expect(praiseBand({ personalBest: true })).toBe('warm');
  });

  it('does not call a child a genius on a simple task', () => {
    const line = getPraiseFor({ isDiagnostic: true, theme: 'minecraft' });
    expect(line.toLowerCase()).not.toMatch(/гений|эйнштейн|суперкомпьютер|молодец/);
  });
});
