/**
 * Custom hook for accessing and managing UV index data
 */

import { useSettings } from '@/src/context/SettingsContext';
import { useWeather } from '@/src/context/WeatherContext';
import {
    getSPFRecommendation,
    getUVLevelColor,
    getUVLevelLabel,
    getUVRecommendations,
} from '@/src/utils';
import { useMemo } from 'react';

export function useUVIndex() {
  const { uvIndex, loading, refresh, currentLocation } = useWeather();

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
  
  // Get UV level color
  const uvLevelColor = useMemo(() => {
    if (!uvIndex) return null;
    return getUVLevelColor(uvIndex.level);
  }, [uvIndex]);
  
  // Get UV level label
  const uvLevelLabel = useMemo(() => {
    if (!uvIndex) return '';
    return getUVLevelLabel(uvIndex.level, preferences.locale);
  }, [uvIndex, preferences.locale]);

  const hourly = uvIndex?.hourly ?? [];
  const upcomingHourly = hourly.filter(point => point.timestamp >= (uvIndex?.timestamp ?? 0) - 3600000);
  const displayHourly = upcomingHourly.length > 0 ? upcomingHourly : hourly;

  return {
    uvIndex,
    isLoading: loading,
    refresh,
    hasLocation: !!currentLocation,
    
    // Computed values
    spfRecommendation,
    recommendations,
    uvLevelColor,
    uvLevelLabel,
    hourly,
    upcomingHourly,
    displayHourly,

    // User preferences
    skinType: preferences.skinType,
    locale: preferences.locale,
  };
}
