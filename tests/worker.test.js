// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';
import worker from '../workers/msn-weather-proxy/worker.js';

const MSN_FIXTURE = {
  responses: [
    {
      source: { location: { Name: 'Sibiu' } },
      weather: [
        {
          current: {
            temp: 5,
            feels: 3,
            windSpd: 10,
            rh: 80,
            cap: 'Cloudy',
            symbol: 'd400',
          },
          forecast: {
            days: [
              {
                daily: {
                  valid: '2026-12-03T00:00:00',
                  tempHi: 7,
                  tempLo: 1,
                  precip: 20,
                  symbol: 'd400',
                  day: { cap: 'Cloudy' },
                },
              },
            ],
          },
        },
      ],
    },
  ],
};

const baseEnv = {
  MSN_API_KEY: 'test-key',
  ALLOWED_ORIGINS: 'null,http://localhost:8000',
};

describe('msn-weather-proxy worker', () => {
  let fetchMock;

  beforeEach(() => {
    vi.restoreAllMocks();
    fetchMock = vi.fn(async () => new Response(JSON.stringify(MSN_FIXTURE), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
  });

  it('handles happy path GET with allowed Origin, rounds coords, and echoes CORS headers', async () => {
    const req = new Request('https://worker.example/?lat=45.7974&lon=24.1519', {
      method: 'GET',
      headers: { Origin: 'http://localhost:8000' },
    });

    const res = await worker.fetch(req, baseEnv);
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:8000');
    expect(res.headers.get('Vary')).toBe('Origin');

    const body = await res.json();
    expect(body.current.temp).toBe(5);
    expect(body.location).toBe('Sibiu');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const upstreamUrl = new URL(fetchMock.mock.calls[0][0]);
    expect(upstreamUrl.searchParams.get('apikey')).toBe('test-key');
    expect(upstreamUrl.searchParams.get('lat')).toBe('45.80');
    expect(upstreamUrl.searchParams.get('lon')).toBe('24.15');
  });

  it('allows Origin: null when listed in ALLOWED_ORIGINS', async () => {
    const req = new Request('https://worker.example/?lat=45.7974&lon=24.1519', {
      method: 'GET',
      headers: { Origin: 'null' },
    });

    const res = await worker.fetch(req, baseEnv);
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('null');
  });

  it('blocks disallowed Origin with 403 and does not call fetch', async () => {
    const req = new Request('https://worker.example/?lat=45.7974&lon=24.1519', {
      method: 'GET',
      headers: { Origin: 'https://evil.example' },
    });

    const res = await worker.fetch(req, baseEnv);
    expect(res.status).toBe(403);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('blocks missing Origin by default with 403', async () => {
    const req = new Request('https://worker.example/?lat=45.7974&lon=24.1519', {
      method: 'GET',
    });

    const res = await worker.fetch(req, baseEnv);
    expect(res.status).toBe(403);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('allows missing Origin when ALLOW_NO_ORIGIN is true', async () => {
    const req = new Request('https://worker.example/?lat=45.7974&lon=24.1519', {
      method: 'GET',
    });

    const res = await worker.fetch(req, { ...baseEnv, ALLOW_NO_ORIGIN: 'true' });
    expect(res.status).toBe(200);
  });

  it('handles OPTIONS preflight for allowed Origin with 204', async () => {
    const req = new Request('https://worker.example/?lat=45.7974&lon=24.1519', {
      method: 'OPTIONS',
      headers: { Origin: 'http://localhost:8000' },
    });

    const res = await worker.fetch(req, baseEnv);
    expect(res.status).toBe(204);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:8000');
  });

  it('rejects POST with 405', async () => {
    const req = new Request('https://worker.example/?lat=45.7974&lon=24.1519', {
      method: 'POST',
      headers: { Origin: 'http://localhost:8000' },
    });

    const res = await worker.fetch(req, baseEnv);
    expect(res.status).toBe(405);
  });

  it('returns 429 with Retry-After when RATE_LIMITER rejects', async () => {
    const req = new Request('https://worker.example/?lat=45.7974&lon=24.1519', {
      method: 'GET',
      headers: { Origin: 'http://localhost:8000', 'CF-Connecting-IP': '1.2.3.4' },
    });

    const res = await worker.fetch(req, {
      ...baseEnv,
      RATE_LIMITER: { limit: async () => ({ success: false }) },
    });
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBe('60');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns 500 when MSN_API_KEY is missing', async () => {
    const req = new Request('https://worker.example/?lat=45.7974&lon=24.1519', {
      method: 'GET',
      headers: { Origin: 'http://localhost:8000' },
    });

    const res = await worker.fetch(req, { ALLOWED_ORIGINS: 'http://localhost:8000' });
    expect(res.status).toBe(500);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns 400 on invalid lat parameter', async () => {
    const req = new Request('https://worker.example/?lat=999&lon=24.1519', {
      method: 'GET',
      headers: { Origin: 'http://localhost:8000' },
    });

    const res = await worker.fetch(req, baseEnv);
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns 502 without detail on upstream 500 or fetch error', async () => {
    const consoleErr = vi.spyOn(console, 'error').mockImplementation(() => {});
    fetchMock.mockResolvedValueOnce(new Response('Upstream fail', { status: 500 }));

    const req1 = new Request('https://worker.example/?lat=45.7974&lon=24.1519', {
      method: 'GET',
      headers: { Origin: 'http://localhost:8000' },
    });
    const res1 = await worker.fetch(req1, baseEnv);
    expect(res1.status).toBe(502);
    const body1 = await res1.json();
    expect(body1.detail).toBeUndefined();

    fetchMock.mockRejectedValueOnce(new Error('network boom'));
    const req2 = new Request('https://worker.example/?lat=45.7974&lon=24.1519', {
      method: 'GET',
      headers: { Origin: 'http://localhost:8000' },
    });
    const res2 = await worker.fetch(req2, baseEnv);
    expect(res2.status).toBe(502);
    const body2 = await res2.json();
    expect(body2.detail).toBeUndefined();
    expect(consoleErr).toHaveBeenCalled();
  });
});
