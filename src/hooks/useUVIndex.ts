/**
 * Custom hook for accessing and managing UV index data
 */

import { useSettings } from '@/src/context/SettingsContext';
import { useWeather } from '@/src/context/WeatherContext';
import {
    getSPFRecommendation,
    getUVLevelLabel,
    getUVRecommendations,
} from '@/src/utils';
import { useMemo } from 'react';

export function useUVIndex() {
  const { uvIndex } = useWeather();

  const { preferences } = useSettings();
  
  // Get personalized SPF recommendation
  const spfRecommendation = useMemo(() => {
    if (!uvIndex) return null;
    return getSPFRecommendation(uvIndex.value, preferences.skinType);
  }, [uvIndex, preferences.skinType]);
  
  // Get personalized recommendations
  const recommendations = useMemo(() => {
    if (!uvIndex) return [];
    return getUVRecommendations(
      uvIndex.value,
      preferences.skinType,
      preferences.locale
    );
  }, [uvIndex, preferences.skinType, preferences.locale]);
  
  // Get UV level label
  const uvLevelLabel = useMemo(() => {
    if (!uvIndex) return '';
    return getUVLevelLabel(uvIndex.level, preferences.locale);
  }, [uvIndex, preferences.locale]);

  const displayHourly = useMemo(() => {
    if (!uvIndex) return [];
    return uvIndex.hourly.filter(point => point.timestamp > uvIndex.timestamp - 3600000);
  }, [uvIndex]);

  return { uvIndex, spfRecommendation, recommendations, uvLevelLabel, displayHourly, locale: preferences.locale };
}
