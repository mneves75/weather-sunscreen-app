import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { UserPreferences } from '@/src/types';
import i18n from '@/src/i18n';

const KEY = '@WeatherSunscreen:settings';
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
  const [settings, language] = await Promise.all([
    AsyncStorage.getItem(KEY), AsyncStorage.getItem('@WeatherSunscreen:language'),
  ]);
  const raw = settings ? JSON.parse(settings) : {};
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
  const save = useCallback(async (patch: Partial<UserPreferences>) => {
    pending.current = pending.current.then(async previous => {
      if (!previous) return null;
      const next = { ...previous, ...patch };
      try {
        await AsyncStorage.setItem(KEY, JSON.stringify(next));
        if (i18n.language !== next.locale) await i18n.changeLanguage(next.locale);
        setStored(next);
        setFailed(false);
        return next;
      } catch {
        setFailed(true);
        return previous;
      }
    });
    await pending.current;
  }, []);
  const updatePreference = useCallback(<K extends keyof UserPreferences,>(key: K, value: UserPreferences[K]) =>
    save({ [key]: value }), [save]);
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
