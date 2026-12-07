import { ALL_TOPICS, StudentProfile } from '../types';
import { levelFromXp } from '../store';

export function grantAchievements(
  profile: StudentProfile,
  extra?: { testScore?: number; testTotal?: number }
): StudentProfile {
  const ids = new Set(profile.achievements);
  if (profile.totalCorrect >= 1) ids.add('first_correct');
  if (profile.totalCorrect >= 10) ids.add('ten_correct');
  if (profile.totalCorrect >= 50) ids.add('fifty_correct');
  if (profile.streak >= 3) ids.add('streak_3');
  if (profile.streak >= 5) ids.add('streak_5');
  if (levelFromXp(profile.xp, profile.difficultyMode) >= 2) ids.add('level_up');

  const testScore = extra?.testScore ?? profile.lastTestScore;
  const testTotal = extra?.testTotal ?? profile.lastTestTotal;
  if (testTotal != null && testTotal > 0 && testScore === testTotal) {
    ids.add('perfect_test');
  }

  if (ALL_TOPICS.every((topic) => (profile.topicCorrect?.[topic] ?? 0) > 0)) {
    ids.add('explorer');
  }

  const lastTestScore = extra?.testScore ?? profile.lastTestScore;
  const lastTestTotal = extra?.testTotal ?? profile.lastTestTotal;

  return {
    ...profile,
    achievements: [...ids],
    lastTestScore,
    lastTestTotal,
  };
}
