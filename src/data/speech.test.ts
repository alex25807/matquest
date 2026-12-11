import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadSpeechSettings, SPEECH_STORAGE_KEY } from './speech';

const mem = new Map<string, string>();

beforeEach(() => {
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
});

afterEach(() => {
  mem.clear();
});

describe('loadSpeechSettings', () => {
  it('reads leftover yandex fields from old JSON and keeps browser voice settings', () => {
    mem.set(
      SPEECH_STORAGE_KEY,
      JSON.stringify({
        enabled: true,
        rate: 1.1,
        pitch: 1,
        engine: 'yandex',
        voiceURI: 'google-ru',
        yandexVoice: 'alena',
      })
    );
    expect(loadSpeechSettings()).toEqual({
      enabled: true,
      rate: 1.1,
      pitch: 1,
      voiceURI: 'google-ru',
    });
    expect(mem.get(SPEECH_STORAGE_KEY)).toContain('yandexVoice');
  });
});
