import { describe, expect, it } from 'vitest';
import { ALL_TOPICS, Theme, Tier } from '../types';
import { advancedQuestions, figureQuestions, questQuestions, testQuestions } from './questions';
import { getPuzzlesByCategory, puzzles } from './puzzles';
import { generateQuestionForTopic } from './generators';
import { gcd, N, ruPlural } from './generators/common';
import type { Question } from '../types';

const THEMES: Theme[] = ['minecraft', 'space', 'spiderman', 'dragon'];
const TIERS: Tier[] = [1, 2, 3, 4];
const SAMPLES = 120;

const NOUN_FORMS = [
  N.pencil,
  N.shelf,
  N.pack,
  N.notebook,
  N.ruble,
  N.appleTree,
  N.page,
  N.part,
  N.bush,
  N.trip,
  N.machine,
  N.jar,
  N.sotka,
  N.cup,
  N.cube,
  N.tree,
];

function disagreement(text: string): string | null {
  for (const forms of NOUN_FORMS) {
    const re = new RegExp(`(\\d+)\\s+(${forms.one}|${forms.few}|${forms.many})\\b`, 'g');
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      const n = Number(m[1]);
      const got = m[2];
      const want = ruPlural(n, forms);
      if (got !== want) return `${n} ${got} (нужно «${want}»)`;
    }
  }
  return null;
}

/** Срезы пирога и сложение с одним знаменателем оставляют запись как есть. */
const KEEP_WRITTEN_FRAC = new Set([
  'how_many_parts',
  'numerator',
  'same_den_sum',
  'same_den_sub',
  'decimal_tenths',
  'decimal_how_many_tenths',
  'decimal_add_tenths',
]);

function checkBank(name: string, items: Question[]): void {
  const ids = new Set<string>();
  for (const q of items) {
    expect(q.id, `${name}: empty id`).toBeTruthy();
    expect(ids.has(q.id), `${name}: duplicate ${q.id}`).toBe(false);
    ids.add(q.id);
    expect(q.options.length, `${name} ${q.id}`).toBeGreaterThanOrEqual(2);
    expect(Number.isInteger(q.correct), `${name} ${q.id}`).toBe(true);
    expect(q.correct).toBeGreaterThanOrEqual(0);
    expect(q.correct).toBeLessThan(q.options.length);
    expect(new Set(q.options).size, `${name} ${q.id} duplicate options`).toBe(q.options.length);
  }
}

function unreducedFractions(text: string): string[] {
  const found: string[] = [];
  const re = /(?<![0-9])(\d+)\s*\/\s*(\d+)(?![0-9])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const n = Number(m[1]);
    const d = Number(m[2]);
    if (d === 0) continue;
    if (gcd(n, d) > 1) found.push(`${n}/${d}`);
  }
  return found;
}

describe('task bank sizes and ids', () => {
  it('keeps diagnostic, advanced and puzzle ids without collisions', () => {
    checkBank('testQuestions', testQuestions);
    checkBank('figureQuestions', figureQuestions);
    checkBank('advancedQuestions', advancedQuestions);
    checkBank('puzzles', puzzles);
    for (const [level, qs] of Object.entries(questQuestions)) {
      checkBank(`questQuestions[${level}]`, qs);
    }
  });

  it('adds t26–t104, adv11–adv28, puz31–puz70 and keeps puz1', () => {
    const testIds = new Set(testQuestions.map((q) => q.id));
    for (let i = 26; i <= 104; i++) {
      expect(testIds.has(`t${i}`), `missing t${i}`).toBe(true);
    }
    expect(testQuestions).toHaveLength(104);

    const advIds = new Set(advancedQuestions.map((q) => q.id));
    for (let i = 11; i <= 28; i++) {
      expect(advIds.has(`adv${i}`), `missing adv${i}`).toBe(true);
    }
    expect(advancedQuestions).toHaveLength(28);

    const puzIds = new Set(puzzles.map((q) => q.id));
    for (let i = 31; i <= 70; i++) {
      expect(puzIds.has(`puz${i}`), `missing puz${i}`).toBe(true);
    }
    expect(puzzles).toHaveLength(70);

    const puz1 = puzzles.find((p) => p.id === 'puz1');
    expect(puz1?.question).toMatch(/мамы есть сын Максим/);
    expect(puz1?.options[puz1.correct]).toBe('Кто-то другой');
    expect(puz1?.question).not.toMatch(/овец/);
  });

  it('does not mix грядки and кусты in t54 and keeps realistic t98/t99', () => {
    const t54 = testQuestions.find((q) => q.id === 't54');
    expect(t54?.question).toMatch(/кустов/);
    expect(t54?.question).not.toMatch(/гряд/);

    const t98 = testQuestions.find((q) => q.id === 't98');
    expect(t98?.question).toMatch(/36 т/);
    expect(t98?.options[t98.correct]).toBe('4');
    expect(t98?.question).not.toMatch(/180 т|1536|3072/);

    const t99 = testQuestions.find((q) => q.id === 't99');
    expect(t99?.question).toMatch(/20 кг/);
    expect(t99?.options[t99.correct]).toBe('80');
  });

  it('still has puzzles in every category', () => {
    for (const cat of ['logic_riddle', 'number_puzzle', 'spatial', 'lateral', 'trick', 'visual', 'wits']) {
      expect(getPuzzlesByCategory(cat, 10, 5).length, cat).toBeGreaterThan(0);
    }
  });
});

