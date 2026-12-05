import { describe, expect, it } from 'vitest';
import { pickBestRussianVoice, scoreRussianVoice } from './voices';

describe('Russian voice picking', () => {
  const voices = [
    { name: 'eSpeak Russian', lang: 'ru-RU', voiceURI: 'espeak', localService: true },
    { name: 'Microsoft Irina', lang: 'ru-RU', voiceURI: 'irina', localService: true },
    { name: 'Google русский', lang: 'ru-RU', voiceURI: 'google-ru', localService: false },
    { name: 'Samantha', lang: 'en-US', voiceURI: 'en', localService: true },
  ];

  it('prefers Google or Microsoft natural Russian over eSpeak', () => {
    expect(scoreRussianVoice(voices[2])).toBeGreaterThan(scoreRussianVoice(voices[0]));
    const best = pickBestRussianVoice(voices);
    expect(best?.voiceURI).toBe('google-ru');
  });

  it('honours an explicit Russian preference', () => {
    expect(pickBestRussianVoice(voices, 'irina')?.voiceURI).toBe('irina');
  });

  it('ignores English voices', () => {
    expect(pickBestRussianVoice([voices[3]])).toBeNull();
  });
});
