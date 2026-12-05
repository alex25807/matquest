import { describe, expect, it } from 'vitest';
import { ALL_TOPICS } from '../types';
import { LESSON_GROUPS, lessons } from './lessons';

describe('practice lessons', () => {
  it('covers every quest topic once', () => {
    const ids = lessons.map((lesson) => lesson.id);
    expect([...ids].sort()).toEqual([...ALL_TOPICS].sort());
    expect(new Set(ids).size).toBe(ALL_TOPICS.length);
  });

  it('has a review text and a worked example for each topic', () => {
    for (const lesson of lessons) {
      expect(lesson.explanation.length).toBeGreaterThan(40);
      expect(lesson.example.prompt.length).toBeGreaterThan(5);
      expect(lesson.example.steps.length).toBeGreaterThan(0);
      expect(lesson.example.answer.length).toBeGreaterThan(0);
      expect(LESSON_GROUPS.some((group) => group.id === lesson.group)).toBe(true);
    }
  });
});
