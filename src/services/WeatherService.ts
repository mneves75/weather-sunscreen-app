import type { Coordinates, Location } from '@/src/types/weather';
import { fetchWeather } from './OpenMeteoClient';
import { mapWeather } from './OpenMeteoMapper';

type Observation = ReturnType<typeof mapWeather>;
export type Snapshot = { source: 'live' | 'stale'; data: Observation; at: number }
  | { source: 'offline'; data: null };
type Flight = { key: string; controller: AbortController; result: Promise<Snapshot> };
export const FRESH = 5 * 60_000;
export const MAX_STALE = 60 * 60_000;

export function isFresh(at: number | undefined, now: number) {
  return at !== undefined && now >= at && now - at < FRESH;
}

// A retained reading can expire while a refresh is in flight or JS is suspended.
export function snapshotAt(snapshot: Snapshot, now: number): Snapshot {
  if (!snapshot.data) return snapshot;
  if (now < snapshot.at || now - snapshot.at >= MAX_STALE) return { source: 'offline', data: null };
  if (snapshot.source === 'live' && !isFresh(snapshot.at, now)) return { ...snapshot, source: 'stale' };
  return snapshot;
}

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

// One active location, one in-flight request, one snapshot. Only live cache hits skip the network.
export class WeatherService {
  private flight?: Flight;
  private last?: { key: string; snapshot: Snapshot };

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
    const cached = this.last?.key === key ? this.last.snapshot : undefined;
    if (!force && cached?.source === 'live' && isFresh(cached.at, Date.now())) return Promise.resolve(cached);

    const controller = new AbortController();
    const result = fetchWeather(location.coordinates, controller.signal)
      .then((payload): Snapshot => {
        const data = immutable(mapWeather(payload, { coordinates: { latitude, longitude }, timezone: payload.timezone }));
        const snapshot: Snapshot = Object.freeze({ source: 'live', data, at: Date.now() });
        if (!controller.signal.aborted) this.last = { key, snapshot };
        return snapshot;
      })
      .catch((): Snapshot => {
        if (!cached?.data) return { source: 'offline', data: null };
        const snapshot = Object.freeze(snapshotAt({ ...cached, source: 'stale' }, Date.now()));
        if (!controller.signal.aborted) this.last = { key, snapshot };
        return snapshot;
      })
      .finally(() => {
        if (this.flight?.controller === controller) this.flight = undefined;
      });
    this.flight = { key, controller, result };
    return result;
  }
}

export const weatherService = new WeatherService();
