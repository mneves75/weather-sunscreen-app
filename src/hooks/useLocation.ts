import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import type { Coordinates, Location as Place } from '@/src/types/weather';

const LAST_LOCATION = '@WeatherSunscreen:lastLocation';
type Phase = 'restoring' | 'undetermined' | 'requesting' | 'denied' | 'unavailable' | 'ready';
type Position = { place: Place | null; phase: Phase; saved: boolean };

function valid(point?: Coordinates): point is Coordinates {
  return !!point && Number.isFinite(point.latitude) && Math.abs(point.latitude) <= 90 &&
    Number.isFinite(point.longitude) && Math.abs(point.longitude) <= 180;
}

const LOCATION_DISTANCE_THRESHOLD_METERS = 150; // ~150m; avoids rapid updates when stationary
const foregroundOptions = {
  accuracy: Location.Accuracy.Balanced,
  // A foreground grant should not prompt Android users to change global location accuracy.
  mayShowUserSettingsDialog: false,
};

function toRadians(value: number): number {
  return value * (Math.PI / 180);
}

function calculateDistanceMeters(a: Coordinates, b: Coordinates): number {
  const earthRadius = 6371000; // meters
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);

  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);

  const haversine =
    sinDLat * sinDLat +
    sinDLon * sinDLon * Math.cos(lat1) * Math.cos(lat2);

  const c = 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));

  return earthRadius * c;
}

function hasSignificantChange(previous: Coordinates | null, next: Coordinates): boolean {
  if (!previous) {
    return true;
  }

  return calculateDistanceMeters(previous, next) >= LOCATION_DISTANCE_THRESHOLD_METERS;
}

let writes = Promise.resolve();

export function usePosition() {
  const [position, setPosition] = useState<Position>({ place: null, phase: 'restoring', saved: false });
  const retry = useRef<() => Promise<void>>(async () => {});
  useEffect(() => {
    let disposed = false;
    let revision = 0;
    let operation = 0;
    let acquiring = false;
    let subscription: Location.LocationSubscription | undefined;
    let place: Place | null = null;
    let saved = false;
    let deadline: ReturnType<typeof setTimeout> | undefined;
    const publish = (phase: Phase) => {
      if (!disposed) setPosition({ place, phase, saved });
    };
    const pause = () => {
      ++revision;
      ++operation;
      clearTimeout(deadline);
      acquiring = false;
      subscription?.remove();
      subscription = undefined;
    };
    const accept = async ({ coords }: Location.LocationObject) => {
      if (disposed || !valid(coords)) return;
      if (place && !hasSignificantChange(place.coordinates, coords)) {
        saved = false;
        publish('ready');
        return;
      }
      const id = ++revision;
      const coordinates = { latitude: coords.latitude, longitude: coords.longitude };
      saved = false;
      place = { coordinates };
      publish('ready');
      if (Platform.OS !== 'web') {
        const [result] = await Location.reverseGeocodeAsync(coordinates).catch(() => []);
        if (disposed || id !== revision) return;
        if (result) {
          place = { coordinates, city: result.city ?? result.district ?? undefined,
            country: result.country ?? undefined, timezone: result.timezone ?? undefined };
          publish('ready');
        }
      }
      const { coordinates: coordsToSave, ...details } = place;
      const value = JSON.stringify({ coords: coordsToSave, details });
      writes = writes.then(() => AsyncStorage.setItem(LAST_LOCATION, value)).catch(() => {});
    };
    async function watch(id: number) {
      if (subscription || Platform.OS === 'web') return;
      try {
        const token = await Location.watchPositionAsync({
          ...foregroundOptions, distanceInterval: LOCATION_DISTANCE_THRESHOLD_METERS, timeInterval: 60_000,
        }, fix => { if (id === operation) void accept(fix); });
        if (disposed || id !== operation) token.remove();
        else subscription = token;
      } catch {
        // The initial foreground reading remains usable without continuous updates.
      }
    }
    async function acquire(explicit = false) {
      if (disposed || acquiring) return;
      pause();
      const id = operation;
      acquiring = true;
      publish('requesting');
      try {
        const permission = await (explicit ? Location.requestForegroundPermissionsAsync() :
          Location.getForegroundPermissionsAsync());
        if (disposed || id !== operation) return;
        if (!permission.granted && permission.status !== 'granted') return publish(permission.status === 'undetermined' ? 'undetermined' : 'denied');
        const providers = await Location.getProviderStatusAsync();
        if (disposed || id !== operation) return;
        if (!providers.locationServicesEnabled) return publish('unavailable');
        // A balanced request can wait indefinitely on GPS-only Android devices.
        const gpsOnly = providers.gpsAvailable && providers.networkAvailable === false;
        const options = gpsOnly ? { ...foregroundOptions, accuracy: Location.Accuracy.High } : foregroundOptions;
        const timeout = new Promise<never>((_, reject) => {
          deadline = setTimeout(() => reject(new Error('Location timed out')), 12_000);
        });
        const fix = await Promise.race([
          Location.getCurrentPositionAsync(options), timeout,
        ]);
        if (disposed || id !== operation) return;
        if (!valid(fix.coords)) return publish('unavailable');
        void accept(fix);
        void watch(id);
      } catch {
        if (id === operation) publish('unavailable');
      } finally {
        if (id === operation) {
          clearTimeout(deadline);
          acquiring = false;
        }
      }
    }
    retry.current = () => acquire(true);
    const initial = operation;
    void AsyncStorage.getItem(LAST_LOCATION).then(raw => {
      if (!raw || disposed || operation !== initial) return;
      const record = JSON.parse(raw);
      const coords = record?.coords ?? record;
      const details = record?.details;
      if (valid(coords)) {
        place = { coordinates: { latitude: coords.latitude, longitude: coords.longitude },
          city: typeof details?.city === 'string' ? details.city : undefined,
          country: typeof details?.country === 'string' ? details.country : undefined,
          timezone: typeof details?.timezone === 'string' ? details.timezone : undefined };
        saved = true;
      }
    }).catch(() => {}).then(() => { if (initial === operation) void acquire(); });
    const listener = AppState.addEventListener('change', state => {
      if (state === 'background') pause();
      else if (state === 'active' && !subscription && !acquiring) void acquire();
    });
    return () => {
      disposed = true;
      pause();
      listener.remove();
    };
  }, []);
  const locate = useCallback(() => retry.current(), []);
  return { ...position, locate };
}
