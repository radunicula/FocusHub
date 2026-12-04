import { describe, it, expect } from 'vitest';
import {
  parseMsnWeatherPayload,
  parseOpenMeteoPayload,
  mapWmoCodeToRo,
  mapMsnSymbolToEmoji,
} from '../src/weather-msn.js';

describe('weather-msn', () => {
  const sibiu = { name: 'Sibiu', mockTemp: 10, mockWind: 5 };

  it('parses normalized Worker MSN payload', () => {
    const workerPayload = {
      provider: 'MSN Weather',
      location: 'Sibiu',
      units: 'C',
      current: {
        temp: 5.4,
        windSpeed: 10.2,
        description: 'Cloudy',
        symbol: 'd400',
      },
      daily: [
        {
          date: '2026-12-03',
          max: 7.8,
          min: 1.2,
          precip: 20,
          description: 'Cloudy',
          symbol: 'd400',
        },
      ],
    };

    const parsed = parseMsnWeatherPayload(workerPayload, sibiu);
    expect(parsed).not.toBeNull();
    expect(parsed.source).toBe('msn');
    expect(parsed.current.temp).toBe(5);
    expect(parsed.current.windSpeed).toBe(10);
    expect(parsed.current.desc).toBe('Cloudy');
    expect(parsed.daily).toHaveLength(1);
    expect(parsed.daily[0].max).toBe(8);
    expect(parsed.daily[0].min).toBe(1);
  });

  it('parses raw MSN overview payload', () => {
    const rawPayload = {
      responses: [
        {
          weather: [
            {
              current: { temp: 12.6, windSpd: 8, cap: 'Clear', symbol: 'd000' },
              forecast: {
                days: [
                  {
                    daily: {
                      valid: '2026-12-03T00:00:00',
                      tempHi: 15,
                      tempLo: 4,
                      precip: 10,
                      symbol: 'd000',
                      day: { cap: 'Sunny' },
                    },
                  },
                ],
              },
            },
          ],
        },
      ],
    };

    const parsed = parseMsnWeatherPayload(rawPayload, sibiu);
    expect(parsed).not.toBeNull();
    expect(parsed.current.temp).toBe(13);
    expect(parsed.current.icon).toBe('☀️');
    expect(parsed.daily[0].desc).toBe('Sunny');
  });

  it('parses Open-Meteo payload', () => {
    const openMeteo = {
      current_weather: {
        temperature: 14.3,
        windspeed: 11.7,
        weathercode: 0,
      },
      daily: {
        time: ['2026-12-03'],
        weathercode: [3],
        temperature_2m_max: [16.1],
        temperature_2m_min: [6.4],
        precipitation_probability_max: [15],
      },
    };

    const parsed = parseOpenMeteoPayload(openMeteo, sibiu);
    expect(parsed).not.toBeNull();
    expect(parsed.source).toBe('open-meteo');
    expect(parsed.current).toMatchObject({ temp: 14, windSpeed: 12, desc: 'Clear', icon: '☀️' });
    expect(parsed.daily[0]).toMatchObject({ max: 16, min: 6, precip: 15, icon: '☁️' });
  });

  it('maps WMO codes and MSN symbols to icons', () => {
    expect(mapWmoCodeToRo(0)).toEqual({ desc: 'Clear', icon: '☀️' });
    expect(mapWmoCodeToRo(95)).toEqual({ desc: 'Thunderstorm', icon: '⛈️' });
    expect(mapMsnSymbolToEmoji('d000', 'Clear')).toBe('☀️');
    expect(mapMsnSymbolToEmoji('n000', 'Clear')).toBe('🌙');
    expect(mapMsnSymbolToEmoji('', 'Light rain')).toBe('🌧️');
  });

  it('returns null safely on null or garbage inputs without throwing', () => {
    expect(parseMsnWeatherPayload(null, sibiu)).toBeNull();
    expect(parseMsnWeatherPayload('garbage', sibiu)).toBeNull();
    expect(parseMsnWeatherPayload({}, sibiu)).toBeNull();
    expect(parseOpenMeteoPayload(null, sibiu)).toBeNull();
    expect(parseOpenMeteoPayload('garbage', sibiu)).toBeNull();
    expect(parseOpenMeteoPayload({}, sibiu)).toBeNull();
  });
});
