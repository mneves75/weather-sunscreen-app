import { useMemo } from 'react';
import { useSettings } from '@/src/context/SettingsContext';
import { convertPressure, convertSpeed, convertTemperature, formatPressure, formatSpeed } from '@/src/utils/units';

// Rows only depend on units. A refresh or a new GPS label should not invalidate the list.
export function useWeatherUnits() {
  const { preferences: { temperatureUnit, speedUnit, pressureUnit } } = useSettings();
  return useMemo(() => ({
    speedUnit,
    getTemperatureWithUnit(celsius?: number) {
      if (celsius == null) return '—';
      const value = convertTemperature(celsius, 'celsius', temperatureUnit);
      return Math.round(value) + (temperatureUnit === 'celsius' ? '°C' : '°F');
    },
    formatWindSpeed(kmh: number) {
      return formatSpeed(convertSpeed(kmh, 'kmh', speedUnit), speedUnit, speedUnit === 'ms' ? 2 : 1);
    },
    formatPressure(hPa: number) {
      return formatPressure(convertPressure(hPa, 'hPa', pressureUnit), pressureUnit);
    },
  }), [temperatureUnit, speedUnit, pressureUnit]);
}
