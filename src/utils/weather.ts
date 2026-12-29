import { I18N_KEYS, type HumidityLevelKey, type WindLevelKey } from '@/src/types/i18n';

export function getHumidityLevel(humidity: number): HumidityLevelKey {
  if (!Number.isFinite(humidity)) {
    console.warn(`getHumidityLevel: Invalid humidity value ${humidity}, using comfortable default`);
    return I18N_KEYS.weather.humidityLevels.comfortable;
  }

  const clamped = Math.max(0, Math.min(100, humidity));

  if (clamped < 30) return I18N_KEYS.weather.humidityLevels.veryDry;
  if (clamped < 50) return I18N_KEYS.weather.humidityLevels.dry;
  if (clamped < 70) return I18N_KEYS.weather.humidityLevels.comfortable;
  if (clamped < 85) return I18N_KEYS.weather.humidityLevels.humid;
  return I18N_KEYS.weather.humidityLevels.veryHumid;
}

export function getWindDescription(speedKmh: number): WindLevelKey {
  if (!Number.isFinite(speedKmh) || speedKmh < 0) {
    console.warn(`getWindDescription: Invalid wind speed ${speedKmh}, using calm default`);
    return I18N_KEYS.weather.windLevels.calm;
  }

  const clamped = Math.min(200, speedKmh);

  if (clamped < 5) return I18N_KEYS.weather.windLevels.calm;
  if (clamped < 20) return I18N_KEYS.weather.windLevels.lightBreeze;
  if (clamped < 40) return I18N_KEYS.weather.windLevels.moderateBreeze;
  if (clamped < 60) return I18N_KEYS.weather.windLevels.strongWind;
  return I18N_KEYS.weather.windLevels.veryStrongWind;
}

