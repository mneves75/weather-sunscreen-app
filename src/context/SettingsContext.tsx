import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { UserPreferences } from '@/src/types';
import i18n from '@/src/i18n';
import { readSettings, SETTINGS_STORAGE_KEY } from './settingsStorage';

const defaults: UserPreferences = {
  skinType: 'medium', temperatureUnit: 'celsius', speedUnit: 'kmh', pressureUnit: 'hPa',
  notificationsEnabled: false, uvAlerts: false, weatherAlerts: false, locale: 'en', timeFormat: 'system',
};
const choices: { [K in keyof UserPreferences]: UserPreferences[K][] } = {
  skinType: ['very-fair', 'fair', 'medium', 'olive', 'brown', 'black'],
  temperatureUnit: ['celsius', 'fahrenheit'], speedUnit: ['kmh', 'mph', 'ms'],
  pressureUnit: ['hPa', 'inHg', 'mmHg'], timeFormat: ['system', '12h', '24h'],
  locale: ['en', 'pt-BR'], notificationsEnabled: [true, false], uvAlerts: [true, false], weatherAlerts: [true, false],
};

async function restore() {
  const raw = await readSettings();
  const language = raw?.locale ?? await AsyncStorage.getItem('@WeatherSunscreen:language');
  const preferences = { ...defaults };
  for (const key of Object.keys(choices) as (keyof UserPreferences)[]) {
    const value = raw?.[key] ?? (key === 'locale' ? language : undefined);
    if ((choices[key] as unknown[]).includes(value)) Object.assign(preferences, { [key]: value });
  }
  return preferences;
}

function useStoredSettings() {
  // Undefined is loading. Null keeps a failed read distinct from a successful first launch.
  const [stored, setStored] = useState<UserPreferences | null>();
  const [attempt, setAttempt] = useState(0);
  const [saveFailed, setFailed] = useState(false);
  const pending = useRef<Promise<UserPreferences | null>>(Promise.resolve(null));
  useEffect(() => {
    let mounted = true;
    pending.current = restore().catch(() => null).then(next => {
      if (mounted) {
        setStored(next);
        if (next) void i18n.changeLanguage(next.locale);
      }
      return next;
    });
    return () => { mounted = false; };
  }, [attempt]);
  const save = useCallback((patch: Partial<UserPreferences>) => {
    const before = pending.current;
    const write = before.then(async previous => {
      if (!previous) throw new Error('Settings unavailable');
      const next = { ...previous, ...patch };
      await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      if (i18n.language !== next.locale) await i18n.changeLanguage(next.locale);
      setStored(next);
      setFailed(false);
      return next;
    });
    // Report failure to the caller, but base the next edit on the last confirmed settings.
    pending.current = write.catch(() => {
      setFailed(true);
      return before;
    });
    return write;
  }, []);
  const updatePreference = useCallback(<K extends keyof UserPreferences,>(key: K, value: UserPreferences[K]) =>
    save({ [key]: value }).then(() => true, () => false), [save]);
  return {
    preferences: stored ?? defaults, updatePreference, resetPreferences: () => save(defaults), saveFailed,
    isLoading: stored === undefined, restoreFailed: stored === null, retryRestore: () => setAttempt(n => n + 1),
  };
}

const SettingsContext = createContext<ReturnType<typeof useStoredSettings> | null>(null);
export function SettingsProvider({ children }: React.PropsWithChildren) {
  return <SettingsContext.Provider value={useStoredSettings()}>{children}</SettingsContext.Provider>;
}
export function useSettings() {
  const settings = useContext(SettingsContext);
  if (!settings) throw new Error('Missing SettingsProvider');
  return settings;
}
