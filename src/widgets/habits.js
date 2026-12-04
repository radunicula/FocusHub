import { calculateStreak, getLastNDays, toLocalDateKey, toggleHabitDate } from '../habits-utils.js';
import { getLocale, t } from '../i18n.js';
import { pushUndoState, saveState } from '../state.js';
import { escapeHtml } from '../utils.js';
import { createWidgetHeader } from './header.js';
import { renderAllWidgets } from './manager.js';

// -------------------- WIDGET 11: HABIT TRACKER --------------------
export function buildHabitsWidgetContent(widget, cardEl) {
  if (!widget.data) widget.data = { items: [] };
  if (!Array.isArray(widget.data.items)) widget.data.items = [];

  const addBtn = document.createElement('button');
  addBtn.type = 'button';
  addBtn.className =
    'px-2 py-0.5 rounded-lg text-[11px] font-medium bg-accent-500/20 text-accent-300 hover:bg-accent-500/30 border border-accent-400/25 transition-colors';
  addBtn.textContent = '+';
  addBtn.title = t('habits.addTitle');

  const actionsFrag = document.createDocumentFragment();
  actionsFrag.appendChild(addBtn);

  const header = createWidgetHeader(
    widget,
    'bg-amber-400/20 text-amber-300',
    `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>`,
    actionsFrag
  );

  // Inline add form
  const form = document.createElement('form');
  form.className =
    'hidden mb-2.5 p-2 rounded-xl bg-black/25 border border-white/10 flex flex-wrap gap-1.5 items-center';
  form.innerHTML = `
      <input
        type="text"
        name="icon"
        value="🔥"
        maxlength="4"
        class="w-10 text-center rounded-lg bg-white/10 border border-white/15 px-1.5 py-1 text-xs text-white focus:border-accent-400 focus:outline-hidden select-text"
      />
      <input
        type="text"
        name="name"
        required
        maxlength="40"
        placeholder="${escapeHtml(t('habits.addPlaceholder'))}"
        class="flex-1 min-w-0 rounded-lg bg-white/10 border border-white/15 px-2.5 py-1 text-xs text-white placeholder-white/40 focus:border-accent-400 focus:outline-hidden select-text"
      />
      <button type="submit" class="rounded-lg bg-accent-500 hover:bg-accent-400 px-2.5 py-1 text-xs font-semibold text-slate-950">${escapeHtml(
        t('habits.addBtn')
      )}</button>
      <button type="button" data-cancel-hb class="rounded-lg px-2 py-1 text-xs text-white/60 hover:text-white hover:bg-white/10">${escapeHtml(
        t('habits.cancelBtn')
      )}</button>
    `;

  addBtn.addEventListener('click', () => {
    form.classList.toggle('hidden');
    if (!form.classList.contains('hidden')) {
      form.querySelector('input[name="name"]').focus();
    }
  });

  form.querySelector('[data-cancel-hb]').addEventListener('click', () => {
    form.classList.add('hidden');
    form.reset();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const icon = (form.querySelector('input[name="icon"]').value || '🔥').trim() || '🔥';
    const name = form.querySelector('input[name="name"]').value.trim();
    if (!name) return;

    widget.data.items.push({
      id: `hb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      icon,
      name,
      completedDates: [],
    });
    saveState();
    renderAllWidgets();
  });

  const days = getLastNDays(7);
  const todayKey = toLocalDateKey();
  const locale = getLocale();
  const weekdayFmt = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });

  // 7-day header strip
  const dayHeader = document.createElement('div');
  dayHeader.className = 'grid grid-cols-[1fr_auto] items-center gap-2 px-2 pb-1.5 text-[10px]';
  const spacer = document.createElement('span');
  spacer.className = 'text-white/40 uppercase tracking-wider font-semibold';
  spacer.textContent = '';
  const dayLabels = document.createElement('div');
  dayLabels.className = 'grid grid-cols-7 gap-1 w-[136px] text-center font-mono';
  days.forEach((key) => {
    const [y, m, d] = key.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const cell = document.createElement('div');
    const isToday = key === todayKey;
    cell.className = isToday ? 'text-accent-300 font-bold' : 'text-white/45';
    cell.title = key;
    cell.innerHTML = `<div>${escapeHtml(weekdayFmt.format(dt))}</div><div>${d}</div>`;
    dayLabels.appendChild(cell);
  });
  dayHeader.appendChild(spacer);
  dayHeader.appendChild(dayLabels);

  const listEl = document.createElement('div');
  listEl.className = 'flex-1 overflow-y-auto custom-scrollbar space-y-1.5 pr-1';

  const items = widget.data.items;
  let todayDone = 0;
  let maxBest = 0;

  if (items.length === 0) {
    const empty = document.createElement('div');
    empty.className =
      'py-8 text-center text-xs text-white/45 border border-dashed border-white/10 rounded-xl';
    empty.textContent = t('habits.empty');
    listEl.appendChild(empty);
  } else {
    items.forEach((hb) => {
      const completed = Array.isArray(hb.completedDates) ? hb.completedDates : [];
      if (completed.includes(todayKey)) todayDone += 1;
      const { current, best } = calculateStreak(completed, todayKey);
      if (best > maxBest) maxBest = best;

      const row = document.createElement('div');
      row.className =
        'group flex items-center justify-between gap-2 rounded-xl bg-white/4.5 border border-white/10 px-2.5 py-1.5';

      const left = document.createElement('div');
      left.className = 'min-w-0 flex-1 flex items-center gap-1.5';
      left.innerHTML = `
          <span class="text-sm shrink-0">${escapeHtml(hb.icon || '🔥')}</span>
          <span class="text-xs font-medium text-white truncate">${escapeHtml(hb.name)}</span>
          ${
            current > 0
              ? `<span class="shrink-0 font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-200 border border-amber-400/30">🔥${current}</span>`
              : ''
          }
        `;

      const right = document.createElement('div');
      right.className = 'flex items-center gap-1 shrink-0';

      const grid = document.createElement('div');
      grid.className = 'grid grid-cols-7 gap-1 w-[136px]';
      days.forEach((key) => {
        const done = completed.includes(key);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.title = key;
        btn.className = `h-4 w-4 rounded-sm border transition-colors ${
          done
            ? 'bg-accent-500 border-accent-400 text-slate-950 font-bold'
            : 'bg-white/5 border-white/15 hover:bg-white/15'
        }`;
        btn.textContent = done ? '✓' : '';
        btn.style.fontSize = '9px';
        btn.style.lineHeight = '14px';
        btn.addEventListener('click', () => {
          hb.completedDates = toggleHabitDate(completed, key);
          saveState();
          renderAllWidgets();
        });
        grid.appendChild(btn);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className =
        'opacity-0 group-hover:opacity-100 p-0.5 rounded-sm text-white/40 hover:text-rose-300 transition-opacity';
      delBtn.title = t('habits.deleteTitle');
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', () => {
        pushUndoState(hb.name);
        widget.data.items = items.filter((item) => item.id !== hb.id);
        saveState();
        renderAllWidgets();
      });

      right.appendChild(grid);
      right.appendChild(delBtn);

      row.appendChild(left);
      row.appendChild(right);
      listEl.appendChild(row);
    });
  }

  const footer = document.createElement('div');
  footer.className =
    'mt-2 pt-2 border-t border-white/10 text-[11px] text-white/45 flex items-center justify-between';
  footer.textContent = t('habits.footer', {
    done: todayDone,
    total: items.length,
    best: maxBest,
  });

  cardEl.appendChild(header);
  cardEl.appendChild(form);
  cardEl.appendChild(dayHeader);
  cardEl.appendChild(listEl);
  cardEl.appendChild(footer);

  return header;
}
