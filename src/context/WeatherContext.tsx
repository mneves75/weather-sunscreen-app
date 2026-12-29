import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { usePosition } from '@/src/hooks/useLocation';
import { locationKey, weatherService, type Snapshot } from '@/src/services/WeatherService';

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
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void refresh(false);
    }, 5 * 60_000);
    return () => {
      ++request.current;
      listener.remove();
      clearInterval(timer);
    };
  }, [key, refresh]);
  useEffect(() => () => weatherService.cancel(), []);

  const current = key === reading?.key ? reading : undefined;
  const snapshot = current?.snapshot;
  const data = snapshot?.data;
  const loading = position.phase === 'restoring' || (!place && position.phase === 'requesting')
    || (!!place && (!current || current.busy));
  const location = useMemo(() => place && {
    ...place, timezone: data?.weather.location.timezone ?? place.timezone,
  }, [place, data]);
  const weatherData = useMemo(() => data && location ? {
    ...data.weather, location, uvIndex: snapshot?.source === 'live' ? data.weather.uvIndex : undefined,
  } : null, [data, location, snapshot]);
  const forecast = useMemo(() => data?.days.length && location ?
    { days: data.days, location, updatedAt: data.weather.current.timestamp } : null, [data, location]);
  return {
    position, weatherData, forecast, uvIndex: weatherData?.uvIndex ?? null,
    source: snapshot?.source, currentLocation: place?.coordinates, loading, refresh,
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
