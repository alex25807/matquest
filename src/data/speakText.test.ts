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
    const spoken = stripStressMarks(toSpokenRussian(FABRIC));
    expect(spoken).toMatch(/80 метров/);
    expect(spoken).not.toMatch(/(^|[^а-яё])м([^а-яё]|$)/i);
  });

  it('keeps lexicon plus-stress and does not speak it as plus', () => {
    expect(STRESS_FORMS['отрезали']).toBe('отр+езали');
    const spoken = toSpokenRussian(FABRIC);
    expect(spoken).toContain(plusToCombiningAcute('отр+езали'));
    expect(spoken).not.toContain('+');
    expect(spoken).not.toMatch(/плюс езали/);
    expect(stripStressMarks(spoken)).toContain('отрезали');
  });

  it('uses combining acute for browser voices and never a plus sign', () => {
    const spoken = toSpokenRussian(FABRIC);
    expect(spoken).toContain(plusToCombiningAcute('отр+езали'));
    expect(spoken).not.toContain('+');
    expect(spoken.normalize('NFD')).toContain('\u0301');
  });

  it('restores ё in spoken text only', () => {
    expect(stripStressMarks(toSpokenRussian('Подумай еще раз.'))).toContain('ещё');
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
      const words = spoken.normalize('NFD').toLowerCase().match(/[а-яё\u0301]+/g) ?? [];
      for (const raw of words) {
        const plain = raw.replace(/\u0301/g, '');
        if (!RISKY_WORDS.includes(plain as (typeof RISKY_WORDS)[number])) continue;
        seen.add(plain);
        if (!raw.includes('\u0301')) missing.push(`${plain} in ${where}`);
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
          collect(toSpokenRussian(`${q.text} ${q.explanation}`), q.templateId);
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
      collect(toSpokenRussian(blob), q.id);
    }

    expect(missing, missing.join('; ')).toEqual([]);
    expect(seen.has('отрезали')).toBe(true);
    expect(seen.has('самосвал') || seen.has('рейсов')).toBe(true);
  });

  it('marks sample new-task phrases with combining acute for the browser', () => {
    const sample = 'Большой самосвал вывезет 6 рейсов. Пешеход, кувшин, сотки и гектар. Распилить бревно. Клумба. Десятых. Параллелепипед.';
    const spoken = toSpokenRussian(sample);
    const nfd = spoken.normalize('NFD').toLowerCase();
    expect(spoken).not.toContain('+');
    expect(nfd).toContain('\u0301');
    expect(nfd).toContain(plusToCombiningAcute('самосв+ал').normalize('NFD').toLowerCase());
    expect(nfd).toContain(plusToCombiningAcute('р+ейсов').normalize('NFD').toLowerCase());
    expect(nfd).toContain(plusToCombiningAcute('пешех+од').normalize('NFD').toLowerCase());
    expect(nfd).toContain(plusToCombiningAcute('кувш+ин').normalize('NFD').toLowerCase());
    expect(nfd).toContain(plusToCombiningAcute('с+отки').normalize('NFD').toLowerCase());
    expect(nfd).toContain(plusToCombiningAcute('гект+ар').normalize('NFD').toLowerCase());
    expect(nfd).toContain(plusToCombiningAcute('распил+ить').normalize('NFD').toLowerCase());
    expect(nfd).toContain(plusToCombiningAcute('бревн+о').normalize('NFD').toLowerCase());
    expect(nfd).toContain(plusToCombiningAcute('кл+умба').normalize('NFD').toLowerCase());
    expect(nfd).toContain(plusToCombiningAcute('десят+ых').normalize('NFD').toLowerCase());
    expect(nfd).toContain(plusToCombiningAcute('параллелеп+ипед').normalize('NFD').toLowerCase());
  });
});
