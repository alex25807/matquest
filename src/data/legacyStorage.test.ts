import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BACKUP_KEY, STORAGE_KEY } from '../store';
import { CLOUD_PREF_KEY } from '../cloud/cloudSession';
import { YANDEX_OAUTH_EVENT_KEY, YANDEX_TOKEN_KEY } from '../cloud/yandexCloud';
import { removeStoredYandexKeys, YANDEX_STORAGE_KEYS } from './legacyStorage';
import { SPEECH_STORAGE_KEY } from './speech';
import { RU_VOICE_HINT_KEY } from './speechGate';

const mem = new Map<string, string>();

function installStorage() {
  mem.clear();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => (mem.has(key) ? mem.get(key)! : null),
      setItem: (key: string, value: string) => {
        mem.set(key, value);
      },
      removeItem: (key: string) => {
        mem.delete(key);
      },
    },
  });
}

beforeEach(() => {
  installStorage();
});

afterEach(() => {
  mem.clear();
});

describe('removeStoredYandexKeys', () => {
  it('lists only the Yandex Cloud key', () => {
    expect([...YANDEX_STORAGE_KEYS]).toEqual(['matquest_yandex']);
    expect(YANDEX_STORAGE_KEYS).not.toContain(STORAGE_KEY);
    expect(YANDEX_STORAGE_KEYS).not.toContain(BACKUP_KEY);
    expect(YANDEX_STORAGE_KEYS).not.toContain(SPEECH_STORAGE_KEY);
    expect(YANDEX_STORAGE_KEYS).not.toContain(RU_VOICE_HINT_KEY);
    expect(YANDEX_STORAGE_KEYS).not.toContain(YANDEX_TOKEN_KEY);
    expect(YANDEX_STORAGE_KEYS).not.toContain(YANDEX_OAUTH_EVENT_KEY);
    expect(YANDEX_STORAGE_KEYS).not.toContain(CLOUD_PREF_KEY);
  });

  it('removes the Yandex key and leaves progress, backup and other settings untouched', () => {
    const progress = JSON.stringify({ profile: { name: 'Вася', xp: 120 }, testResults: [] });
    const backup = JSON.stringify({ profile: { name: 'Вася', xp: 80 }, testResults: [] });
    const speech = JSON.stringify({ enabled: true, rate: 0.92, voiceURI: 'google-ru' });

    mem.set(STORAGE_KEY, progress);
    mem.set(BACKUP_KEY, backup);
    mem.set(SPEECH_STORAGE_KEY, speech);
    mem.set(RU_VOICE_HINT_KEY, '1');
    mem.set('matquest_yandex', JSON.stringify({ apiKey: 'secret', folderId: 'b1g' }));
    mem.set(YANDEX_TOKEN_KEY, JSON.stringify({ accessToken: 'keep', expiresAt: 9 }));
    mem.set(CLOUD_PREF_KEY, 'yandex');

    removeStoredYandexKeys();

    expect(mem.has('matquest_yandex')).toBe(false);
    expect(mem.get(STORAGE_KEY)).toBe(progress);
    expect(mem.get(BACKUP_KEY)).toBe(backup);
    expect(mem.get(SPEECH_STORAGE_KEY)).toBe(speech);
    expect(mem.get(RU_VOICE_HINT_KEY)).toBe('1');
    expect(JSON.parse(mem.get(YANDEX_TOKEN_KEY)!).accessToken).toBe('keep');
    expect(mem.get(CLOUD_PREF_KEY)).toBe('yandex');
  });
});
