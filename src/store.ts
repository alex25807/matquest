import { StudentProfile, TestResult, Theme } from './types';
import { clampProfile } from './data/progress';

export const STORAGE_KEY = 'matquest_data';
export const BACKUP_KEY = 'matquest_data_backup';

export interface StoredData {
  profile: StudentProfile | null;
  testResults: TestResult[];
  /** Монотонный счётчик локальных записей. Старые сейвы без поля считаются 0. */
  saveRev: number;
}

export type StorageLoadStatus = 'ok' | 'empty' | 'corrupt';

export interface StorageLoadResult extends StoredData {
  status: StorageLoadStatus;
  backup: StoredData | null;
}

export function asSaveRev(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n);
}

export function emptyStored(): StoredData {
  return { profile: null, testResults: [], saveRev: 0 };
}

function readRaw(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeRaw(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    console.error('Failed to write', key, e);
    return false;
  }
}

function parseStored(raw: string): StoredData | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const rec = parsed as { profile?: unknown; testResults?: unknown; saveRev?: unknown };
  const testResults = Array.isArray(rec.testResults) ? (rec.testResults as TestResult[]) : [];
  const saveRev = asSaveRev(rec.saveRev);
  if (rec.profile == null) {
    return { profile: null, testResults, saveRev };
  }
  if (typeof rec.profile !== 'object' || Array.isArray(rec.profile)) return null;
  return { profile: rec.profile as StudentProfile, testResults, saveRev };
}

function clampStored(data: StoredData): StoredData {
  return {
    profile: data.profile ? clampProfile(data.profile) : null,
    testResults: data.testResults,
    saveRev: asSaveRev(data.saveRev),
  };
}

function bumpSaveRev(data: StoredData): StoredData {
  return { ...data, saveRev: asSaveRev(data.saveRev) + 1 };
}

export function readBackup(): StoredData | null {
  const raw = readRaw(BACKUP_KEY);
  if (!raw) return null;
  const parsed = parseStored(raw);
  return parsed ? clampStored(parsed) : null;
}

function writeBackup(data: StoredData): void {
  writeRaw(BACKUP_KEY, JSON.stringify(data));
}

/**
 * Правило вкладок: больше XP важнее; при равенстве — больше верных;
 * при равенстве — более поздний lastSession. Меньший прогресс больший не затирает.
 */
export function preferRicherProfile(a: StudentProfile, b: StudentProfile): StudentProfile {
  if (b.xp !== a.xp) return b.xp > a.xp ? b : a;
  if (b.totalCorrect !== a.totalCorrect) return b.totalCorrect > a.totalCorrect ? b : a;
  const timeB = Date.parse(b.lastSession) || 0;
  const timeA = Date.parse(a.lastSession) || 0;
  return timeB >= timeA ? b : a;
}

export function loadStoredProgress(): StorageLoadResult {
  const backup = readBackup();
  let raw: string | null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch (e) {
    console.error('Failed to load data:', e);
    return { ...emptyStored(), status: 'corrupt', backup };
  }
  if (!raw) {
    return { ...emptyStored(), status: 'empty', backup };
  }
  const parsed = parseStored(raw);
  if (!parsed) {
    console.error('Failed to load data: unreadable matquest_data');
    return { ...emptyStored(), status: 'corrupt', backup };
  }
  const data = clampStored(parsed);
  writeBackup(data);
  return { ...data, status: 'ok', backup: readBackup() ?? data };
}

export function loadData(): StoredData {
  const result = loadStoredProgress();
  return { profile: result.profile, testResults: result.testResults, saveRev: result.saveRev };
}

/**
 * Записать облачный (или восстановленный) снимок как есть, без увеличения saveRev.
 * Текущий живой сейв сначала копируется в backup, чтобы его можно было вернуть.
 */
export function writeAdoptedSave(incoming: StoredData): boolean {
  const currentRaw = readRaw(STORAGE_KEY);
  if (currentRaw) writeRaw(BACKUP_KEY, currentRaw);
  const next = clampStored({
    profile: incoming.profile,
    testResults: Array.isArray(incoming.testResults) ? incoming.testResults : [],
    saveRev: asSaveRev(incoming.saveRev),
  });
  if (!writeRaw(STORAGE_KEY, JSON.stringify(next))) return false;
  return true;
}

export function restoreFromBackup(): StoredData | null {
  const backup = readBackup();
  if (!backup) return null;
  if (!writeRaw(STORAGE_KEY, JSON.stringify(backup))) return null;
  return backup;
}

export function saveProfile(profile: StudentProfile): boolean {
  try {
    const loaded = loadStoredProgress();
    if (loaded.status === 'corrupt') {
      console.error('Refusing to overwrite unreadable progress');
      return false;
    }
    const chosen = loaded.profile ? preferRicherProfile(loaded.profile, profile) : profile;
    const changed = chosen !== loaded.profile;
    const next: StoredData = {
      profile: chosen,
      testResults: loaded.testResults,
      saveRev: changed ? asSaveRev(loaded.saveRev) + 1 : asSaveRev(loaded.saveRev),
    };
    if (!writeRaw(STORAGE_KEY, JSON.stringify(next))) return false;
    writeBackup(next);
    return true;
  } catch (e) {
    console.error('Failed to save profile:', e);
    return false;
  }
}

export function saveTestResult(result: TestResult): boolean {
  try {
    const loaded = loadStoredProgress();
    if (loaded.status === 'corrupt') return false;
    const next: StoredData = bumpSaveRev({
      profile: loaded.profile,
      testResults: [...loaded.testResults, result],
      saveRev: loaded.saveRev,
    });
    if (!writeRaw(STORAGE_KEY, JSON.stringify(next))) return false;
    writeBackup(next);
    return true;
  } catch (e) {
    console.error('Failed to save test result:', e);
    return false;
  }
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
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(BACKUP_KEY);
  } catch (e) {
    console.error('Failed to clear data:', e);
  }
}
