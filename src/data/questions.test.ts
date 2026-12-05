import { describe, expect, it } from 'vitest';
import { figureQuestions, questQuestions, testQuestions } from './questions';

describe('question banks', () => {
  it('keeps composite house area consistent with the figure and the correct option', () => {
    const house = figureQuestions.find((q) => q.id === 'fig8');
    expect(house).toBeDefined();
    const data = house!.figureData ?? {};
    const area =
      Number(data.width) * Number(data.height) +
      (Number(data.width) * Number(data.triangleHeight)) / 2;
    expect(area).toBe(80);
    expect(house!.options[house!.correct]).toBe('80 см²');
    expect(house!.explanation).toMatch(/60/);
    expect(house!.explanation).toMatch(/80 см²/);
    expect(house!.explanation).not.toMatch(/Подождите/);
  });

  it('keeps diagnostic and leftover quest options aligned with the marked answer', () => {
    const banks = [
      ...testQuestions,
      ...figureQuestions,
      ...Object.values(questQuestions).flat(),
    ];
    for (const question of banks) {
      expect(question.correct).toBeGreaterThanOrEqual(0);
      expect(question.correct).toBeLessThan(question.options.length);
      expect(question.options[question.correct].trim().length).toBeGreaterThan(0);
    }
    const path = questQuestions[4].find((q) => q.id === 'q4_3');
    expect(path?.options.every((option) => option.includes('км'))).toBe(true);
  });
});
