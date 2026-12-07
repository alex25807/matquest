import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  canSpeakRussian,
  noteMissingRussianVoice,
  RU_VOICE_HINT_KEY,
  SPEECH_CANCEL_GAP_MS,
  waitAfterCancel,
} from './speechGate';

describe('canSpeakRussian', () => {
  it('refuses to read Russian with only an English voice', () => {
    expect(
      canSpeakRussian([{ name: 'Samantha', lang: 'en-US', voiceURI: 'en', localService: true }])
    ).toBe(false);
  });

  it('allows a Russian voice', () => {
    expect(
      canSpeakRussian([{ name: 'Google русский', lang: 'ru-RU', voiceURI: 'ru', localService: false }])
    ).toBe(true);
  });
});

describe('waitAfterCancel', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('does not continue in the same tick as cancel()', async () => {
    let done = false;
    const pending = waitAfterCancel().then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(SPEECH_CANCEL_GAP_MS - 1);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await pending;
    expect(done).toBe(true);
    expect(SPEECH_CANCEL_GAP_MS).toBeGreaterThan(0);
  });
});

describe('noteMissingRussianVoice', () => {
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

  it('returns true only the first time', () => {
    expect(noteMissingRussianVoice()).toBe(true);
    expect(mem.get(RU_VOICE_HINT_KEY)).toBe('1');
    expect(noteMissingRussianVoice()).toBe(false);
  });
});
