import { useSettings } from '@/src/context/SettingsContext';
import { useWeather } from '@/src/context/WeatherContext';
import { getSPFRecommendation, getUVLevelLabel } from '@/src/utils/uv';

export function useUVIndex() {
  const { uvIndex } = useWeather();
  const { preferences: { locale, skinType }, isLoading, restoreFailed } = useSettings();
  return {
    uvIndex, locale,
    spfRecommendation: uvIndex && !isLoading && !restoreFailed ? getSPFRecommendation(uvIndex.value, skinType) : null,
    uvLevelLabel: uvIndex ? getUVLevelLabel(uvIndex.level, locale) : '',
  };
}
