const CACHE_TTL_SECONDS = 300;

function resolveAllowedOrigin(request, env) {
  const origin = request.headers.get('Origin');
  if (origin === null) {
    return { allowed: env?.ALLOW_NO_ORIGIN === 'true', origin: null };
  }

  const allowedList = String(env?.ALLOWED_ORIGINS || '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

  if (allowedList.includes(origin)) {
    return { allowed: true, origin };
  }

  return { allowed: false, origin: null };
}

function buildCorsHeaders(allowedOrigin) {
  if (!allowedOrigin) return {};
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    Vary: 'Origin',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
  };
}

function jsonResponse(body, status = 200, corsHeaders = {}, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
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
    const { allowed, origin } = resolveAllowedOrigin(request, env);
    if (!allowed) {
      return jsonResponse({ error: 'Origin not allowed' }, 403);
    }

    const corsHeaders = buildCorsHeaders(origin);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== 'GET') {
      return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
    }

    if (env?.RATE_LIMITER) {
      const { success } = await env.RATE_LIMITER.limit({
        key: request.headers.get('CF-Connecting-IP') || 'unknown',
      });
      if (!success) {
        return jsonResponse({ error: 'Too many requests' }, 429, corsHeaders, {
          'Retry-After': '60',
        });
      }
    }

    const apiKey = env?.MSN_API_KEY;
    if (!apiKey) {
      return jsonResponse(
        { error: 'Worker misconfigured: MSN_API_KEY secret is not set' },
        500,
        corsHeaders
      );
    }

    const url = new URL(request.url);
    const lat = parseCoordinate(url.searchParams.get('lat'), -90, 90);
    const lon = parseCoordinate(url.searchParams.get('lon'), -180, 180);

    if (lat === null || lon === null) {
      return jsonResponse(
        { error: 'Invalid or missing lat/lon query parameters.' },
        400,
        corsHeaders
      );
    }

    const units = url.searchParams.get('units') === 'F' ? 'F' : 'C';
    const rawDays = Number.parseInt(url.searchParams.get('days') || '5', 10);
    const days = Number.isFinite(rawDays) ? Math.min(10, Math.max(1, rawDays)) : 5;

    const upstreamUrl = new URL('https://api.msn.com/weather/overview');
    upstreamUrl.searchParams.set('apikey', apiKey);
    upstreamUrl.searchParams.set('ocid', 'msftweather');
    upstreamUrl.searchParams.set('cm', 'en-us');
    upstreamUrl.searchParams.set('lat', lat.toFixed(2));
    upstreamUrl.searchParams.set('lon', lon.toFixed(2));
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
        console.error(JSON.stringify({ msg: 'upstream_non_ok', status: upstreamRes.status }));
        return jsonResponse(
          { error: 'Upstream MSN Weather error', status: upstreamRes.status },
          502,
          corsHeaders
        );
      }

      const raw = await upstreamRes.json();
      const responseEntry = raw?.responses?.[0] || raw?.value?.[0]?.responses?.[0];
      const weather = responseEntry?.weather?.[0];
      const current = weather?.current;
      const forecastDays = Array.isArray(weather?.forecast?.days) ? weather.forecast.days : [];

      if (!current || current.temp == null) {
        return jsonResponse({ error: 'Unexpected MSN Weather payload' }, 502, corsHeaders);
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

      return jsonResponse(normalized, 200, corsHeaders, {
        'Cache-Control': `public, max-age=${CACHE_TTL_SECONDS}`,
      });
    } catch (err) {
      console.error(
        JSON.stringify({ msg: 'upstream_fetch_failed', error: String(err?.message || err) })
      );
      return jsonResponse({ error: 'Failed to fetch MSN Weather' }, 502, corsHeaders);
    }
  },
};
