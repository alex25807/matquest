import { describe, expect, it } from 'vitest';
import { getPuzzlesByCategory, puzzles } from './puzzles';

const LEAK_IN_OPTION = /[✓✔]|— нет|нет\)/i;

describe('puzzles bank', () => {
  it('has exactly one valid correct option for every puzzle', () => {
    expect(puzzles.length).toBeGreaterThan(0);

    for (const puzzle of puzzles) {
      expect(puzzle.options.length).toBeGreaterThanOrEqual(2);
      expect(Number.isInteger(puzzle.correct)).toBe(true);
      expect(puzzle.correct).toBeGreaterThanOrEqual(0);
      expect(puzzle.correct).toBeLessThan(puzzle.options.length);

      const unique = new Set(puzzle.options);
      expect(unique.size, `${puzzle.id} has duplicate options`).toBe(puzzle.options.length);

      for (const option of puzzle.options) {
        expect(option.trim().length, `${puzzle.id} has an empty option`).toBeGreaterThan(0);
        expect(option, `${puzzle.id} leaks the answer in an option`).not.toMatch(LEAK_IN_OPTION);
      }

      expect(puzzle.explanation.trim().length, `${puzzle.id} needs an explanation`).toBeGreaterThan(0);
    }
  });

  it('marks banana puzzle answer as 2 with one explanation', () => {
    const banana = puzzles.find((p) => p.id === 'puz30');
    expect(banana).toBeDefined();
    expect(banana!.options[banana!.correct]).toBe('2');
    expect(banana!.explanation).toMatch(/2 банана/);
    expect(banana!.explanation).not.toMatch(/Ой, подожди/);
  });

  it('keeps the third-child puzzle consistent', () => {
    const third = puzzles.find((p) => p.id === 'puz1');
    expect(third).toBeDefined();
    expect(third!.options[third!.correct]).toBe('Кто-то другой');
    expect(third!.explanation).not.toMatch(/сама мама/);
  });

  it('picks puzzles only from the chosen category', () => {
    const picked = getPuzzlesByCategory('trick', 5, 5);
    expect(picked.length).toBeGreaterThan(0);
    expect(picked.every((p) => p.topic === 'trick')).toBe(true);
  });
});
