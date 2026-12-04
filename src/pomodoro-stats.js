import { getLastNDays, toLocalDateKey } from './habits-utils.js';

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_HISTORY_DAYS = 30;

export function recordPomodoroSession(history = {}, dateKey = toLocalDateKey(), minutes = 25) {
  const next = {};
  if (history && typeof history === 'object' && !Array.isArray(history)) {
    for (const [k, v] of Object.entries(history)) {
      if (DATE_KEY_RE.test(k) && v && typeof v === 'object') {
        next[k] = {
          sessions: Number(v.sessions) || 0,
          minutes: Number(v.minutes) || 0,
        };
      }
    }
  }

  const prev = next[dateKey] || { sessions: 0, minutes: 0 };
  next[dateKey] = {
    sessions: prev.sessions + 1,
    minutes: prev.minutes + Math.max(1, Number(minutes) || 25),
  };

  const sortedKeys = Object.keys(next).sort();
  if (sortedKeys.length > MAX_HISTORY_DAYS) {
    const toDelete = sortedKeys.slice(0, sortedKeys.length - MAX_HISTORY_DAYS);
    for (const k of toDelete) {
      delete next[k];
    }
  }

  return next;
}

export function getPomodoroStats(history = {}, referenceDate = new Date(), locale = 'ro-RO') {
  const dayKeys = getLastNDays(7, referenceDate);
  const weekdayFmt = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });
  let maxSessions = 0;
  let weekSessions = 0;
  let weekMinutes = 0;

  const days = dayKeys.map((dateKey) => {
    const entry = history && typeof history === 'object' ? history[dateKey] : null;
    const sessions = Number(entry?.sessions) || 0;
    const minutes = Number(entry?.minutes) || 0;
    if (sessions > maxSessions) maxSessions = sessions;
    weekSessions += sessions;
    weekMinutes += minutes;

    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return {
      dateKey,
      label: weekdayFmt.format(dt),
      sessions,
      minutes,
    };
  });

  const todayEntry = days[days.length - 1] || { sessions: 0, minutes: 0 };

  return {
    days,
    maxSessions,
    todaySessions: todayEntry.sessions,
    todayMinutes: todayEntry.minutes,
    weekSessions,
    weekMinutes,
  };
}
