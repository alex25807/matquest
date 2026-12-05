import { describe, expect, it } from 'vitest';
import { parseWholeAnswer } from './answerParse';

describe('parseWholeAnswer', () => {
  it('accepts a plain integer', () => {
    expect(parseWholeAnswer('16')).toBe(16);
    expect(parseWholeAnswer(' 16 ')).toBe(16);
  });

  it('accepts school units and spaces', () => {
    expect(parseWholeAnswer('16 м')).toBe(16);
    expect(parseWholeAnswer('16м')).toBe(16);
    expect(parseWholeAnswer('16 метров')).toBe(16);
    expect(parseWholeAnswer('16 км/ч')).toBe(16);
    expect(parseWholeAnswer('80 см²')).toBe(80);
  });

  it('rejects empty, mixed math, and non-integers', () => {
    expect(parseWholeAnswer('')).toBeNull();
    expect(parseWholeAnswer('16.5')).toBeNull();
    expect(parseWholeAnswer('16 + 1')).toBeNull();
    expect(parseWholeAnswer('шестнадцать')).toBeNull();
  });
});
