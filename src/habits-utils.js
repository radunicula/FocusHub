const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function toLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLastNDays(n = 7, referenceDate = new Date()) {
  const out = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const dt = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() - i
    );
    out.push(toLocalDateKey(dt));
  }
  return out;
}

function addDaysToKey(dateKey, delta) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return toLocalDateKey(new Date(y, m - 1, d + delta));
}

export function calculateStreak(completedDates = [], todayKey = toLocalDateKey()) {
  const validSet = new Set(
    (Array.isArray(completedDates) ? completedDates : []).filter(
      (k) => typeof k === 'string' && DATE_KEY_RE.test(k)
    )
  );
  if (validSet.size === 0) return { current: 0, best: 0 };

  const sorted = [...validSet].sort();

  // Best consecutive run ever
  let best = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    if (addDaysToKey(sorted[i - 1], 1) === sorted[i]) {
      run += 1;
      if (run > best) best = run;
    } else {
      run = 1;
    }
  }

  // Current streak: counts backwards from today if checked, otherwise from yesterday
  let cursor = validSet.has(todayKey) ? todayKey : addDaysToKey(todayKey, -1);
  let current = 0;
  while (validSet.has(cursor)) {
    current += 1;
    cursor = addDaysToKey(cursor, -1);
  }

  return { current, best };
}

export function toggleHabitDate(completedDates = [], dateKey) {
  const validSet = new Set(
    (Array.isArray(completedDates) ? completedDates : []).filter(
      (k) => typeof k === 'string' && DATE_KEY_RE.test(k)
    )
  );
  if (validSet.has(dateKey)) {
    validSet.delete(dateKey);
  } else if (DATE_KEY_RE.test(dateKey)) {
    validSet.add(dateKey);
  }
  return [...validSet].sort();
}
