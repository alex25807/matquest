import { afterEach, describe, expect, it, vi } from 'vitest';
import { CloudNetworkError, CloudStaleError } from './cloud';
import {
  CLOUD_PREF_KEY,
  cloudErrorRu,
  cloudStatusRu,
  createDebouncedRunner,
  formatSyncTime,
  loadCloudChoice,
  parseCloudChoice,
  parseYandexAccount,
  planCloudResult,
  saveCloudChoice,
} from './cloudSession';
import { createProfile, emptyStored } from '../store';

function memoryStorage(init: Record<string, string> = {}) {
  const data: Record<string, string> = { ...init };
  return {
    getItem: (key: string) => (Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null),
    setItem: (key: string, value: string) => { data[key] = String(value); },
    data,
  };
}

describe('cloud preference', () => {
  it('defaults to off and only persists yandex when chosen', () => {
    expect(parseCloudChoice(null)).toBe('off');
    expect(parseCloudChoice('firebase')).toBe('off');
    const store = memoryStorage();
    expect(loadCloudChoice(store)).toBe('off');
    saveCloudChoice('yandex', store);
    expect(store.data[CLOUD_PREF_KEY]).toBe('yandex');
    expect(loadCloudChoice(store)).toBe('yandex');
    saveCloudChoice('off', store);
    expect(loadCloudChoice(store)).toBe('off');
  });
});

describe('cloud copy in Russian', () => {
  it('never tells the child that local progress was erased', () => {
    expect(cloudErrorRu(new CloudNetworkError('yandex function unreachable'))).toMatch(/этом браузере/);
    expect(cloudErrorRu(new CloudStaleError())).toMatch(/не стёрли|не трогали/);
    expect(cloudErrorRu(new CloudNetworkError('popup blocked'))).toMatch(/всплывающ/);
    expect(cloudErrorRu(new CloudNetworkError('yandex oauth cancelled'))).toMatch(/ещё раз/);
    expect(cloudErrorRu(new CloudNetworkError('yandex unauthorized'))).toMatch(/Войти/);
    expect(cloudStatusRu({ action: 'queued', queued: true }, 0)).toMatch(/Нет сети/);
    expect(cloudStatusRu({ action: 'adopt', queued: false })).toMatch(/облака/);
  });

  it('formats last sync time in the local locale', () => {
    const label = formatSyncTime(Date.UTC(2026, 11, 21, 19, 15, 0));
    expect(label.length).toBeGreaterThan(0);
    expect(label).toMatch(/2026/);
  });
});

describe('parseYandexAccount', () => {
  it('keeps id, login and display name', () => {
    expect(parseYandexAccount({ id: '1', login: 'mira', name: 'Мира' })).toEqual({
      id: '1',
      login: 'mira',
      name: 'Мира',
    });
    expect(parseYandexAccount({ id: '1', login: 'mira' })).toEqual({
      id: '1',
      login: 'mira',
      name: 'mira',
    });
    expect(parseYandexAccount(null)).toBeNull();
  });
});

describe('planCloudResult', () => {
  const adopted = {
    profile: { ...createProfile('Вася', 10, 'minecraft', 4), xp: 40 },
    testResults: [],
    saveRev: 8,
  };
  const result = { state: adopted, action: 'adopt' as const, queued: false };

  it('applies a newer cloud save on the menu and defers it during a quest', () => {
    expect(planCloudResult(result, false)).toEqual({ kind: 'apply', state: adopted });
    expect(planCloudResult(result, true)).toEqual({ kind: 'defer', state: adopted });
  });

  it('keeps local on push, equal, stale, or queue', () => {
    const local = emptyStored();
    expect(planCloudResult({ state: local, action: 'push', queued: false }, false)).toEqual({ kind: 'keep' });
    expect(planCloudResult({ state: local, action: 'none', queued: false }, false)).toEqual({ kind: 'keep' });
    expect(planCloudResult({ state: local, action: 'stale', queued: false }, true)).toEqual({ kind: 'keep' });
    expect(planCloudResult({ state: local, action: 'queued', queued: true }, false)).toEqual({ kind: 'keep' });
  });
});

describe('debounced runner', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('runs only the latest scheduled callback', () => {
    vi.useFakeTimers();
    const runner = createDebouncedRunner(800);
    const first = vi.fn();
    const second = vi.fn();
    runner.schedule(first);
    runner.schedule(second);
    vi.advanceTimersByTime(799);
    expect(second).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
  });
});
