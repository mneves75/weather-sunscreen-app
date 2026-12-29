import type { SunscreenApplication, SunscreenState } from '@/src/types/sunscreen';
import type { WeatherData } from '@/src/types/weather';

export const emptyTimer: SunscreenState = { currentApplication: null, isSwimming: false };

export function startTimer(weather: WeatherData, isSwimming: boolean, appliedAt = Date.now()): SunscreenState {
  const uv = weather.uvIndex?.value;
  if (uv === undefined || !Number.isFinite(uv) || uv < 0) throw new Error('Missing UV');
  // These are prompts, never estimates of a safe exposure time. Cloud cover cannot extend them.
  const minutes = isSwimming ? 40 : uv >= 11 ? 45 : uv >= 8 ? 60 : uv >= 6 ? 90 : 120;
  return {
    isSwimming,
    currentApplication: {
      appliedAt, reapplyAt: appliedAt + minutes * 60000, reapplicationMinutes: minutes,
      uvIndex: uv, temperature: weather.current.temperature, humidity: weather.current.humidity,
      cloudCover: weather.current.cloudCover,
    },
  };
}

export function restoreTimer(raw: string | null, now = Date.now()): SunscreenState {
  if (!raw) return emptyTimer;
  const saved = JSON.parse(raw);
  const app: SunscreenApplication = saved?.currentApplication;
  const isSwimming = saved?.isSwimming === true;
  if (!app) return { currentApplication: null, isSwimming };
  if (![app.appliedAt, app.reapplyAt, app.uvIndex].every(Number.isFinite) ||
      app.appliedAt > now || app.appliedAt < 0 || app.reapplyAt <= app.appliedAt || app.uvIndex < 0) {
    return emptyTimer;
  }
  const reapplyAt = Math.min(app.reapplyAt, app.appliedAt + (isSwimming ? 40 : 120) * 60000);
  return { isSwimming, currentApplication: {
    ...app, reapplyAt, reapplicationMinutes: Math.ceil((reapplyAt - app.appliedAt) / 60000),
  } };
}
