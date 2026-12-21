import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  BACKUP_KEY,
  STORAGE_KEY,
  createProfile,
  loadStoredProgress,
  preferRicherProfile,
  restoreFromBackup,
  saveProfile,
  writeAdoptedSave,
} from './store';

const mem = new Map<string, string>();

function installStorage(throwsOnSet = false) {
  mem.clear();
  const storage = {
    getItem: (key: string) => (mem.has(key) ? mem.get(key)! : null),
    setItem: (key: string, value: string) => {
      if (throwsOnSet) throw new Error('QuotaExceededError');
      mem.set(key, value);
    },
    removeItem: (key: string) => {
      mem.delete(key);
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: storage,
  });
}

beforeEach(() => {
  installStorage();
});

afterEach(() => {
  mem.clear();
});

describe('preferRicherProfile', () => {
  it('keeps the profile with more XP', () => {
    const low = { ...createProfile('Вася', 10, 'minecraft', 4), xp: 12, totalCorrect: 9 };
    const high = { ...createProfile('Вася', 10, 'minecraft', 4), xp: 100, totalCorrect: 1 };
    expect(preferRicherProfile(low, high)).toBe(high);
    expect(preferRicherProfile(high, low)).toBe(high);
  });
});

describe('loadStoredProgress', () => {
  it('does not treat corrupt JSON as a missing hero and keeps a backup', () => {
    const hero = createProfile('Вася', 10, 'minecraft', 4);
    expect(saveProfile(hero)).toBe(true);
    expect(mem.get(BACKUP_KEY)).toBeTruthy();
    mem.set(STORAGE_KEY, '{not json');

    const loaded = loadStoredProgress();
    expect(loaded.status).toBe('corrupt');
    expect(loaded.profile).toBeNull();
    expect(loaded.backup?.profile?.name).toBe('Вася');
    expect(mem.get(STORAGE_KEY)).toBe('{not json');
  });

  it('refuses to overwrite a corrupt save with a new hero', () => {
    mem.set(STORAGE_KEY, '{not json');
    mem.set(BACKUP_KEY, JSON.stringify({ profile: createProfile('Вася', 10, 'minecraft', 4), testResults: [] }));
    expect(saveProfile(createProfile('Петя', 10, 'minecraft', 4))).toBe(false);
    expect(mem.get(STORAGE_KEY)).toBe('{not json');
  });

  it('restores the backup over the broken key', () => {
    const hero = createProfile('Вася', 10, 'minecraft', 4);
    saveProfile(hero);
    mem.set(STORAGE_KEY, '{not json');
    const restored = restoreFromBackup();
    expect(restored?.profile?.name).toBe('Вася');
    expect(loadStoredProgress().status).toBe('ok');
    expect(loadStoredProgress().profile?.name).toBe('Вася');
  });

  it('does not throw when setItem fails', () => {
    installStorage(true);
    expect(saveProfile(createProfile('Вася', 10, 'minecraft', 4))).toBe(false);
  });

  it('does not let a poorer tab write overwrite richer disk progress', () => {
    const rich = { ...createProfile('Вася', 10, 'minecraft', 4), xp: 120, lastSession: '2026-01-02T00:00:00.000Z' };
    const poor = { ...createProfile('Вася', 10, 'minecraft', 4), xp: 12, lastSession: '2026-01-03T00:00:00.000Z' };
    expect(saveProfile(rich)).toBe(true);
    expect(saveProfile(poor)).toBe(true);
    expect(loadStoredProgress().profile?.xp).toBe(120);
  });
});

describe('saveRev migration', () => {
  it('treats an old save without saveRev as 0 and does not drop progress', () => {
    const hero = { ...createProfile('Вася', 10, 'minecraft', 4), xp: 48 };
    mem.set(STORAGE_KEY, JSON.stringify({ profile: hero, testResults: [{ date: '2026-01-01', score: 8, totalQuestions: 10, level: 3, topicsStrength: {} }] }));
    const loaded = loadStoredProgress();
    expect(loaded.status).toBe('ok');
    expect(loaded.saveRev).toBe(0);
    expect(loaded.profile?.xp).toBe(48);
    expect(loaded.testResults).toHaveLength(1);
  });

  it('bumps saveRev only when a richer profile is actually written', () => {
    const first = { ...createProfile('Вася', 10, 'minecraft', 4), xp: 12 };
    expect(saveProfile(first)).toBe(true);
    expect(loadStoredProgress().saveRev).toBe(1);
    const richer = { ...first, xp: 36 };
    expect(saveProfile(richer)).toBe(true);
    expect(loadStoredProgress().saveRev).toBe(2);
    expect(loadStoredProgress().profile?.xp).toBe(36);
    expect(saveProfile({ ...first, xp: 1 })).toBe(true);
    expect(loadStoredProgress().saveRev).toBe(2);
    expect(loadStoredProgress().profile?.xp).toBe(36);
  });

  it('adopts a newer cloud snapshot without bumping saveRev and keeps the previous live save in backup', () => {
    const local = { ...createProfile('Вася', 10, 'minecraft', 4), xp: 12 };
    expect(saveProfile(local)).toBe(true);
    expect(loadStoredProgress().saveRev).toBe(1);
    const cloud = {
      profile: { ...createProfile('Вася', 10, 'minecraft', 4), xp: 90 },
      testResults: [],
      saveRev: 7,
    };
    expect(writeAdoptedSave(cloud)).toBe(true);
    const live = JSON.parse(mem.get(STORAGE_KEY)!);
    expect(live.saveRev).toBe(7);
    expect(live.profile.xp).toBe(90);
    const backup = JSON.parse(mem.get(BACKUP_KEY)!);
    expect(backup.profile.xp).toBe(12);
    expect(backup.saveRev).toBe(1);
  });
});
