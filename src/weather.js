import { DEFAULT_MSN_WEATHER_PROXY_URL, WEATHER_CITIES } from './constants.js';
import { saveState, state } from './state.js';
import { isSafeLinkUrl, showToast } from './utils.js';
import {
  buildMsnOverviewApiUrl,
  buildMsnWeatherUrl,
  mapMsnSymbolToEmoji,
  mapWmoCodeToRo,
  parseMsnWeatherPayload,
  parseOpenMeteoPayload,
} from './weather-msn.js';
import { renderAllWidgets } from './widgets/manager.js';

// ==========================================================================
// 9. WIDGET VREME (MSN WEATHER VIA PROXY + OPEN-METEO & OFFLINE FALLBACK)
// ==========================================================================

export { buildMsnWeatherUrl, mapMsnSymbolToEmoji, mapWmoCodeToRo };

const WEATHER_CACHE_TTL_MS = 5 * 60 * 1000;
const WEATHER_PROXY_ERROR_TTL_MS = 30 * 1000;
const FETCH_TIMEOUT_MS = 8000;

const weatherIconEl = document.getElementById('weather-icon');
const weatherTempEl = document.getElementById('weather-temp');
const weatherDescEl = document.getElementById('weather-desc');
const weatherCityEl = document.getElementById('weather-city');
const weatherWindEl = document.getElementById('weather-wind');
const weatherMsnIconLink = document.getElementById('weather-msn-icon-link');
const weatherMsnLink = document.getElementById('weather-msn-link');
const weatherPopoverMsnLink = document.getElementById('weather-popover-msn-link');
const weatherCityBtn = document.getElementById('weather-city-btn');
const weatherCityPopover = document.getElementById('weather-city-popover');
const weatherCityList = document.getElementById('weather-city-list');
const weatherProxyUrlInput = document.getElementById('weather-proxy-url-input');
const weatherProxySaveBtn = document.getElementById('weather-proxy-save-btn');
const weatherProxyConfigEl = document.getElementById('weather-proxy-config');
const weatherSourceStatusEl = document.getElementById('weather-source-status');

const weatherCache = new Map();
const inFlightRequests = new Map();
let weatherRequestToken = 0;

export function getSelectedWeatherCity() {
  return WEATHER_CITIES.find((c) => c.name === state.weatherCity) || WEATHER_CITIES[0];
}

export function getActiveWeatherProxyUrl() {
  const raw =
    typeof state.weatherProxyUrl === 'string' && state.weatherProxyUrl.trim()
      ? state.weatherProxyUrl.trim()
      : String(DEFAULT_MSN_WEATHER_PROXY_URL || '').trim();
  return raw && isSafeLinkUrl(raw) ? raw : '';
}

export function isExtensionContext() {
  return (
    typeof window !== 'undefined' &&
    (window.location.protocol === 'chrome-extension:' ||
      window.location.protocol === 'moz-extension:')
  );
}

export function clearWeatherCache() {
  weatherCache.clear();
  inFlightRequests.clear();
}

function getCacheKey(cityObj) {
  return `${cityObj.name}|${isExtensionContext() ? 'ext' : 'web'}|${getActiveWeatherProxyUrl()}`;
}

export function getCachedWeatherForCity(cityObj) {
  const key = getCacheKey(cityObj);
  const entry = weatherCache.get(key);
  if (!entry) return null;
  if (Date.now() >= entry.expiresAt) {
    weatherCache.delete(key);
    return null;
  }
  return entry.data;
}

