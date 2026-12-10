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
import { advancedQuestions, testQuestions } from './questions';
import { puzzles } from './puzzles';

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

  it('has stress marks for new-bank lemmas that TTS often misreads', () => {
    const required = [
      'самосвал',
      'рейсов',
      'кувшин',
      'пешеход',
      'сотки',
      'гектар',
      'параллелепипеда',
      'десятых',
      'бревно',
      'распилить',
      'центнер',
      'клумба',
      'минут',
      'часов',
      'вырезали',
      'рёбер',
      'посёлка',
      'вертолёта',
      'объёма',
      'окуней',
      'монтёра',
    ];
    for (const word of required) {
      expect(STRESS_FORMS[word], word).toMatch(/\+[аеёиоуыэюя]/i);
      expect(stripStressMarks(STRESS_FORMS[word])).toBe(word);
    }
  });

  it('marks risky words in generated quest texts and new diagnostic/puzzle banks', () => {
    const themes: Theme[] = ['minecraft', 'space', 'spiderman', 'dragon'];
    const tiers: Tier[] = [1, 2, 3, 4];
    const seen = new Set<string>();
    const missing: string[] = [];

    const collect = (spoken: string, where: string) => {
      const words = spoken.toLowerCase().match(/[а-яё+]+/g) ?? [];
      for (const raw of words) {
        const plain = raw.replace(/\+/g, '');
        if (!RISKY_WORDS.includes(plain as (typeof RISKY_WORDS)[number])) continue;
        seen.add(plain);
        if (!raw.includes('+')) missing.push(`${plain} in ${where}`);
      }
    };

    for (const topic of ALL_TOPICS) {
      for (const tier of tiers) {
        let measures: { nextKind: number } | null = { nextKind: 0 };
        for (let i = 0; i < 30; i++) {
          const generated = generateQuestionForTopic(
            topic,
            tier,
            themes[i % themes.length],
            null,
            null,
            measures
          );
          measures = generated.measures;
          const q = generated.question;
          collect(toSpokenRussian(`${q.text} ${q.explanation}`, 'yandex'), q.templateId);
        }
      }
    }

    const bank = [
      ...testQuestions.filter((q) => {
        const n = Number(q.id.slice(1));
        return q.id.startsWith('t') && n >= 26 && n <= 104;
      }),
      ...advancedQuestions.filter((q) => /^adv(1[1-9]|2[0-8])$/.test(q.id)),
      ...puzzles.filter((q) => {
        const n = Number(q.id.replace('puz', ''));
        return q.id.startsWith('puz') && n >= 31 && n <= 70;
      }),
    ];
    for (const q of bank) {
      const blob = [q.question, q.explanation, q.hint, ...(q.hints ?? [])].filter(Boolean).join(' ');
      collect(toSpokenRussian(blob, 'yandex'), q.id);
    }

    expect(missing, missing.join('; ')).toEqual([]);
    expect(seen.has('отрезали')).toBe(true);
    expect(seen.has('самосвал') || seen.has('рейсов')).toBe(true);
  });

  it('marks sample new-task phrases for Yandex and uses acute for the browser', () => {
    const sample = 'Большой самосвал вывезет 6 рейсов. Пешеход, кувшин, сотки и гектар. Распилить бревно. Клумба. Десятых. Параллелепипед.';
    const yandex = toSpokenRussian(sample, 'yandex').toLowerCase();
    expect(yandex).toContain('самосв+ал');
    expect(yandex).toContain('р+ейсов');
    expect(yandex).toContain('пешех+од');
    expect(yandex).toContain('кувш+ин');
    expect(yandex).toContain('с+отки');
    expect(yandex).toContain('гект+ар');
    expect(yandex).toContain('распил+ить');
    expect(yandex).toContain('бревн+о');
    expect(yandex).toContain('кл+умба');
    expect(yandex).toContain('десят+ых');
    expect(yandex).toContain('параллелеп+ипед');
    const browser = toSpokenRussian(sample, 'browser');
    expect(browser).not.toContain('+');
    expect(browser.normalize('NFD')).toContain('\u0301');
  });
});
