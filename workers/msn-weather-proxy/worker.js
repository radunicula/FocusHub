const DEFAULT_MSN_API_KEY = 'j5i4gDqHL6nGYwx5wi5kRhXjtf2c5qgFX9fzfk0TOo';
const CACHE_TTL_SECONDS = 300;
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });
}

function parseCoordinate(rawValue, min, max) {
  if (rawValue == null || rawValue.trim() === '') return null;
  const parsed = Number(rawValue);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return null;
  return parsed;
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (request.method !== 'GET') {
      return jsonResponse({ error: 'Method not allowed' }, 405);
    }

    const url = new URL(request.url);
    const lat = parseCoordinate(url.searchParams.get('lat'), -90, 90);
    const lon = parseCoordinate(url.searchParams.get('lon'), -180, 180);

    if (lat === null || lon === null) {
      return jsonResponse(
        { error: 'Invalid or missing lat/lon query parameters.' },
        400
      );
    }

    const units = url.searchParams.get('units') === 'F' ? 'F' : 'C';
    const rawDays = Number.parseInt(url.searchParams.get('days') || '5', 10);
    const days = Number.isFinite(rawDays) ? Math.min(10, Math.max(1, rawDays)) : 5;

    const upstreamUrl = new URL('https://api.msn.com/weather/overview');
    upstreamUrl.searchParams.set('apikey', env?.MSN_API_KEY || DEFAULT_MSN_API_KEY);
    upstreamUrl.searchParams.set('ocid', 'msftweather');
    upstreamUrl.searchParams.set('cm', 'en-us');
    upstreamUrl.searchParams.set('lat', lat.toFixed(4));
    upstreamUrl.searchParams.set('lon', lon.toFixed(4));
    upstreamUrl.searchParams.set('units', units);
    upstreamUrl.searchParams.set('days', String(days));
    upstreamUrl.searchParams.set('wrapodata', 'false');

    try {
      const upstreamRes = await fetch(upstreamUrl.toString(), {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Mozilla/5.0 (compatible; FocusHubWeatherProxy/1.0)',
        },
        cf: {
          cacheTtl: CACHE_TTL_SECONDS,
          cacheEverything: true,
        },
      });

      if (!upstreamRes.ok) {
        return jsonResponse(
          { error: 'Upstream MSN Weather error', status: upstreamRes.status },
          502
        );
      }

      const raw = await upstreamRes.json();
      const responseEntry = raw?.responses?.[0] || raw?.value?.[0]?.responses?.[0];
      const weather = responseEntry?.weather?.[0];
      const current = weather?.current;
      const forecastDays = Array.isArray(weather?.forecast?.days)
        ? weather.forecast.days
        : [];

      if (!current || current.temp == null) {
        return jsonResponse({ error: 'Unexpected MSN Weather payload' }, 502);
      }

      const normalized = {
        provider: 'MSN Weather',
        location: responseEntry?.source?.location?.Name || '',
        updatedAt: current.created || new Date().toISOString(),
        units,
        current: {
          temp: Number(current.temp),
          feels: current.feels != null ? Number(current.feels) : null,
          windSpeed: Number(current.windSpd ?? 0),
          humidity: current.rh != null ? Number(current.rh) : null,
          description: String(current.cap || current.pvdrCap || current.capAbbr || ''),
          symbol: String(current.symbol || ''),
          icon: current.icon ?? null,
        },
        daily: forecastDays.slice(0, days).map((entry) => {
          const d = entry?.daily || {};
          return {
            date: String(d.valid || '').slice(0, 10),
            max: d.tempHi != null ? Number(d.tempHi) : null,
            min: d.tempLo != null ? Number(d.tempLo) : null,
            precip: d.precip != null ? Number(d.precip) : 0,
            description: String(d.day?.cap || d.pvdrCap || d.cap || ''),
            symbol: String(d.symbol || d.day?.symbol || ''),
            icon: d.icon ?? null,
          };
        }),
      };

      return jsonResponse(normalized, 200, {
        'Cache-Control': `public, max-age=${CACHE_TTL_SECONDS}`,
      });
    } catch (err) {
      return jsonResponse(
        { error: 'Failed to fetch MSN Weather', detail: String(err?.message || err) },
        502
      );
    }
  },
};
