import { escapeHtml } from '../utils.js';
import { createWidgetHeader } from './header.js';
import { buildMsnWeatherUrl, mapWmoCodeToRo } from '../weather-msn.js';
import {
  fetchWeatherForCity,
  getCachedWeatherForCity,
  getSelectedWeatherCity,
} from '../weather.js';

// -------------------- E. 5-DAY WEATHER FORECAST WIDGET (MSN WEATHER + FALLBACK) --------------------

export function buildForecastWidgetContent(widget, cardEl) {
  const cityObj = getSelectedWeatherCity();
  const msnUrl = buildMsnWeatherUrl(cityObj);

  const actionsFrag = document.createDocumentFragment();
  const cityBadge = document.createElement('span');
  cityBadge.className =
    'px-2 py-0.5 rounded-lg bg-sky-400/15 text-sky-300 text-[11px] font-medium';
  cityBadge.textContent = `📍 ${cityObj.name}`;
  actionsFrag.appendChild(cityBadge);

  const iconSvg = `
      <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
      </svg>
    `;

  const header = createWidgetHeader(
    widget,
    'bg-sky-400/15 text-sky-300 border-sky-400/25',
    iconSvg,
    actionsFrag
  );

  const listContainer = document.createElement('div');
  listContainer.className = 'flex-1 overflow-y-auto custom-scrollbar space-y-1.5 pr-1';

  const renderDays = (days) => {
    listContainer.innerHTML = '';
    days.forEach((d, idx) => {
      const row = document.createElement('div');
      row.className =
        'flex items-center justify-between gap-2 rounded-xl bg-white/[0.045] border border-white/10 px-3 py-2 text-xs';
      row.innerHTML = `
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="text-lg leading-none">${d.icon}</span>
            <div>
              <div class="font-medium text-white capitalize">${idx === 0 ? 'Today' : escapeHtml(d.dayName)}</div>
              <div class="text-[10px] text-white/50">${escapeHtml(d.desc)}</div>
            </div>
          </div>
          <div class="flex items-center gap-3 shrink-0">
            <span class="text-[10px] text-sky-300/85 font-mono" title="Chance of precipitation">💧 ${d.precip}%</span>
            <div class="font-mono text-xs">
              <span class="font-semibold text-white">${d.max}°</span>
              <span class="text-white/45 ml-1">${d.min}°</span>
            </div>
          </div>
        `;
      listContainer.appendChild(row);
    });
  };

  const footer = document.createElement('div');
  footer.className =
    'mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] text-white/45';

  const footerCityLabel = document.createElement('span');
  footerCityLabel.className = 'truncate';
  footerCityLabel.textContent = `5-day forecast (${cityObj.name})`;

  const sourceLink = document.createElement('a');
  sourceLink.href = msnUrl;
  sourceLink.target = '_blank';
  sourceLink.rel = 'noopener noreferrer';
  sourceLink.className =
    'text-sky-300/85 hover:text-sky-200 transition-colors shrink-0';
  sourceLink.textContent = 'MSN Weather ↗';

  footer.appendChild(footerCityLabel);
  footer.appendChild(sourceLink);

  const updateSourceLink = (data) => {
    sourceLink.textContent =
      data?.source === 'open-meteo'
        ? 'Open-Meteo (fallback) · MSN ↗'
        : 'MSN Weather ↗';
  };

  // Fallback preview data while loading or offline
  const fallbackDays = Array.from({ length: 5 }, (_, i) => {
    const dt = new Date();
    dt.setDate(dt.getDate() + i);
    const dayName = new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(dt);
    const mapped = mapWmoCodeToRo(i % 3 === 0 ? 0 : i % 2 === 0 ? 1 : 80);
    return {
      dayName,
      icon: mapped.icon,
      desc: mapped.desc,
      max: cityObj.mockTemp + (i % 3) - 1,
      min: cityObj.mockTemp - 7 + (i % 2),
      precip: i % 2 === 0 ? 10 : 35,
    };
  });

  const cached = getCachedWeatherForCity(cityObj);
  if (cached?.daily?.length) {
    renderDays(cached.daily);
    updateSourceLink(cached);
  } else {
    renderDays(fallbackDays);
    updateSourceLink(null);
    fetchWeatherForCity(cityObj)
      .then((data) => {
        if (!cardEl.isConnected || !data?.daily?.length) return;
        renderDays(data.daily);
        updateSourceLink(data);
      })
      .catch(() => {});
  }

  cardEl.appendChild(header);
  cardEl.appendChild(listContainer);
  cardEl.appendChild(footer);

  return header;
}