describe('generated quest templates', () => {
  it('samples many generations: integer answers, no bad plurals, reduced fractions', () => {
    const seen = new Set<string>();
    const NEW_IDS = [
      'harvest_rest',
      'catch_up',
      'together_hauls',
      'meet_min',
      't4_trucks',
      't4_load_items',
      't1_l_ml',
      'right_angle_deg',
      'triangle_p',
      'cube_volume',
      'decimal_add_tenths',
      'mixed_wholes',
    ];

    for (const topic of ALL_TOPICS) {
      for (const tier of TIERS) {
        let measures: { nextKind: number } | null = { nextKind: 0 };
        for (let i = 0; i < SAMPLES; i++) {
          const generated = generateQuestionForTopic(
            topic,
            tier,
            THEMES[i % THEMES.length],
            null,
            null,
            measures
          );
          measures = generated.measures;
          const question = generated.question;
          seen.add(question.templateId);
          const label = `${topic} t${tier} ${question.templateId}`;
          expect(Number.isInteger(question.answer), `${label} ${question.text}`).toBe(true);
          expect(question.answer, label).toBeGreaterThanOrEqual(0);
          expect(Number.isFinite(question.answer), label).toBe(true);

          const blob = `${question.text} ${question.explanation} ${question.hints.join(' ')}`;
          expect(disagreement(blob), `${label}: ${disagreement(blob)} ← ${blob}`).toBeNull();

          if (question.templateId === 'harvest_rest') {
            expect(question.text).toMatch(/куст/);
            expect(question.text).not.toMatch(/гряд/);
          }
          if (question.templateId === 'catch_up') {
            expect(question.text).not.toMatch(/18 час/);
            expect(question.text).toMatch(/Пешеход|велосипедист/);
          }
          if (question.templateId === 'together_hauls') {
            const trips = [...question.text.matchAll(/за (\d+) рейс/g)].map((m) => Number(m[1]));
            expect(trips.length, question.text).toBeGreaterThanOrEqual(2);
            expect(trips[1], question.text).toBeGreaterThan(trips[0]);
            const cargo = Number(question.text.match(/(\d+) т кирпича/)?.[1]);
            expect(cargo, question.text).toBeLessThanOrEqual(80);
            expect(question.answer, question.text).toBeGreaterThan(0);
            expect(Number.isInteger(question.answer)).toBe(true);
          }
          if (question.templateId === 'meet_min') {
            const speeds = [...question.text.matchAll(/(\d+) м\/мин/g)].map((m) => Number(m[1]));
            for (const v of speeds) {
              expect(v, question.text).toBeGreaterThanOrEqual(40);
              expect(v, question.text).toBeLessThanOrEqual(100);
            }
          }

          if (!KEEP_WRITTEN_FRAC.has(question.templateId)) {
            const bad = unreducedFractions(question.text);
            expect(bad, `${label} unreduced in text «${question.text}»`).toEqual([]);
          }
        }
      }
    }

    for (const id of NEW_IDS) {
      expect(seen.has(id), `template ${id} never appeared in ${SAMPLES} samples/tier`).toBe(true);
    }
    for (const dropped of [
      't3_minute_from_12',
      't2_minute_hand_deg',
      't4_hour_hand_full',
      'circle_s',
      'trapezoid_s',
      'rhombus_s',
      'parallelogram_s',
      'mixed_sub_wholes',
      'decimal_hundredths_of',
    ]) {
      expect(seen.has(dropped), `dropped 5th-grade template ${dropped} should stay out`).toBe(false);
    }
  });
});
