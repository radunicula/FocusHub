import { getLocale, t } from './i18n.js';
import { saveState, state } from './state.js';
import { getISOWeekNumber } from './utils.js';
import { updateWorldClocksInDom } from './widgets/clocks.js';

// ==========================================================================
// 3. DIGITAL CLOCK (24H), DATE, WEEK NUMBER, AND GREETING
// ==========================================================================

const clockTimeEl = document.getElementById('clock-time');
const clockSecondsEl = document.getElementById('clock-seconds');
const clockDateEl = document.getElementById('clock-date');
const clockWeekEl = document.getElementById('clock-week');
const greetingTextEl = document.getElementById('greeting-text');
const userNameEl = document.getElementById('user-name');

export function updateClock() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');

  clockTimeEl.textContent = `${hours}:${minutes}`;
  clockSecondsEl.textContent = seconds;

  const dateFormatter = new Intl.DateTimeFormat(getLocale(), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  clockDateEl.textContent = dateFormatter.format(now);

  if (clockWeekEl) {
    const weekNo = getISOWeekNumber(now);
    clockWeekEl.textContent = t('clock.week', { n: weekNo });
  }

  const hr = now.getHours();
  if (hr >= 5 && hr < 12) {
    greetingTextEl.textContent = t('clock.morning');
  } else if (hr >= 12 && hr < 18) {
    greetingTextEl.textContent = t('clock.afternoon');
  } else {
    greetingTextEl.textContent = t('clock.evening');
  }

  updateWorldClocksInDom(now);
}

export function initGreetingAndFocus() {
  const defaultName = t('clock.defaultName');
  userNameEl.textContent = state.userName || defaultName;

  userNameEl.addEventListener('blur', () => {
    const cleaned = userNameEl.textContent.trim() || t('clock.defaultName');
    state.userName = cleaned;
    userNameEl.textContent = cleaned;
    saveState();
  });

  userNameEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      userNameEl.blur();
    }
  });
}
