/**
 * Sunscreen Context
 * Manages sunscreen application state, persistence, and notifications
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { logger } from '../services/LoggerService';
import { SunscreenTrackerService } from '../services/SunscreenTrackerService';
import { SunscreenApplication, SunscreenState } from '../types/sunscreen';
import { useWeather } from './WeatherContext';

const STORAGE_KEY = '@sunscreen_application';
const REMINDER_ID = 'sunscreen-reapply';

interface SunscreenContextValue extends SunscreenState {
  applySunscreen: (isSwimming?: boolean) => Promise<void>;
  clearApplication: () => Promise<void>;
  toggleSwimmingMode: () => Promise<void>;
  undo: (() => Promise<void>) | null;
  timeRemaining: number;
  timeRemainingFormatted: string;
  isLoading: boolean;
}

const SunscreenContext = createContext<SunscreenContextValue | undefined>(undefined);

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export const SunscreenProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { weatherData, uvIndex } = useWeather();
  const { t, i18n } = useTranslation();
  const [state, setState] = useState<SunscreenState>({
    currentApplication: null,
    alertActive: false,
    isSwimming: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  // Load persisted state on mount
  useEffect(() => {
    loadPersistedState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Request notification permissions on mount
  useEffect(() => {
    requestNotificationPermissions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update time remaining every minute
  useEffect(() => {
    if (state.currentApplication) {
      updateTimeRemaining();
      intervalRef.current = setInterval(updateTimeRemaining, 60000); // Every minute

      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };
    }
  }, [state.currentApplication]);

  // Check if reapplication is needed
  useEffect(() => {
    if (state.currentApplication && !state.alertActive) {
      const isNeeded = SunscreenTrackerService.isReapplicationNeeded(
        state.currentApplication.appliedAt,
        state.currentApplication.reapplyAt
      );

      if (isNeeded) {
        triggerReapplicationAlert();
      }
    }
  }, [timeRemaining, state.currentApplication, state.alertActive]);

  const loadPersistedState = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: SunscreenState = JSON.parse(stored);
        setState(parsed);
        logger.info('Loaded persisted sunscreen state', 'SUNSCREEN', { parsed });
      }
    } catch (error) {
      logger.error('Failed to load persisted state', error as Error, 'SUNSCREEN');
    } finally {
      setIsLoading(false);
    }
  };

  const [previous, setPrevious] = useState<SunscreenState | null>(null);
  const writing = useRef(false);
  const commit = useCallback(async (next: SunscreenState, restore: SunscreenState | null) => {
    if (writing.current) throw new Error('Sunscreen write in progress');
    writing.current = true;
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setPrevious(restore);
      setState(next);
      setTimeRemaining(next.currentApplication
        ? SunscreenTrackerService.getTimeRemaining(next.currentApplication.reapplyAt)
        : 0);
    } finally {
      writing.current = false;
    }
  }, []);

  const requestNotificationPermissions = async () => {
    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        logger.warn('Notification permissions not granted', 'SUNSCREEN');
      }
    } catch (error) {
      logger.error('Failed to request notification permissions', error as Error, 'SUNSCREEN');
    }
  };

  const updateTimeRemaining = () => {
    if (state.currentApplication) {
      const remaining = SunscreenTrackerService.getTimeRemaining(
        state.currentApplication.reapplyAt
      );
      setTimeRemaining(remaining);
    } else {
      setTimeRemaining(0);
    }
  };

  const scheduleNotification = async (reapplyAt?: number) => {
    try {
      await Notifications.cancelScheduledNotificationAsync(REMINDER_ID);
      // Older releases let Expo assign random identifiers.
      const legacyReminders = ['en', 'pt-BR'].map(lng => ({
        title: t('sunscreen.reapplyNotification.title', { lng }),
        body: t('sunscreen.reapplyNotification.body', { lng }),
      }));
      const scheduled = await Notifications.getAllScheduledNotificationsAsync();
      for (const request of scheduled) {
        const legacy = legacyReminders.some(({ title, body }) =>
          request.content.title === title && request.content.body === body);
        if (request.identifier !== REMINDER_ID && legacy) {
          await Notifications.cancelScheduledNotificationAsync(request.identifier);
        }
      }

      if (!reapplyAt || reapplyAt <= Date.now()) return;

      const title = t('sunscreen.reapplyNotification.title', '☀️ Sunscreen Reapplication');
      const body = t(
        'sunscreen.reapplyNotification.body',
        "It's time to reapply your sunscreen for continued protection!"
      );

      await Notifications.scheduleNotificationAsync({
        identifier: REMINDER_ID,
        content: {
          title,
          body,
          sound: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: { 
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(reapplyAt) 
        },
      });

      logger.info('Scheduled reapplication notification', 'SUNSCREEN', { reapplyAt });
    } catch (error) {
      logger.error('Failed to schedule notification', error as Error, 'SUNSCREEN');
    }
  };

  // Keep reminder updates in write order, including a fast Undo.
  const reminders = useRef(Promise.resolve());
  const hadReminder = useRef(false);
  useEffect(() => {
    const due = state.currentApplication?.reapplyAt;
    if (!due && !hadReminder.current) return;
    hadReminder.current = !!due;
    reminders.current = reminders.current.then(() => scheduleNotification(due));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.currentApplication?.reapplyAt, i18n.language]);

  const triggerReapplicationAlert = () => {
    // Expiry is derived from the saved deadline, including on reload.
    setState(prev => ({ ...prev, alertActive: true }));
  };

  const applySunscreen = useCallback(
    async (isSwimming = false) => {
      if (!weatherData || weatherData.isSample || !uvIndex) {
        logger.warn('Cannot apply sunscreen without weather data', 'SUNSCREEN');
        throw new Error('Weather unavailable');
      }

      try {
        const now = Date.now();

        // Calculate reapplication time
        const calculation = SunscreenTrackerService.calculateReapplicationTime({
          uvIndex: uvIndex.value,
          temperature: weatherData.current.temperature,
          humidity: weatherData.current.humidity,
          cloudCover: weatherData.current.cloudCover || 0,
          isSwimming,
        });

        const reapplyAt = now + calculation.minutes * 60000;

        const application: SunscreenApplication = {
          appliedAt: now,
          uvIndex: uvIndex.value,
          temperature: weatherData.current.temperature,
          humidity: weatherData.current.humidity,
          cloudCover: weatherData.current.cloudCover || 0,
          reapplicationMinutes: calculation.minutes,
          reapplyAt,
        };

        const newState: SunscreenState = {
          currentApplication: application,
          alertActive: false,
          isSwimming,
        };

        await commit(newState, state);

        logger.info('Sunscreen applied', 'SUNSCREEN', { application, calculation });
      } catch (error) {
        logger.error('Failed to apply sunscreen', error as Error, 'SUNSCREEN');
        throw error;
      }
    },
    [weatherData, uvIndex, commit, state]
  );

  const clearApplication = () => commit({
    currentApplication: null,
    alertActive: false,
    isSwimming: false,
  }, state);

  const toggleSwimmingMode = () => commit({ ...state, isSwimming: !state.isSwimming }, null);

  const timeRemainingFormatted = SunscreenTrackerService.formatTimeRemaining(timeRemaining);

  const value: SunscreenContextValue = {
    ...state,
    applySunscreen,
    clearApplication,
    undo: previous ? () => commit(previous, null) : null,
    toggleSwimmingMode,
    timeRemaining,
    timeRemainingFormatted,
    isLoading,
  };

  return <SunscreenContext.Provider value={value}>{children}</SunscreenContext.Provider>;
};

export const useSunscreen = (): SunscreenContextValue => {
  const context = useContext(SunscreenContext);
  if (!context) {
    throw new Error('useSunscreen must be used within SunscreenProvider');
  }
  return context;
};

