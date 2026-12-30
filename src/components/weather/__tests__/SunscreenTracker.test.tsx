import React from 'react';
import * as Notifications from 'expo-notifications';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SunscreenProvider } from '../../../context/SunscreenContext';
import { SettingsProvider } from '../../../context/SettingsContext';
import { SunscreenTracker } from '../SunscreenTracker';

let mockUV: { value: number } | null = null;
jest.mock('../../../context/WeatherContext', () => ({
  useWeather: () => ({ liveAt: Date.now(), weatherData: { current: { humidity: 50 }, uvIndex: mockUV }, uvIndex: mockUV }),
}));
jest.mock('expo-router', () => ({ useRouter: () => ({}) }));
jest.mock('../../../services/Haptics', () => ({ confirmSave: jest.fn() }));
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: async () => ({ granted: true }),
  getAllScheduledNotificationsAsync: async () => [
    { identifier: 'other', content: { title: 'Weather alert' } },
    { identifier: 'collision', content: { title: 'sunscreen.reapplyNotification.title', body: 'Independent' } },
  ],
  cancelScheduledNotificationAsync: jest.fn(),
  cancelAllScheduledNotificationsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  AndroidNotificationPriority: { HIGH: 1 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));
jest.mock('../../../theme/theme', () => ({
  useColors: () => ({}), useTheme: () => ({ colors: {} }),
}));

const mount = () => render(<SettingsProvider><SunscreenProvider><SunscreenTracker /></SunscreenProvider></SettingsProvider>);
const press = (name: string) => fireEvent.press(screen.getByLabelText(name));
beforeEach(async () => {
  mockUV = { value: 0 };
  jest.useFakeTimers();
  await AsyncStorage.clear();
  await AsyncStorage.setItem('@WeatherSunscreen:settings', JSON.stringify({ notificationsEnabled: true }));
  jest.clearAllMocks();
});
afterEach(() => jest.useRealTimers());

it('prevents a new interval when the UV reading is unavailable', async () => {
  mockUV = null;
  await mount();
  expect(screen.getByLabelText('Apply Sunscreen')).toBeDisabled();
  await press('Apply Sunscreen');
  expect(await AsyncStorage.getItem('@sunscreen_application')).toBeNull();
});

it('accepts UV zero, locks immediately, delays the spinner and undoes only after storage confirms', async () => {
  await mount();
  let finish!: () => void;
  const save = jest.mocked(AsyncStorage.setItem).getMockImplementation()!;
  jest.mocked(AsyncStorage.setItem).mockImplementationOnce(async (key, value) => {
    await new Promise<void>(resolve => { finish = resolve; });
    await save(key, value);
  });
  await press('Apply Sunscreen');
  await press('Apply Sunscreen');
  await act(async () => { jest.advanceTimersByTime(149); });
  expect(AsyncStorage.setItem).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('progressbar')).toBeNull();
  expect(screen.queryByText('Undo')).toBeNull();
  await act(async () => { jest.advanceTimersByTime(51); });
  expect(screen.getByRole('progressbar')).toBeTruthy();
  await act(async () => finish());
  expect(screen.getByText('Application saved')).toBeTruthy();
  expect(await AsyncStorage.getItem('@sunscreen_application')).toContain('reapplyAt');
  await press('Undo');
  await screen.unmount();
  await mount();
  expect(screen.getByLabelText('Apply Sunscreen')).toBeTruthy();
});

it('keeps the last saved timer through failed writes and restores it after clear and reload', async () => {
  await mount();
  await press('Apply Sunscreen');
  const saved = await AsyncStorage.getItem('@sunscreen_application');
  jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('full'));
  await press('Clear');
  expect(screen.getByText('Could not save the change. Try the action again.')).toBeTruthy();
  await press('Clear');
  jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('full'));
  await press('Undo');
  expect(screen.getByText('Could not save the change. Try the action again.')).toBeTruthy();
  expect(screen.getByLabelText('Apply Sunscreen')).toBeTruthy();
  await press('Undo');
  expect(await AsyncStorage.getItem('@sunscreen_application')).toEqual(saved);
  await screen.unmount();
  await mount();
  expect(screen.getByLabelText('Reapply Now')).toBeTruthy();
});

it('undo after reapplication targets the latest write', async () => {
  await mount();
  await press('Apply Sunscreen');
  const first = await AsyncStorage.getItem('@sunscreen_application');
  await act(async () => { jest.advanceTimersByTime(60000); });
  await press('Reapply Now');
  expect(await AsyncStorage.getItem('@sunscreen_application')).not.toEqual(first);
  await press('Undo');
  expect(await AsyncStorage.getItem('@sunscreen_application')).toEqual(first);
  expect(screen.queryByText('Undo')).toBeNull();
});

it('keeps unrelated notifications when undo follows a slow reminder', async () => {
  await mount();
  let finish!: (id: string) => void;
  jest.mocked(Notifications.scheduleNotificationAsync).mockImplementationOnce(() =>
    new Promise(resolve => { finish = resolve; }));
  await press('Apply Sunscreen');
  await press('Undo');
  jest.mocked(Notifications.cancelScheduledNotificationAsync).mockClear();
  await act(async () => { finish('weather-sunscreen.reapply'); });
  expect(Notifications.cancelAllScheduledNotificationsAsync).not.toHaveBeenCalled();
  expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalledWith('other');
  expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalledWith('collision');
  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('weather-sunscreen.reapply');
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
});
