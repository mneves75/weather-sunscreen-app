import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { usePosition } from '@/src/hooks/useLocation';
import { FRESH, MAX_STALE, locationKey, snapshotAt, weatherService, type Snapshot } from '@/src/services/WeatherService';

type Reading = { key: string; busy: boolean; snapshot?: Snapshot };

function useConditions() {
  const position = usePosition();
  const { place } = position;
  const point = place?.coordinates;
  const key = point ? locationKey(point) : '';
  const [reading, setReading] = useState<Reading>();
  const request = useRef(0);
  const refresh = useCallback(async (force = true) => {
    if (!point) return;
    const id = ++request.current;
    setReading(previous => ({ key, busy: true, snapshot: previous?.key === key ? previous.snapshot : undefined }));
    const snapshot = await weatherService.load({ coordinates: point }, force);
    if (id === request.current) setReading({ key, busy: false, snapshot });
  }, [point, key]);

  useEffect(() => {
    if (!key) return;
    void refresh(false);
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') void refresh(false);
    });
    return () => {
      ++request.current;
      listener.remove();
    };
  }, [key, refresh]);
  useEffect(() => () => weatherService.cancel(), []);

  const current = key === reading?.key ? reading : undefined;
  const snapshot = current?.snapshot && snapshotAt(current.snapshot, Date.now());
  const liveAt = snapshot?.source === 'live' ? snapshot.at : undefined;
  const expiresAt = snapshot?.data ? snapshot.at + MAX_STALE : undefined;
  useEffect(() => {
    if (!current?.snapshot) return;
    const now = Date.now();
    // A cache hit inherits the original deadline. A slow request must not postpone it.
    const next = liveAt !== undefined ? liveAt + FRESH : Math.min(now + FRESH, expiresAt ?? Infinity);
    const timer = setTimeout(() => {
      if (AppState.currentState === 'active') void refresh(false);
    }, Math.max(0, next - now));
    return () => clearTimeout(timer);
  }, [current, liveAt, expiresAt, refresh]);
  const data = snapshot?.data;
  const loading = position.phase === 'restoring' || (!place && position.phase === 'requesting')
    || (!!place && (!current || current.busy));
  const location = useMemo(() => place && {
    ...place, timezone: data?.weather.location.timezone ?? place.timezone,
  }, [place, data]);
  const weatherData = useMemo(() => data && location ? {
    ...data.weather, location, uvIndex: liveAt !== undefined ? data.weather.uvIndex : undefined,
  } : null, [data, location, liveAt]);
  const forecast = useMemo(() => {
    if (!data?.days.length || !location) return null;
    const days = liveAt === undefined ? data.days.map(day => ({ ...day, uvIndex: undefined })) : data.days;
    return {
      days, location, updatedAt: data.weather.current.timestamp,
      today: days.find(day => day.date === data.localDate),
      upcoming: days.filter(day => day.date > data.localDate),
    };
  }, [data, location, liveAt]);
  return {
    position, weatherData, forecast, uvIndex: weatherData?.uvIndex ?? null,
    source: snapshot?.source, liveAt, currentLocation: place?.coordinates, loading, refresh,
  };
}

const WeatherContext = createContext<ReturnType<typeof useConditions> | null>(null);

export function WeatherProvider({ children }: React.PropsWithChildren) {
  const value = useConditions();
  return <WeatherContext.Provider value={value}>{children}</WeatherContext.Provider>;
}

export function useWeather() {
  const value = useContext(WeatherContext);
  if (!value) throw new Error('Missing WeatherProvider');
  return value;
}
