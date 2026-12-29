import * as fc from 'fast-check';
import type { WeatherResponse } from '@/src/types';
import { startTimer } from '../SunscreenTrackerService';
import { WeatherService } from '../WeatherService';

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
  fetchMock.mockResolvedValueOnce(response({ ...payload, current: { ...payload.current, pressure_msl: null, visibility: null } }));
  const partial = await service.load(a, true);
  expect(partial.data?.weather.current).toMatchObject({ temperature: 20, pressure: undefined, visibility: undefined });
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

it('keeps the displayed integer, alert category and reminder deadline consistent', async () => {
  await fc.assert(fc.asyncProperty(fc.integer({ min: 0, max: 200 }), fc.boolean(), async (uv, swimming) => {
    fetchMock.mockResolvedValueOnce(response({ ...payload, hourly: { ...payload.hourly!, uv_index: [0, uv / 10] } }));
    const { data } = await service.load(a, true);
    const value = Math.round(uv / 10);
    const level = ['low', 'moderate', 'high', 'very-high', 'extreme'][[3, 6, 8, 11].filter(n => n <= value).length];
    expect(data?.weather.uvIndex).toMatchObject({ value, level });
    const app = startTimer(data!.weather, swimming, 100).currentApplication!;
    expect(app.reapplyAt).toBe(100 + 60000 * app.reapplicationMinutes);
    expect(app.reapplicationMinutes).toBeGreaterThan(0);
    expect(app.reapplicationMinutes).toBeLessThanOrEqual(swimming ? 40 : 120);
  }), { seed: 896, numRuns: 240 });
});
