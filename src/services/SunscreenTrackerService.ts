import type { SunscreenApplication, SunscreenState } from '@/src/types/sunscreen';
import type { WeatherData } from '@/src/types/weather';

export const emptyTimer: SunscreenState = { currentApplication: null, isSwimming: false };

// Scheduling policy only. No interval indicates that skin is safe from exposure.
function reminderMinutes(uv: number, humidity: number, isSwimming: boolean) {
  const base = uv >= 11 ? 45 : uv >= 8 ? 60 : uv >= 6 ? 90 : 120;
  const earlier = humidity > 80 ? 30 : humidity > 60 ? 15 : 0;
  const adjusted = base - earlier - (isSwimming ? 60 : 0);
  return adjusted < 30 ? 30 : isSwimming && adjusted > 40 ? 40 : adjusted;
}

export function startTimer(weather: WeatherData | null, isSwimming: boolean, appliedAt = Date.now()): SunscreenState {
  const reading = weather?.uvIndex?.value;
  const uv = reading != null && Number.isFinite(reading) && reading >= 0 ? reading : null;
  const minutes = uv == null ? (isSwimming ? 40 : 120) : reminderMinutes(uv, weather?.current.humidity ?? 0, isSwimming);
  return {
    isSwimming,
    currentApplication: {
      appliedAt, reapplyAt: appliedAt + minutes * 60000, reapplicationMinutes: minutes,
      uvIndex: uv,
    },
  };
}

export function restoreTimer(raw: string | null, now = Date.now()): SunscreenState {
  if (!raw) return emptyTimer;
  const saved = JSON.parse(raw);
  const app: SunscreenApplication = saved?.currentApplication;
  const isSwimming = saved?.isSwimming === true;
  if (!app) return { currentApplication: null, isSwimming };
  if (![app.appliedAt, app.reapplyAt].every(Number.isFinite) ||
      (app.uvIndex !== null && (!Number.isFinite(app.uvIndex) || app.uvIndex < 0)) ||
      app.appliedAt > now || app.appliedAt < 0 || app.reapplyAt <= app.appliedAt) {
    return emptyTimer;
  }
  const reapplyAt = Math.min(app.reapplyAt, app.appliedAt + (isSwimming ? 40 : 120) * 60000);
  return { isSwimming, currentApplication: {
    ...app, reapplyAt, reapplicationMinutes: Math.ceil((reapplyAt - app.appliedAt) / 60000),
  } };
}
