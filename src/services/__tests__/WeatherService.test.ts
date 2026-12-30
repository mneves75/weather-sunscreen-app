import * as fc from 'fast-check';
import { AppState } from 'react-native';
import { act, renderHook } from '@testing-library/react-native';
import { usePosition } from '@/src/hooks/useLocation';
import { useWeather, WeatherProvider } from '@/src/context/WeatherContext';
import type { WeatherResponse } from '@/src/types';
import { restoreTimer, startTimer } from '../SunscreenTrackerService';
import { WeatherService, weatherService } from '../WeatherService';

jest.mock('@/src/hooks/useLocation', () => ({ usePosition: jest.fn() }));

const a = { coordinates: { latitude: -23.55, longitude: -46.63 }, city: 'São Paulo' };
const b = { coordinates: { latitude: 52.52, longitude: 13.41 }, city: 'Berlin' };
const day = '2026-12-29';
const next = '2026-12-30';
const payload: WeatherResponse = {
  timezone: 'America/Sao_Paulo', utc_offset_seconds: -10800,
  current: {
    time: day + 'T12:15', temperature_2m: 20, relative_humidity_2m: 85, apparent_temperature: 0,
    pressure_msl: 1003, wind_speed_10m: 9, wind_direction_10m: 0, visibility: 0, cloud_cover: 3,
    weather_code: 61, is_day: 1,
  },
  hourly: {
    time: ['2026-12-28T12:00', day + 'T12:00', day + 'T13:00', next + 'T16:00'],
    temperature_2m: [10, 25, 25, 26], relative_humidity_2m: [40, 80, 90, 60], uv_index: [11, 2.1, 6, 12],
  },
  daily: {
    time: [day], weather_code: [61], temperature_2m_max: [30], temperature_2m_min: [15],
    uv_index_max: [6.4], precipitation_probability_max: [72], wind_speed_10m_max: [27],
    wind_direction_10m_dominant: [220], sunrise: [day + 'T05:30'], sunset: [day + 'T19:00'],
  },
};

function response(data = payload) {
  return { ok: true, json: async () => data } as Response;
}

const original = global.fetch;
const fetchMock = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>();
let service: WeatherService;
beforeEach(() => {
  service = new WeatherService();
  global.fetch = fetchMock.mockReset().mockResolvedValue(response());
});
afterEach(() => {
  weatherService.clearCache();
  global.fetch = original;
  jest.useRealTimers();
  jest.restoreAllMocks();
});

