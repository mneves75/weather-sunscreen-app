import React from 'react';
import * as Notifications from 'expo-notifications';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SunscreenProvider } from '../../../context/SunscreenContext';
import { SunscreenTracker } from '../SunscreenTracker';

let mockUV: { value: number } | null = null;
jest.mock('../../../context/WeatherContext', () => ({
  useWeather: () => ({ weatherData: { current: { temperature: 24, humidity: 50 } }, uvIndex: mockUV }),
}));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }) }));
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: async () => ({ status: 'granted' }),
  getAllScheduledNotificationsAsync: async () => [
    { identifier: 'other', content: { title: 'Weather alert' } },
    { identifier: 'collision', content: { title: 'sunscreen.reapplyNotification.title', body: 'Independent' } },
    { identifier: 'legacy', content: {
      title: 'sunscreen.reapplyNotification.title',
      body: 'sunscreen.reapplyNotification.body',
    } },
  ],
  cancelScheduledNotificationAsync: jest.fn(),
  cancelAllScheduledNotificationsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  AndroidNotificationPriority: { HIGH: 1 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('../../glass/GlassCard', () => ({ GlassCard: require('react-native').View }));
jest.mock('../../../theme/theme', () => ({
  useColors: () => ({}),
  useThemeTokens: () => require('../../../theme/tokens').tokens,
}));
jest.mock('../../../hooks/useHaptics', () => ({ useHaptics: () => ({ trigger: jest.fn() }) }));

const mount = async () => {
  render(<SunscreenProvider><SunscreenTracker /></SunscreenProvider>);
  await act(async () => {});
};
const press = (name: string) => fireEvent.press(screen.getByLabelText('sunscreen.' + name));
beforeEach(async () => {
  mockUV = { value: 4 };
  jest.useFakeTimers();
  await AsyncStorage.clear();
  jest.clearAllMocks();
});
afterEach(() => jest.useRealTimers());

it('prevents a new interval when the UV reading is unavailable', async () => {
  mockUV = null;
  await mount();
  expect(screen.getByLabelText('sunscreen.apply').props.accessibilityState.disabled).toBe(true);
  await act(async () => press('apply'));
  expect(await AsyncStorage.getItem('@sunscreen_application')).toBeNull();
});

it('locks immediately, delays the spinner and undoes only after storage confirms', async () => {
  await mount();
  let finish!: () => void;
  const save = jest.mocked(AsyncStorage.setItem).getMockImplementation()!;
  jest.mocked(AsyncStorage.setItem).mockImplementationOnce(async (key, value) => {
    await new Promise<void>(resolve => { finish = resolve; });
    await save(key, value);
  });
  press('apply');
  press('apply');
  await act(async () => { jest.advanceTimersByTime(149); });
  expect(AsyncStorage.setItem).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('progressbar')).toBeNull();
  expect(screen.queryByText('sunscreen.undo')).toBeNull();
  act(() => jest.advanceTimersByTime(51));
  expect(screen.getByRole('progressbar')).toBeTruthy();
  await act(async () => finish());
  expect(screen.getByText('sunscreen.saved')).toBeTruthy();
  expect(await AsyncStorage.getItem('@sunscreen_application')).toContain('reapplyAt');
  await act(async () => press('undo'));
  screen.unmount();
  await mount();
  expect(screen.getByLabelText('sunscreen.apply')).toBeTruthy();
});

it('keeps the last saved timer through failed writes and restores it after clear and reload', async () => {
  await mount();
  await act(async () => press('apply'));
  const saved = await AsyncStorage.getItem('@sunscreen_application');
  jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('full'));
  await act(async () => press('clear'));
  expect(screen.getByText('sunscreen.saveError')).toBeTruthy();
  await act(async () => press('clear'));
  jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('full'));
  await act(async () => press('undo'));
  expect(screen.getByText('sunscreen.saveError')).toBeTruthy();
  expect(screen.getByLabelText('sunscreen.apply')).toBeTruthy();
  await act(async () => press('undo'));
  expect(await AsyncStorage.getItem('@sunscreen_application')).toEqual(saved);
  screen.unmount();
  await mount();
  expect(screen.getByLabelText('sunscreen.reapply')).toBeTruthy();
});

it('undo after reapplication targets the latest write', async () => {
  await mount();
  await act(async () => press('apply'));
  const first = await AsyncStorage.getItem('@sunscreen_application');
  act(() => jest.advanceTimersByTime(60000));
  await act(async () => press('reapply'));
  expect(await AsyncStorage.getItem('@sunscreen_application')).not.toEqual(first);
  await act(async () => press('undo'));
  expect(await AsyncStorage.getItem('@sunscreen_application')).toEqual(first);
  expect(screen.queryByText('sunscreen.undo')).toBeNull();
});

it('keeps unrelated notifications when undo follows a slow reminder', async () => {
  await mount();
  let finish!: (id: string) => void;
  jest.mocked(Notifications.scheduleNotificationAsync).mockImplementationOnce(() =>
    new Promise(resolve => { finish = resolve; }));
  await act(async () => press('apply'));
  await act(async () => press('undo'));
  await act(async () => finish('sunscreen-reapply'));
  expect(Notifications.cancelAllScheduledNotificationsAsync).not.toHaveBeenCalled();
  expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalledWith('other');
  expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalledWith('collision');
  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('legacy');
  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('sunscreen-reapply');
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
});
