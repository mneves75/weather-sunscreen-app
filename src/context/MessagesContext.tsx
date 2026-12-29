import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { defaultRules, evaluateAlerts } from '@/src/services/AlertRuleEngine';
import { updateBadge } from '@/src/services/NotificationService';
import type { AlertRule, Message } from '@/src/types';
import { useSettings } from './SettingsContext';
import { useWeather } from './WeatherContext';

const INBOX = '@WeatherSunscreen:messages';
const RULES = '@WeatherSunscreen:alertRules';
type Inbox = { messages: Message[]; rules: AlertRule[] };

async function readInbox(): Promise<Inbox> {
  const [items, alerts] = await Promise.all([AsyncStorage.getItem(INBOX), AsyncStorage.getItem(RULES)]);
  const messages = items ? JSON.parse(items) : [];
  const rules = alerts ? JSON.parse(alerts) : defaultRules;
  if (!Array.isArray(messages) || !Array.isArray(rules)) throw new Error('Invalid inbox');
  return {
    messages: messages.filter(m => m && typeof m.id === 'string' && typeof m.title === 'string' &&
      typeof m.body === 'string' && (!m.expiresAt || m.expiresAt > Date.now())).slice(0, 500),
    rules,
  };
}

function useInbox() {
  const { preferences, isLoading } = useSettings();
  const { source, weatherData, forecast } = useWeather();
  const [inbox, setInbox] = useState<Inbox>();
  const [failed, setFailed] = useState(false);
  const pending = useRef<Promise<Inbox | undefined>>(Promise.resolve(undefined));
  const mutate = useCallback((change?: (current: Inbox) => Inbox) => {
    pending.current = pending.current.then(async previous => {
      try {
        const before = previous ?? await readInbox();
        const next = change ? change(before) : before;
        if (next.messages !== before.messages) await AsyncStorage.setItem(INBOX, JSON.stringify(next.messages));
        setInbox(next);
        if (next.rules !== before.rules) {
          try {
            await AsyncStorage.setItem(RULES, JSON.stringify(next.rules));
          } catch {
            setFailed(true);
            return next;
          }
        }
        setFailed(false);
        return next;
      } catch {
        setFailed(true);
        return previous;
      }
    });
    return pending.current;
  }, []);

  useEffect(() => { void mutate(); }, [mutate]);
  useEffect(() => {
    if (isLoading || source !== 'live' || !weatherData || !(preferences.weatherAlerts || preferences.uvAlerts)) return;
    const rain = forecast?.days[0]?.precipitation.probability;
    void mutate(current => {
      const alerts = evaluateAlerts(current.rules, weatherData, rain, preferences, current.messages);
      return alerts.messages.length ? {
        rules: alerts.rules, messages: [...alerts.messages, ...current.messages].slice(0, 500),
      } : current;
    });
  }, [source, weatherData, forecast, preferences, isLoading, mutate]);

  const messages = inbox?.messages ?? [];
  const unreadCount = messages.filter(m => !m.isRead).length;
  useEffect(() => {
    if (inbox && preferences.notificationsEnabled) void updateBadge(unreadCount).catch(() => {});
  }, [!!inbox, preferences.notificationsEnabled, unreadCount]);

  const markAsRead = useCallback((ids: string[]) => mutate(before => {
    const selected = new Set(ids);
    const messages = before.messages.map(m => !m.isRead && selected.has(m.id) ? { ...m, isRead: true } : m);
    return { ...before, messages };
  }), [mutate]);
  const deleteMessages = useCallback((ids: string[]) => mutate(before => {
    const selected = new Set(ids);
    return { ...before, messages: before.messages.filter(m => !selected.has(m.id)) };
  }), [mutate]);
  return { messages, unreadCount, failed, ready: !!inbox, markAsRead, deleteMessages, retry: mutate };
}

const MessagesContext = createContext<ReturnType<typeof useInbox> | null>(null);
export function MessagesProvider({ children }: React.PropsWithChildren) {
  return <MessagesContext.Provider value={useInbox()}>{children}</MessagesContext.Provider>;
}
export function useMessages() {
  const value = useContext(MessagesContext);
  if (!value) throw new Error('Missing MessagesProvider');
  return value;
}