it('shares a flight and joins the matching calendar day in the observation zone', async () => {
  const results = await Promise.all([service.load(a), service.load(a), service.load(a)]);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const url = new URL(String(fetchMock.mock.calls[0][0]));
  expect(url.searchParams.get('hourly')).toBe('temperature_2m,relative_humidity_2m,uv_index');
  expect(url.searchParams.get('forecast_days')).toBe('10');
  const { data } = results[0];
  expect(data?.weather.current).toMatchObject({ visibility: 0, feelsLike: 0, temperature: 20, condition: { description: 'weather.conditions.61' } });
  expect(data?.weather.uvIndex).toMatchObject({ value: 2, level: 'low', peakTime: '13:00' });
  expect(data?.weather.uvIndex?.hourly.map(x => x.value)).toEqual([2.1, 6]);
  expect(data?.days[0]).toMatchObject({
    date: day, temperature: { afternoon: 25 }, humidity: 85, daylight: { daylightDuration: 810 },
    precipitation: { probability: 72 }, uvIndex: { max: 6, level: 'high' },
  });
  await service.load({ ...a, city: 'New label' });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(data?.weather.location.city).toBeUndefined();
  expect(Object.isFrozen(data?.weather.current)).toBe(true);
  expect(Object.isFrozen(data?.days[0].temperature)).toBe(true);
  expect(Object.isFrozen(a.coordinates)).toBe(false);
  await service.load(a, true);
  service.clearCache();
  await service.load(a);
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

it('bounds stale results by age and coordinates and never manufactures UV', async () => {
  const clock = jest.spyOn(Date, 'now').mockReturnValue(0);
  await service.load(a);
  fetchMock.mockRejectedValue(new Error('offline'));
  clock.mockReturnValue(300000);
  expect((await service.load(a)).source).toBe('stale');
  expect(await service.load(b)).toEqual({ source: 'offline', data: null });
  clock.mockReturnValue(3600001);
  expect(await service.load(a)).toEqual({ source: 'offline', data: null });
  expect(fetchMock).toHaveBeenCalledTimes(4);
});

it('ignores late A after moving to B even if the transport ignores abort', async () => {
  let complete!: (value: Response) => void;
  fetchMock.mockImplementationOnce(() => new Promise<Response>(resolve => { complete = resolve; }));
  const first = service.load(a);
  const latest = await service.load(b);
  expect(fetchMock.mock.calls[0][1]?.signal?.aborted).toBe(true);
  complete(response());
  await first;
  expect((await service.load(b)).data).toBe(latest.data);
  expect(latest.data?.weather.location.coordinates).toEqual(b.coordinates);
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it('distinguishes no UV from zero including partial hourly and daily products', async () => {
  for (const uv of [null, -1, NaN, 0]) {
    const input = { ...payload, hourly: { ...payload.hourly!, uv_index: [0, uv] },
      daily: { ...payload.daily!, uv_index_max: [uv] } };
    fetchMock.mockResolvedValueOnce(response(input));
    const { data } = await service.load(a, true);
    expect(data?.weather.current.temperature).toBe(20);
    expect(data?.weather.uvIndex?.value).toBe(uv === 0 ? 0 : undefined);
    expect(data?.days[0].uvIndex?.max).toBe(uv === 0 ? 0 : undefined);
  }
  fetchMock.mockResolvedValueOnce(response({
    ...payload, current: { ...payload.current, pressure_msl: null, visibility: null },
    daily: { ...payload.daily!, wind_speed_10m_max: [null], wind_direction_10m_dominant: [0] },
  }));
  const partial = await service.load(a, true);
  expect(partial.data?.weather.current).toMatchObject({ temperature: 20, pressure: undefined, visibility: undefined });
  expect(partial.data?.days[0].wind).toStrictEqual({ speed: undefined, direction: 0 });
  fetchMock.mockResolvedValueOnce(response({ ...payload, current: { ...payload.current, temperature_2m: NaN } }));
  service.clearCache();
  expect((await service.load(b)).source).toBe('offline');
});

it('leaves the abort timer armed through body read and clears it on every exit', async () => {
  jest.useFakeTimers();
  fetchMock.mockImplementationOnce(async (_, init) => ({
    ok: true, json: () => new Promise((_, reject) => {
      init!.signal!.addEventListener('abort', () => reject(new Error('timeout')));
    }),
  }) as Response);
  const result = service.load(a);
  await jest.advanceTimersByTimeAsync(10000);
  expect((await result).source).toBe('offline');
  fetchMock.mockRejectedValueOnce(new Error('offline'));
  await service.load(a);
  expect(jest.getTimerCount()).toBe(0);
  fetchMock.mockResolvedValueOnce({ ok: false, status: 503 } as Response);
  expect((await service.load(b)).source).toBe('live');
  expect(fetchMock).toHaveBeenCalledTimes(4);
});

it('keeps place B visible when A completes last and avoids reloading after reverse geocoding', async () => {
  const position = jest.mocked(usePosition);
  const select = (place: typeof a) => position.mockReturnValue({
    place, saved: false, phase: 'ready', locate: async () => {},
  });
  let finish!: (value: Response) => void;
  const pending = new Promise<Response>(resolve => { finish = resolve; });
  fetchMock.mockReturnValueOnce(pending);
  select(a);
  const { result, rerender } = await renderHook(useWeather, { wrapper: WeatherProvider });
  expect(result.current.loading).toBe(true);
  select(b);
  await rerender(undefined);
  expect(fetchMock.mock.calls[0][1]?.signal?.aborted).toBe(true);
  expect(result.current.weatherData?.location.city).toBe('Berlin');
  await act(async () => {
    finish(response({ ...payload, current: { ...payload.current, temperature_2m: 99 } }));
    await pending;
  });
  select({ ...b, city: 'Updated label' });
  await rerender(undefined);
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(result.current.weatherData).toMatchObject({ location: { city: 'Updated label' }, current: { temperature: 20 } });
  expect(result.current.forecast?.location.coordinates).toEqual(b.coordinates);
});

it('withdraws live UV before a slow foreground refresh, including after a cache hit', async () => {
  jest.mocked(usePosition).mockReturnValue({ place: a, saved: false, phase: 'ready', locate: async () => {} });
  jest.useFakeTimers({ now: 0 });
  const subscription = jest.mocked(AppState.addEventListener).mockClear();
  await weatherService.load(a);
  jest.setSystemTime(299_999);
  const { result } = await renderHook(useWeather, { wrapper: WeatherProvider });
  expect(result.current.uvIndex?.value).toBe(2);
  const resume = subscription.mock.calls.find(([event]) => event === 'change')![1];
  let finish!: (response: Response) => void;
  fetchMock.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  jest.setSystemTime(300_000);
  await act(async () => { resume('active'); });
  expect(result.current).toMatchObject({ loading: true, source: 'stale', uvIndex: null });
  expect(result.current.forecast?.today?.uvIndex).toBeUndefined();
  jest.setSystemTime(3_600_000);
  await act(async () => { resume('active'); });
  expect(result.current.weatherData).toBeNull();
  expect(result.current.forecast).toBeNull();
  await act(async () => { finish(response()); });
  expect(result.current.source).toBe('live');
  expect(result.current.uvIndex?.value).toBe(2);
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it.each([true, false])('keeps tomorrow separate when the local row is incomplete or absent (present=%s)', async present => {
  jest.mocked(usePosition).mockReturnValue({ place: a, saved: false, phase: 'ready', locate: async () => {} });
  const rows = <T,>(first: T, second: T) => present ? [first, second] : [second];
  fetchMock.mockResolvedValueOnce(response({ ...payload, utc_offset_seconds: 50400,
    current: { ...payload.current, time: day + 'T00:15' },
    daily: { ...payload.daily!, time: rows(day, next), weather_code: rows(0, 61),
      temperature_2m_min: rows(null, 15), temperature_2m_max: rows(29, 40),
      sunrise: rows(day + 'T05:30', next + 'T05:31'), sunset: rows(day + 'T18:00', next + 'T18:01'),
      precipitation_probability_max: rows(0, 97) },
  }));
  const { result } = await renderHook(useWeather, { wrapper: WeatherProvider });
  const forecast = result.current.forecast!;
  expect(forecast.upcoming[0]).toMatchObject({ date: next, precipitation: { probability: 97 } });
  if (present) {
    expect(forecast.today).toMatchObject({ date: day, precipitation: { probability: 0 },
      sunrise: day + 'T05:30', temperature: { min: undefined, max: 29 } });
  } else expect(forecast.today).toBeUndefined();
});

it('joins only the selected local day across year, month, leap and DST boundaries', async () => {
  const dates = ['2025-12-31', '2026-01-01', '2026-03-08', '2026-11-01', '2028-02-29'];
  await fc.assert(fc.asyncProperty(fc.constantFrom(...dates), fc.constantFrom(-28800, -14400, 0, 19800, 45900),
    fc.integer({ min: -20, max: 45 }), async (date, offset, temperature) => {
      const before = new Date(Date.parse(date) - 86400000).toISOString().slice(0, 10);
      const after = new Date(Date.parse(date) + 86400000).toISOString().slice(0, 10);
      fetchMock.mockResolvedValueOnce(response({
        ...payload, utc_offset_seconds: offset, current: { ...payload.current, time: date + 'T12:15' },
        hourly: { time: [before, date, after].map(d => d + 'T12:00'), uv_index: [11, 0, 12],
          temperature_2m: [80, temperature, 81], relative_humidity_2m: [99, 45, 98] },
        daily: { ...payload.daily!, time: [date] },
      }));
      const { data } = await service.load(a, true);
      expect(data?.days[0]).toMatchObject({ date, humidity: 45, temperature: { afternoon: temperature } });
      expect(data?.weather.uvIndex?.value).toBe(0);
      expect(data?.weather.current.timestamp).toBe(Date.parse(date + 'T12:15Z') - offset * 1000);
    }), { seed: 20261229, numRuns: 100 });
});

it('never extends a reminder with cloud cover or storage restoration across all 720 baseline combinations', async () => {
  const { data } = await service.load(a);
  const weather = data!.weather;
  const startedAt = 123456;
  let checked = 0;
  for (const value of [0, 2, 3, 5, 6, 7, 8, 10, 11, 12]) {
    for (const isSwimming of [true, false]) {
      let previous = isSwimming ? 40 : 120;
      for (const humidity of [0, 60, 61, 80, 81, 100]) {
        let clearMinutes: number | undefined;
        for (const cloudCover of [0, 50, 51, 75, 76, 100]) {
          const state = startTimer({ ...weather, current: { ...weather.current, humidity, cloudCover },
            uvIndex: { ...weather.uvIndex!, value } }, isSwimming, startedAt);
          if (!state?.currentApplication) throw new Error('A valid reading must produce a timer');
          const { reapplicationMinutes, reapplyAt } = state.currentApplication;
          clearMinutes ??= reapplicationMinutes;
          if (reapplicationMinutes !== clearMinutes || reapplicationMinutes < 30 || reapplicationMinutes > previous ||
              restoreTimer(JSON.stringify(state), startedAt + 1).currentApplication?.reapplyAt !== reapplyAt) {
            throw new Error(JSON.stringify({ value, humidity, cloudCover, isSwimming, state, clearMinutes, previous }));
          }
          previous = reapplicationMinutes;
          checked++;
        }
      }
    }
  }
  expect(checked).toBe(720);
});

it('keeps the displayed integer, alert category and reminder deadline consistent', async () => {
  await fc.assert(fc.asyncProperty(fc.integer({ min: 0, max: 200 }), fc.boolean(), async (uv, swimming) => {
    fetchMock.mockResolvedValueOnce(response({ ...payload, hourly: { ...payload.hourly!, uv_index: [0, uv / 10] } }));
    const { data } = await service.load(a, true);
    const value = Math.round(uv / 10);
    const level = ['low', 'moderate', 'high', 'very-high', 'extreme'][[3, 6, 8, 11].filter(n => n <= value).length];
    expect(data?.weather.uvIndex).toMatchObject({ value, level });
    const app = startTimer(data!.weather, swimming, 100)!.currentApplication!;
    expect(app.reapplyAt).toBe(100 + 60000 * app.reapplicationMinutes);
    expect(app.reapplicationMinutes).toBeGreaterThan(0);
    expect(app.reapplicationMinutes).toBeLessThanOrEqual(swimming ? 40 : 120);
  }), { seed: 896, numRuns: 240 });
});
