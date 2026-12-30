import AsyncStorage from '@react-native-async-storage/async-storage';
import type { UserPreferences } from '@/src/types';

export const SETTINGS_STORAGE_KEY = '@WeatherSunscreen:settings';

export async function readSettings(): Promise<Partial<UserPreferences> | null> {
  const stored = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
  return stored ? JSON.parse(stored) : null;
}
