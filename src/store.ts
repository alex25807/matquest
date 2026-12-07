import { StudentProfile, TestResult, Theme } from './types';
import { clampProfile } from './data/progress';

const STORAGE_KEY = 'matquest_data';

interface StoredData {
  profile: StudentProfile | null;
  testResults: TestResult[];
}

export function loadData(): StoredData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredData;
      if (parsed.profile) parsed.profile = clampProfile(parsed.profile);
      return parsed;
    }
  } catch (e) {
    console.error('Failed to load data:', e);
  }
  return { profile: null, testResults: [] };
}

export function saveProfile(profile: StudentProfile): void {
  const data = loadData();
  data.profile = profile;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function saveTestResult(result: TestResult): void {
  const data = loadData();
  data.testResults.push(result);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export type SchoolGrade = 3 | 4 | 5;

/** Подсказка класса по возрасту. Класс можно выбрать отдельно. */
export function gradeFromAge(age: number): SchoolGrade {
  if (age <= 9) return 3;
  if (age <= 10) return 4;
  return 5;
}

export function schoolGrade(grade: number | undefined, age: number): SchoolGrade {
  if (grade === 3 || grade === 4 || grade === 5) return grade;
  return gradeFromAge(age);
}

export function createProfile(
  name: string,
  age: number,
  theme: Theme,
  grade: SchoolGrade = gradeFromAge(age)
): StudentProfile {
  const draft: StudentProfile = {
    name,
    age,
    grade,
    theme,
    level: 1,
    xp: 0,
    streak: 0,
    totalCorrect: 0,
    totalAttempted: 0,
    achievements: [],
    lastSession: new Date().toISOString(),
    topicsCompleted: [],
    difficultyMode: 'normal',
    currentTier: {
      multiplication_table: 1,
      division_2digit: 1,
      motion: 1,
      fractions: 1,
      area: 1,
      measures: 1,
    },
    topicStreak: {},
    topicMistakes: {},
    weakTopics: [],
    topicCorrect: {},
  };
  return clampProfile(draft);
}

export function maxLevelFor(difficultyMode: StudentProfile['difficultyMode']): number {
  return difficultyMode === 'advanced' ? 6 : 5;
}

/** Уровень за XP: 100 очков — ступень. Не учитывает диагностику. */
export function levelFromXp(xp: number, difficultyMode: StudentProfile['difficultyMode'] = 'normal'): number {
  const raw = Math.floor(Math.max(0, xp) / 100) + 1;
  return Math.min(maxLevelFor(difficultyMode), Math.max(1, raw));
}

/**
 * Уровень героя не падает: берём максимум из уже открытого и нового.
 * Диагностика поднимает планку, XP тоже, слабый перетест её не опускает.
 */
export function mergeLevel(
  profile: Pick<StudentProfile, 'level' | 'difficultyMode'>,
  candidate: number
): number {
  const cap = maxLevelFor(profile.difficultyMode);
  const have = Number.isFinite(profile.level) ? profile.level : 1;
  const next = Number.isFinite(candidate) ? candidate : 1;
  return Math.min(cap, Math.max(1, have, next));
}

export function addXP(profile: StudentProfile, amount: number): StudentProfile {
  const newXP = profile.xp + amount;
  const fromXp = levelFromXp(newXP, profile.difficultyMode);
  return { ...profile, xp: newXP, level: mergeLevel(profile, fromXp) };
}

export function clearData(): void {
  localStorage.removeItem(STORAGE_KEY);
}
