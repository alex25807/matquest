import { describe, expect, it } from 'vitest';
import { N, formatFrac, gcd, reduceFrac, ruCount, ruPlural, timesRaz } from './common';

describe('ruPlural', () => {
  const pencil = N.pencil;

  it.each([
    [1, 'карандаш'],
    [21, 'карандаш'],
    [101, 'карандаш'],
    [2, 'карандаша'],
    [3, 'карандаша'],
    [4, 'карандаша'],
    [22, 'карандаша'],
    [23, 'карандаша'],
    [24, 'карандаша'],
    [33, 'карандаша'],
    [5, 'карандашей'],
    [11, 'карандашей'],
    [12, 'карандашей'],
    [13, 'карандашей'],
    [14, 'карандашей'],
    [25, 'карандашей'],
    [0, 'карандашей'],
  ])('%i → %s', (n, form) => {
    expect(ruPlural(n, pencil)).toBe(form);
  });

  it('covers the review examples', () => {
    expect(ruCount(33, N.pencil)).toBe('33 карандаша');
    expect(ruCount(3, N.shelf)).toBe('3 полки');
    expect(ruCount(4, N.pack)).toBe('4 пачки');
    expect(ruCount(5, N.notebook)).toBe('5 тетрадей');
    expect(ruCount(133, N.ruble)).toBe('133 рубля');
    expect(ruCount(24, N.appleTree)).toBe('24 яблони');
    expect(ruCount(22, N.page)).toBe('22 страницы');
    expect(ruCount(33, N.part)).toBe('33 детали');
  });

  it('pairs timesRaz with 2–4 vs 5+', () => {
    expect(timesRaz(2)).toBe('раза');
    expect(timesRaz(3)).toBe('раза');
    expect(timesRaz(4)).toBe('раза');
    expect(timesRaz(5)).toBe('раз');
    expect(timesRaz(12)).toBe('раз');
    expect(timesRaz(22)).toBe('раза');
  });
});

describe('fractions', () => {
  it('gcd and reduceFrac make 2/4 → 1/2', () => {
    expect(gcd(2, 4)).toBe(2);
    expect(reduceFrac(2, 4)).toEqual([1, 2]);
    expect(formatFrac(2, 4)).toBe('1/2');
    expect(formatFrac(2, 6)).toBe('1/3');
    expect(formatFrac(3, 6)).toBe('1/2');
    expect(formatFrac(14, 4)).toBe('7/2');
    expect(formatFrac(3, 8)).toBe('3/8');
  });
});
