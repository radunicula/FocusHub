export const DEFAULT_MSN_WEATHER_API_KEY = 'j5i4gDqHL6nGYwx5wi5kRhXjtf2c5qgFX9fzfk0TOo';

function toBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function buildMsnOverviewApiUrl(cityObj, days = 5) {
  const url = new URL('https://api.msn.com/weather/overview');
  url.searchParams.set('apikey', DEFAULT_MSN_WEATHER_API_KEY);
  url.searchParams.set('ocid', 'msftweather');
  url.searchParams.set('cm', 'en-us');
  url.searchParams.set('lat', Number(cityObj?.lat ?? 45.7974).toFixed(4));
  url.searchParams.set('lon', Number(cityObj?.lon ?? 24.1519).toFixed(4));
  url.searchParams.set('units', 'C');
  url.searchParams.set('days', String(days));
  url.searchParams.set('wrapodata', 'false');
  return url.toString();
}

export function buildMsnWeatherUrl(cityObj) {
  const name = cityObj?.name || 'Sibiu';
  const country = cityObj?.country || 'Romania';
  const payload = JSON.stringify({
    l: name,
    r: cityObj?.region || name,
    c: country,
    i: cityObj?.countryCode || 'RO',
    t: 102,
    g: 'en-us',
    x: String(cityObj?.lon ?? 24.1519),
    y: String(cityObj?.lat ?? 45.7974),
  });
  const loc = toBase64Utf8(payload);
  const slug = `${name},${country}`.replace(/\s+/g, '-');
  return `https://www.msn.com/en-us/weather/forecast/in-${slug}?loc=${encodeURIComponent(loc)}&weadegreetype=C`;
}

export function mapWmoCodeToRo(code) {
  if (code === 0) return { desc: 'Clear', icon: '☀️' };
  if (code === 1 || code === 2) return { desc: 'Partly cloudy', icon: '⛅' };
  if (code === 3) return { desc: 'Overcast', icon: '☁️' };
  if (code >= 45 && code <= 48) return { desc: 'Fog', icon: '🌫️' };
  if (code >= 51 && code <= 67) return { desc: 'Light rain', icon: '🌧️' };
  if (code >= 71 && code <= 77) return { desc: 'Snowfall', icon: '❄️' };
  if (code >= 80 && code <= 82) return { desc: 'Averse', icon: '🌦️' };
  if (code >= 95) return { desc: 'Thunderstorm', icon: '⛈️' };
  return { desc: 'Variabil', icon: '🌤️' };
}

function mapCaptionToEmoji(caption) {
  const text = String(caption || '');
  if (/thunder|storm|lightning/i.test(text)) return '⛈️';
  if (/sleet|rain and snow|wintry|freezing/i.test(text)) return '🌨️';
  if (/snow|flurr|blizzard|ice/i.test(text)) return '❄️';
  if (/fog|mist|haze|smoke/i.test(text)) return '🌫️';
  if (/shower/i.test(text)) return '🌦️';
  if (/rain|drizzle/i.test(text)) return '🌧️';
  if (/overcast|cloudy/i.test(text)) return '☁️';
  if (/partly|mostly sunny|mostly clear/i.test(text)) return '⛅';
  if (/clear|sunny/i.test(text)) return '☀️';
  return '🌤️';
}

export function mapMsnSymbolToEmoji(symbol, caption = '') {
  const match = String(symbol || '')
    .trim()
    .match(/^([dn])(\d)(\d)(\d)/i);
  if (match) {
    const isNight = match[1].toLowerCase() === 'n';
    const cloud = Number(match[2]);
    const precipRate = Number(match[3]);
    const precipType = Number(match[4]);

    if (precipRate === 4 || /thunder|storm|lightning/i.test(caption)) {
      return '⛈️';
    }
    if (precipRate > 0) {
      if (precipType === 2) return '❄️';
      if (precipType === 1) return '🌨️';
      return cloud <= 2 && !isNight ? '🌦️' : '🌧️';
    }
    if (cloud === 6) return '🌫️';
    if (cloud === 0) return isNight ? '🌙' : '☀️';
    if (cloud === 1 || cloud === 5) return isNight ? '🌙' : '🌤️';
    if (cloud === 2) return isNight ? '☁️' : '⛅';
    if (cloud === 3) return isNight ? '☁️' : '🌥️';
    if (cloud === 4) return '☁️';
  }
  return mapCaptionToEmoji(caption);
}

export function formatForecastDayName(isoDate) {
  const datePart = String(isoDate || '').slice(0, 10);
  if (!datePart) return String(isoDate || '');
  const dt = new Date(`${datePart}T12:00:00`);
  if (Number.isNaN(dt.getTime())) return String(isoDate || '');
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(dt);
}

