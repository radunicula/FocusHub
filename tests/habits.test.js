import { describe, it, expect } from 'vitest';
import {
  calculateStreak,
  getLastNDays,
  toLocalDateKey,
  toggleHabitDate,
} from '../src/habits-utils.js';

describe('habits-utils', () => {
  it('formats local date keys and last N days', () => {
    expect(toLocalDateKey(new Date(2026, 11, 3))).toBe('2026-12-03');
    const last3 = getLastNDays(3, new Date(2026, 11, 3));
    expect(last3).toEqual(['2026-12-01', '2026-12-02', '2026-12-03']);
  });

  it('calculates current and best streaks accurately', () => {
    expect(calculateStreak([], '2026-12-03')).toEqual({ current: 0, best: 0 });

    // Consecutive ending today
    expect(calculateStreak(['2026-12-01', '2026-12-02', '2026-12-03'], '2026-12-03')).toEqual({
      current: 3,
      best: 3,
    });

    // Consecutive ending yesterday (today not checked yet)
    expect(calculateStreak(['2026-12-01', '2026-12-02'], '2026-12-03')).toEqual({
      current: 2,
      best: 2,
    });

    // Broken gap with older best streak
    expect(
      calculateStreak(
        ['2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-12-03'],
        '2026-12-03'
      )
    ).toEqual({ current: 1, best: 4 });
  });

  it('toggles habit dates cleanly and sorts output', () => {
    let list = toggleHabitDate([], '2026-12-03');
    list = toggleHabitDate(list, '2026-12-01');
    expect(list).toEqual(['2026-12-01', '2026-12-03']);

    list = toggleHabitDate(list, '2026-12-01');
    expect(list).toEqual(['2026-12-03']);
  });
});