async function fetchJsonWithTimeout(url, timeoutMs = FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) return null;
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchWeatherForCity(cityObj) {
  const cached = getCachedWeatherForCity(cityObj);
  if (cached) return cached;

  const inExtension = isExtensionContext();
  const proxyUrl = getActiveWeatherProxyUrl();
  const cacheKey = getCacheKey(cityObj);

  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey);
  }

  const requestPromise = (async () => {
    let proxyFailed = false;

    if (proxyUrl) {
      try {
        const target = new URL(proxyUrl);
        target.searchParams.set('lat', String(cityObj.lat));
        target.searchParams.set('lon', String(cityObj.lon));
        target.searchParams.set('units', 'C');
        target.searchParams.set('days', '5');

        const json = await fetchJsonWithTimeout(target.toString());
        const parsed = parseMsnWeatherPayload(json, cityObj);
        if (parsed) {
          weatherCache.set(cacheKey, {
            expiresAt: Date.now() + WEATHER_CACHE_TTL_MS,
            data: parsed,
          });
          return parsed;
        }
        proxyFailed = true;
      } catch {
        proxyFailed = true;
      }
    } else if (inExtension) {
      try {
        const json = await fetchJsonWithTimeout(buildMsnOverviewApiUrl(cityObj, 5));
        const parsed = parseMsnWeatherPayload(json, cityObj);
        if (parsed) {
          const result = { ...parsed, directMsn: true };
          weatherCache.set(cacheKey, {
            expiresAt: Date.now() + WEATHER_CACHE_TTL_MS,
            data: result,
          });
          return result;
        }
      } catch {
        // Fall through to Open-Meteo fallback
      }
    }

    try {
      const openMeteoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${cityObj.lat}&longitude=${cityObj.lon}&current_weather=true&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=5`;
      const json = await fetchJsonWithTimeout(openMeteoUrl);
      const parsed = parseOpenMeteoPayload(json, cityObj);
      if (parsed) {
        const result = { ...parsed, proxyError: proxyFailed };
        const ttl = proxyFailed ? WEATHER_PROXY_ERROR_TTL_MS : WEATHER_CACHE_TTL_MS;
        weatherCache.set(cacheKey, {
          expiresAt: Date.now() + ttl,
          data: result,
        });
        return result;
      }
    } catch {
      // Keep returning null so caller keeps offline preview
    }

    return null;
  })().finally(() => {
    inFlightRequests.delete(cacheKey);
  });

  inFlightRequests.set(cacheKey, requestPromise);
  return requestPromise;
}

function getSourceStatusText(data) {
  if (data?.source === 'msn') {
    return data.directMsn ? 'Source: MSN Weather (direct)' : 'Source: MSN Weather';
  }
  if (data?.proxyError) return 'MSN proxy unreachable · Open-Meteo';
  if (data) {
    return isExtensionContext()
      ? 'Source: Open-Meteo (fallback)'
      : 'Source: Open-Meteo (set Worker URL)';
  }
  return 'Offline (local preview)';
}

function renderCornerWeather(current, cityObj, data) {
  if (weatherCityEl) weatherCityEl.textContent = cityObj.name;
  if (weatherTempEl) weatherTempEl.textContent = `${current.temp}°C`;
  if (weatherDescEl) weatherDescEl.textContent = current.desc;
  if (weatherWindEl) weatherWindEl.textContent = `${current.windSpeed} km/h`;
  if (weatherIconEl) weatherIconEl.textContent = current.icon;
  if (weatherSourceStatusEl) {
    weatherSourceStatusEl.textContent = getSourceStatusText(data);
  }
}

export async function updateWeather() {
  weatherRequestToken += 1;
  const token = weatherRequestToken;

  const cityObj = getSelectedWeatherCity();
  const msnUrl = buildMsnWeatherUrl(cityObj);

  if (weatherMsnIconLink) weatherMsnIconLink.href = msnUrl;
  if (weatherMsnLink) weatherMsnLink.href = msnUrl;
  if (weatherPopoverMsnLink) weatherPopoverMsnLink.href = msnUrl;

  if (weatherProxyUrlInput && document.activeElement !== weatherProxyUrlInput) {
    weatherProxyUrlInput.value = state.weatherProxyUrl || '';
  }

  if (weatherCityList) {
    weatherCityList.querySelectorAll('button[data-city]').forEach((btn) => {
      const isSelected = btn.dataset.city === cityObj.name;
      btn.className = isSelected
        ? 'px-2.5 py-1.5 rounded-xl text-left bg-accent-500/20 text-accent-300 font-semibold transition-colors'
        : 'px-2.5 py-1.5 rounded-xl text-left text-white/80 hover:text-white hover:bg-white/15 transition-colors';
    });
  }

  const cached = getCachedWeatherForCity(cityObj);
  if (cached?.current) {
    renderCornerWeather(cached.current, cityObj, cached);
  } else {
    renderCornerWeather(
      {
        temp: cityObj.mockTemp,
        desc: cityObj.mockDesc,
        windSpeed: cityObj.mockWind,
        icon: cityObj.mockIcon,
      },
      cityObj,
      null
    );
  }

  const data = await fetchWeatherForCity(cityObj);
  if (token !== weatherRequestToken) return;

  if (data?.current) {
    renderCornerWeather(data.current, cityObj, data);
  } else if (weatherSourceStatusEl) {
    weatherSourceStatusEl.textContent = getSourceStatusText(null);
  }
}

export function initWeatherWidget() {
  if (isExtensionContext() && weatherProxyConfigEl) {
    weatherProxyConfigEl.classList.add('hidden');
  }

  if (weatherCityList) {
    weatherCityList.innerHTML = '';
    WEATHER_CITIES.forEach((city) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.city = city.name;
      btn.textContent = city.name;
      btn.className =
        'px-2.5 py-1.5 rounded-xl text-left text-white/80 hover:text-white hover:bg-white/15 transition-colors';
      btn.addEventListener('click', () => {
        state.weatherCity = city.name;
        saveState();
        weatherCityPopover?.classList.add('hidden');
        updateWeather();
        renderAllWidgets();
      });
      weatherCityList.appendChild(btn);
    });
  }

  const saveProxyUrl = () => {
    if (!weatherProxyUrlInput) return;
    const trimmed = weatherProxyUrlInput.value.trim();
    if (trimmed && !isSafeLinkUrl(trimmed)) {
      showToast('⚠️ Enter a valid https:// Cloudflare Worker URL');
      return;
    }
    state.weatherProxyUrl = trimmed;
    saveState();
    clearWeatherCache();
    showToast(
      trimmed
        ? '✓ MSN Weather proxy URL saved'
        : '✓ MSN Weather proxy URL cleared (using Open-Meteo fallback)'
    );
    updateWeather();
    renderAllWidgets();
  };

  if (weatherProxySaveBtn) {
    weatherProxySaveBtn.addEventListener('click', saveProxyUrl);
  }

  if (weatherProxyUrlInput) {
    weatherProxyUrlInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        saveProxyUrl();
      }
    });
  }

  if (weatherCityBtn && weatherCityPopover) {
    weatherCityBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      weatherCityPopover.classList.toggle('hidden');
    });

    document.addEventListener('click', (e) => {
      if (
        !weatherCityPopover.contains(e.target) &&
        !weatherCityBtn.contains(e.target)
      ) {
        weatherCityPopover.classList.add('hidden');
      }
    });
  }

  updateWeather();
}
