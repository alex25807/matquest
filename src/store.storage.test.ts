import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  BACKUP_KEY,
  STORAGE_KEY,
  createProfile,
  loadStoredProgress,
  preferRicherProfile,
  restoreFromBackup,
  saveProfile,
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
