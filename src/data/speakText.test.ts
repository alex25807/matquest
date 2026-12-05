import { describe, expect, it } from 'vitest';
import { generateQuestionForTopic } from './generators';
import { VOICE_TEST_PHRASE, toSpokenRussian } from './speakText';
import {
  RISKY_WORDS,
  STRESS_FORMS,
  lexiconHasRiskyCoverage,
  plusToCombiningAcute,
  stripStressMarks,
} from './stressLexicon';
import { ALL_TOPICS, Theme, Tier } from '../types';

const FABRIC = 'Кусок ткани 80 м. От него отрезали 1/5. Сколько метров отрезали?';

describe('toSpokenRussian', () => {
  it('strips emoji and markup', () => {
    expect(toSpokenRussian('🧠 **Верно!** ✨')).toBe('Верно.');
  });

  it('reads math signs in Russian', () => {
    expect(stripStressMarks(toSpokenRussian('7 × 8 = 56'))).toBe('7 умножить на 8 равно 56');
    expect(stripStressMarks(toSpokenRussian('36 : 4'))).toBe('36 разделить на 4');
    expect(stripStressMarks(toSpokenRussian('80 км/ч'))).toContain('километров в час');
  });

  it('keeps clock time like 3:15', () => {
    expect(toSpokenRussian('На часах 3:15')).toContain('3:15');
  });

  it('expands metre units so TTS does not read «м» as the letter эм', () => {
    const spoken = stripStressMarks(toSpokenRussian(FABRIC, 'browser'));
    expect(spoken).toMatch(/80 метров/);
    expect(spoken).not.toMatch(/(^|[^а-яё])м([^а-яё]|$)/i);
  });

  it('marks отрезали with SpeechKit plus-stress and not as a spoken plus', () => {
    const yandex = toSpokenRussian(FABRIC, 'yandex');
    expect(yandex).toContain('отр+езали');
    expect(yandex).not.toMatch(/плюс езали/);
    expect(stripStressMarks(yandex)).toContain('отрезали');
  });

  it('uses combining acute for browser voices and never a plus sign', () => {
    const browser = toSpokenRussian(FABRIC, 'browser');
    expect(browser).toContain(plusToCombiningAcute('отр+езали'));
    expect(browser).not.toContain('+');
    expect(browser.normalize('NFD')).toContain('\u0301');
  });

  it('restores ё in spoken text only', () => {
    expect(toSpokenRussian('Подумай еще раз.', 'yandex')).toContain('ещ+ё');
    expect(stripStressMarks(toSpokenRussian('Подумай еще раз.', 'browser'))).toContain('ещё');
    expect(VOICE_TEST_PHRASE).toContain('отрезали');
  });
});

describe('stress lexicon', () => {
  it('covers every listed risky word with a plus before a vowel', () => {
    expect(lexiconHasRiskyCoverage()).toEqual([]);
    for (const word of RISKY_WORDS) {
      expect(STRESS_FORMS[word]).toMatch(/\+[аеёиоуыэюя]/i);
    }
  });

  it('marks risky words that generators actually speak', () => {
    const themes: Theme[] = ['minecraft', 'space', 'spiderman', 'dragon'];
    const tiers: Tier[] = [1, 2, 3, 4];
    const seen = new Set<string>();
    const missing: string[] = [];

    for (const topic of ALL_TOPICS) {
      for (const tier of tiers) {
        for (let i = 0; i < 25; i++) {
          const { question } = generateQuestionForTopic(
            topic,
            tier,
            themes[i % themes.length],
            null,
            null,
            null
          );
          const spoken = toSpokenRussian(`${question.text} ${question.explanation}`, 'yandex');
          const words = spoken.toLowerCase().match(/[а-яё+]+/g) ?? [];
          for (const raw of words) {
            const plain = raw.replace(/\+/g, '');
            if (!RISKY_WORDS.includes(plain)) continue;
            seen.add(plain);
            if (!raw.includes('+')) missing.push(`${plain} in ${question.templateId}`);
          }
        }
      }
    }

    expect(missing, missing.join('; ')).toEqual([]);
    expect(seen.has('отрезали')).toBe(true);
  });
});
