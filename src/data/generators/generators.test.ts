import { describe, expect, it } from 'vitest';
import { ALL_TOPICS, Theme, Tier } from '../../types';
import { generateQuestionForTopic } from './index';
import { nextSequentialPair } from './multiplication';

const THEMES: Theme[] = ['minecraft', 'space', 'spiderman', 'dragon'];
const TIERS: Tier[] = [1, 2, 3, 4];

describe('adaptive generators', () => {
  it('produce a finite integer answer for every topic and tier', () => {
    for (const topic of ALL_TOPICS) {
      for (const tier of TIERS) {
        let measures: { nextKind: number } | null = { nextKind: 0 };
        for (let i = 0; i < 20; i++) {
          const theme = THEMES[i % THEMES.length];
          const generated = generateQuestionForTopic(topic, tier, theme, null, null, measures);
          measures = generated.measures;
          const { question } = generated;
          expect(Number.isFinite(question.answer), `${topic} t${tier} answer`).toBe(true);
          expect(Number.isInteger(question.answer), `${topic} t${tier} must be a whole number`).toBe(true);
          expect(question.answer).toBeGreaterThanOrEqual(0);
          expect(question.text.trim().length).toBeGreaterThan(0);
          expect(question.explanation.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('walks an ordered times-table row and then marks the pass done', () => {
    let state = nextSequentialPair(null).state;
    const factor = state.factor;
    state = { factor, nextN: 2 };

    for (let n = 2; n <= 9; n++) {
      const pair = nextSequentialPair(state);
      expect(pair.a).toBe(factor);
      expect(pair.b).toBe(n);
      expect(pair.state.orderPassDone).toBeFalsy();
      state = pair.state;
    }

    expect(state.nextN).toBe(10);
    const wrapped = nextSequentialPair(state);
    expect(wrapped.b).toBe(2);
    expect(wrapped.state.orderPassDone).toBe(true);
  });

  it('does not ask a zero difference when comparing neighbouring products', () => {
    for (let i = 0; i < 80; i++) {
      const { question } = generateQuestionForTopic(
        'multiplication_table',
        4,
        'minecraft',
        'table_near',
        null,
        null
      );
      if (question.templateId !== 'table_compare') continue;
      expect(question.answer, question.text).toBeGreaterThan(0);
    }
  });
});
