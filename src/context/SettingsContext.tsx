/**
 * Settings context for user preferences
 */

import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserPreferences } from '@/src/types';
import { logger } from '@/src/services/LoggerService';

const SETTINGS_STORAGE_KEY = '@WeatherSunscreen:settings';

const DEFAULT_PREFERENCES: UserPreferences = {
  skinType: 'medium',
  temperatureUnit: 'celsius',
  speedUnit: 'kmh',
  pressureUnit: 'hPa',
  notificationsEnabled: false,
  uvAlerts: false,
  weatherAlerts: false,
  locale: 'en',
  timeFormat: 'system',
};

interface SettingsContextValue {
  preferences: UserPreferences;
  updatePreference: <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ) => Promise<boolean>;
  resetPreferences: () => Promise<void>;
  isLoading: boolean;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

interface SettingsProviderProps {
  children: React.ReactNode;
}

export function SettingsProvider({ children }: SettingsProviderProps) {
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [isLoading, setIsLoading] = useState(true);

  const { t } = useTranslation();
  const saved = useRef(DEFAULT_PREFERENCES);
  const writes = useRef(Promise.resolve());

  // Load preferences from storage
  useEffect(() => {
    async function loadPreferences() {
      try {
        const stored = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as UserPreferences;
          saved.current = { ...DEFAULT_PREFERENCES, ...parsed };
          setPreferences(saved.current);
          logger.info('Loaded user preferences', 'SETTINGS');
        }
      } catch (error) {
        logger.error('Failed to load preferences', error as Error, 'SETTINGS');
      } finally {
        setIsLoading(false);
      }
    }

    writes.current = loadPreferences();
  }, []);

  // Build each edit from the last confirmed write, even when React batches two taps.
  const savePreferences = useCallback((edit: (current: UserPreferences) => UserPreferences) => {
    const write = writes.current.then(async () => {
      const next = edit(saved.current);
      await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      saved.current = next;
      setPreferences(next);
    });
    writes.current = write.catch(error => {
      logger.error('Failed to save preferences', error as Error, 'SETTINGS');
    });
    return write;
  }, []);

  const updatePreference = useCallback(async <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ) => {
    try {
      await savePreferences(current => ({ ...current, [key]: value }));
      return true;
    } catch {
      Alert.alert(t('common.error'), t('settings.saveError'));
      return false;
    }
  }, [savePreferences, t]);

  const resetPreferences = useCallback(() => savePreferences(() => DEFAULT_PREFERENCES), [savePreferences]);

  const value: SettingsContextValue = {
    preferences,
    updatePreference,
    resetPreferences,
    isLoading,
  };

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

/**
 * Hook to access settings context
 */
export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
