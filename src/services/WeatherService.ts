import type { Coordinates, Location } from '@/src/types/weather';
import { fetchWeather } from './OpenMeteoClient';
import { mapWeather } from './OpenMeteoMapper';

type Observation = ReturnType<typeof mapWeather>;
export type Snapshot = { source: 'live' | 'stale'; data: Observation }
  | { source: 'offline'; data: null };
type Flight = { key: string; controller: AbortController; result: Promise<Snapshot> };
const FRESH = 5 * 60_000;
const MAX_STALE = 60 * 60_000;

export function locationKey({ latitude, longitude }: Coordinates) {
  return latitude + ',' + longitude;
}

// Freeze the new, privately owned snapshot once. Cache hits share the same tree without cloning.
function immutable<T extends object>(value: T): T {
  for (const item of Object.values(value)) {
    if (item && typeof item === 'object' && !Object.isFrozen(item)) immutable(item);
  }
  return Object.freeze(value);
}

// One active location, one in-flight request, one completed snapshot. Never cache a fallback.
export class WeatherService {
  private flight?: Flight;
  private last?: { key: string; at: number; data: Observation };

  clearCache() {
    this.cancel();
    this.last = undefined;
  }

  cancel() {
    this.flight?.controller.abort();
    this.flight = undefined;
  }

  load(location: Location, force = false): Promise<Snapshot> {
    const { latitude, longitude } = location.coordinates;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
        Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
      this.cancel();
      return Promise.resolve({ source: 'offline', data: null });
    }
    const key = locationKey(location.coordinates);
    if (this.flight?.key === key) return this.flight.result;
    this.cancel();
    const cached = this.last?.key === key ? this.last : undefined;
    const age = cached ? Date.now() - cached.at : Infinity;
    if (!force && cached && age >= 0 && age < FRESH) {
      return Promise.resolve({ source: 'live', data: cached.data });
    }

    const controller = new AbortController();
    const result = fetchWeather(location.coordinates, controller.signal)
      .then((payload): Snapshot => {
        const data = immutable(mapWeather(payload, { coordinates: { latitude, longitude }, timezone: payload.timezone }));
        if (!controller.signal.aborted) this.last = { key, at: Date.now(), data };
        return { source: 'live', data };
      })
      .catch((): Snapshot => cached && Date.now() >= cached.at && Date.now() - cached.at <= MAX_STALE
        ? { source: 'stale', data: cached.data }
        : { source: 'offline', data: null })
      .finally(() => {
        if (this.flight?.controller === controller) this.flight = undefined;
      });
    this.flight = { key, controller, result };
    return result;
  }
}

export const weatherService = new WeatherService();