export function parseMsnWeatherPayload(raw, cityObj) {
  if (!raw || typeof raw !== 'object') return null;

  // 1. Normalized Worker payload
  if (raw.current && raw.current.temp != null && Number.isFinite(Number(raw.current.temp))) {
    const curDesc = String(raw.current.description || 'Variable');
    const current = {
      temp: Math.round(Number(raw.current.temp)),
      windSpeed: Math.round(Number(raw.current.windSpeed ?? 0)),
      desc: curDesc,
      icon: mapMsnSymbolToEmoji(raw.current.symbol, curDesc),
    };

    const dailyList = Array.isArray(raw.daily) ? raw.daily : [];
    const daily = dailyList.slice(0, 5).map((d) => {
      const desc = String(d?.description || 'Variable');
      const symbol = String(d?.symbol || '');
      return {
        dayName: formatForecastDayName(d?.date || ''),
        icon: mapMsnSymbolToEmoji(symbol, desc),
        desc,
        max:
          d?.max != null && Number.isFinite(Number(d.max))
            ? Math.round(Number(d.max))
            : (cityObj?.mockTemp ?? 0),
        min:
          d?.min != null && Number.isFinite(Number(d.min))
            ? Math.round(Number(d.min))
            : (cityObj?.mockTemp ?? 0) - 6,
        precip:
          d?.precip != null && Number.isFinite(Number(d.precip)) ? Math.round(Number(d.precip)) : 0,
      };
    });

    return {
      source: 'msn',
      sourceLabel: 'MSN Weather',
      current,
      daily,
    };
  }

  // 2. Raw MSN overview payload
  const entry = raw?.responses?.[0] || raw?.value?.[0]?.responses?.[0];
  const weather = entry?.weather?.[0];
  const cur = weather?.current;
  if (!cur || cur.temp == null || !Number.isFinite(Number(cur.temp))) {
    return null;
  }

  const curDesc = String(cur.cap || cur.pvdrCap || cur.capAbbr || 'Variable');
  const current = {
    temp: Math.round(Number(cur.temp)),
    windSpeed: Math.round(Number(cur.windSpd ?? 0)),
    desc: curDesc,
    icon: mapMsnSymbolToEmoji(cur.symbol, curDesc),
  };

  const rawDays = Array.isArray(weather?.forecast?.days) ? weather.forecast.days : [];
  const daily = rawDays.slice(0, 5).map((item) => {
    const d = item?.daily || {};
    const desc = String(d.day?.cap || d.pvdrCap || d.cap || 'Variable');
    const symbol = String(d.symbol || d.day?.symbol || '');
    return {
      dayName: formatForecastDayName(d.valid || ''),
      icon: mapMsnSymbolToEmoji(symbol, desc),
      desc,
      max:
        d.tempHi != null && Number.isFinite(Number(d.tempHi))
          ? Math.round(Number(d.tempHi))
          : (cityObj?.mockTemp ?? 0),
      min:
        d.tempLo != null && Number.isFinite(Number(d.tempLo))
          ? Math.round(Number(d.tempLo))
          : (cityObj?.mockTemp ?? 0) - 6,
      precip:
        d.precip != null && Number.isFinite(Number(d.precip)) ? Math.round(Number(d.precip)) : 0,
    };
  });

  return {
    source: 'msn',
    sourceLabel: 'MSN Weather',
    current,
    daily,
  };
}

export function parseOpenMeteoPayload(data, cityObj) {
  if (!data || typeof data !== 'object') return null;
  const hasCurrent = Boolean(data.current_weather && data.current_weather.temperature != null);
  const hasDaily = Boolean(Array.isArray(data.daily?.time) && data.daily.time.length > 0);
  if (!hasCurrent && !hasDaily) return null;

  let current;
  if (hasCurrent) {
    const mapped = mapWmoCodeToRo(data.current_weather.weathercode);
    current = {
      temp: Math.round(Number(data.current_weather.temperature)),
      windSpeed: Math.round(Number(data.current_weather.windspeed ?? 0)),
      desc: mapped.desc,
      icon: mapped.icon,
    };
  } else {
    current = {
      temp: cityObj?.mockTemp ?? 0,
      windSpeed: cityObj?.mockWind ?? 0,
      desc: cityObj?.mockDesc || 'Clear',
      icon: cityObj?.mockIcon || '☀️',
    };
  }

  const daily = hasDaily
    ? data.daily.time.slice(0, 5).map((isoDate, idx) => {
        const mapped = mapWmoCodeToRo(data.daily.weathercode?.[idx] ?? 0);
        return {
          dayName: formatForecastDayName(isoDate),
          icon: mapped.icon,
          desc: mapped.desc,
          max: Math.round(Number(data.daily.temperature_2m_max?.[idx] ?? cityObj?.mockTemp ?? 0)),
          min: Math.round(
            Number(data.daily.temperature_2m_min?.[idx] ?? (cityObj?.mockTemp ?? 0) - 6)
          ),
          precip: Math.round(Number(data.daily.precipitation_probability_max?.[idx] ?? 0)),
        };
      })
    : [];

  return {
    source: 'open-meteo',
    sourceLabel: 'Open-Meteo (fallback)',
    current,
    daily,
  };
}
