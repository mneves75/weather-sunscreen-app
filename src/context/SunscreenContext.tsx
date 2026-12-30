import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useTranslation } from 'react-i18next';
import { emptyTimer, restoreTimer, startTimer } from '../services/SunscreenTrackerService';
import { replaceReminder } from '../services/NotificationService';
import { isFresh } from '../services/WeatherService';
import type { SunscreenState } from '../types/sunscreen';
import { useSettings } from './SettingsContext';
import { useWeather } from './WeatherContext';

const KEY = '@sunscreen_application';

function useTimer() {
  const { weatherData, liveAt } = useWeather();
  const settings = useSettings();
  const { preferences, isLoading } = settings;
  const { t } = useTranslation();
  const [timer, setTimer] = useState<SunscreenState | null>();
  const [attempt, setAttempt] = useState(0);
  const [now, setNow] = useState(Date.now);
  const [failed, setFailed] = useState(false);
  const [notificationFailed, setNotificationFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const writing = useRef(false);
  const deadline = timer?.currentApplication?.reapplyAt;
  const armed = !!deadline && deadline > now;

  useEffect(() => {
    let live = true;
    void AsyncStorage.getItem(KEY).then(raw => restoreTimer(raw)).catch(() => null)
      .then(value => { if (live) { setTimer(value); setNow(Date.now()); } });
    return () => { live = false; };
  }, [attempt]);
  useEffect(() => {
    if (!deadline || !armed) return;
    const update = () => setNow(Date.now());
    const subscription = AppState.addEventListener('change', update);
    const timeout = setTimeout(update, Math.max(0, (deadline - Date.now() - 1) % 60000 + 1));
    return () => { clearTimeout(timeout); subscription.remove(); };
  }, [deadline, armed, now]);

  const unavailable = timer === null || settings.restoreFailed;
  const ready = !!timer && !isLoading && !unavailable;
  function retryRestore() {
    if (settings.restoreFailed) settings.retryRestore();
    if (timer === null) setAttempt(n => n + 1);
  }
  const title = t('sunscreen.reapplyNotification.title');
  const body = t('sunscreen.reapplyNotification.body');
  useEffect(() => {
    if (!ready) return;
    let live = true;
    const at = preferences.notificationsEnabled ? deadline : undefined;
    void replaceReminder(at, title, body).then(
      () => { if (live) setNotificationFailed(false); },
      () => { if (live) setNotificationFailed(true); },
    );
    return () => { live = false; };
  }, [ready, preferences.notificationsEnabled, deadline, title, body]);

  async function commit(next: SunscreenState) {
    if (!ready || writing.current) return false;
    writing.current = true;
    setBusy(true);
    try {
      await AsyncStorage.setItem(KEY, JSON.stringify(next));
      setTimer(next);
      setNow(Date.now());
      setFailed(false);
      return true;
    } catch {
      setFailed(true);
      return false;
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }

  const remaining = deadline ? Math.max(0, Math.ceil((deadline - now) / 60000)) : 0;
  return {
    ...timer, busy: busy || !ready, failed, notificationFailed, remaining,
    phase: unavailable ? 'unavailable' : !ready ? 'restoring' : !deadline ? 'idle' : armed ? 'armed' : 'due',
    retryRestore,
    apply: () => {
      const at = Date.now();
      return commit(startTimer(isFresh(liveAt, at) ? weatherData : null, !!timer?.isSwimming, at));
    },
    clear: () => commit(emptyTimer),
    toggleSwimming: () => { if (!deadline) return commit({ ...emptyTimer, isSwimming: !timer?.isSwimming }); },
  };
}

const SunscreenContext = createContext<ReturnType<typeof useTimer> | null>(null);
export function SunscreenProvider({ children }: React.PropsWithChildren) {
  return <SunscreenContext.Provider value={useTimer()}>{children}</SunscreenContext.Provider>;
}

export function useSunscreen() {
  const state = useContext(SunscreenContext);
  if (!state) throw new Error('Missing SunscreenProvider');
  return state;
}
