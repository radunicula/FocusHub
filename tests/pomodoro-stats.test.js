import { describe, it, expect } from 'vitest';
import { getPomodoroStats, recordPomodoroSession } from '../src/pomodoro-stats.js';

describe('pomodoro-stats', () => {
  it('records sessions per day and accumulates totals', () => {
    let history = {};
    history = recordPomodoroSession(history, '2026-12-02', 25);
    history = recordPomodoroSession(history, '2026-12-03', 25);
    history = recordPomodoroSession(history, '2026-12-03', 30);

    const stats = getPomodoroStats(history, new Date(2026, 11, 3), 'en-US');
    expect(stats.days).toHaveLength(7);
    expect(stats.todaySessions).toBe(2);
    expect(stats.todayMinutes).toBe(55);
    expect(stats.weekSessions).toBe(3);
    expect(stats.weekMinutes).toBe(80);
    expect(stats.maxSessions).toBe(2);
  });

  it('prunes entries older than 30 days', () => {
    let history = {};
    for (let day = 1; day <= 35; day += 1) {
      const m = day <= 30 ? '11' : '12';
      const d = String(day <= 30 ? day : day - 30).padStart(2, '0');
      history = recordPomodoroSession(history, `2026-${m}-${d}`, 25);
    }

    expect(Object.keys(history)).toHaveLength(30);
    expect(history['2026-11-01']).toBeUndefined();
    expect(history['2026-12-05']).toEqual({ sessions: 1, minutes: 25 });
  });
});
