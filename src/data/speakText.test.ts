import { describe, expect, it } from 'vitest';
import { toSpokenRussian } from './speakText';

describe('toSpokenRussian', () => {
  it('strips emoji and markup', () => {
    expect(toSpokenRussian('🧠 **Верно!** ✨')).toBe('Верно.');
  });

  it('reads math signs in Russian', () => {
    expect(toSpokenRussian('7 × 8 = 56')).toBe('7 умножить на 8 равно 56');
    expect(toSpokenRussian('36 : 4')).toBe('36 разделить на 4');
    expect(toSpokenRussian('80 км/ч')).toContain('километров в час');
  });

  it('keeps clock time like 3:15', () => {
    expect(toSpokenRussian('На часах 3:15')).toContain('3:15');
  });
});
