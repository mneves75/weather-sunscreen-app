import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook } from '@testing-library/react-native';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { SettingsProvider, useSettings } from '../SettingsContext';
import { SunscreenProvider, useSunscreen } from '../SunscreenContext';
import { MessagesProvider, useMessages } from '../MessagesContext';
import { usePosition } from '@/src/hooks/useLocation';
import { useUVIndex } from '@/src/hooks/useUVIndex';
import { useWeather } from '../WeatherContext';

jest.mock('../WeatherContext', () => ({ useWeather: jest.fn() }));
jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3, High: 4 }, getForegroundPermissionsAsync: jest.fn(), getCurrentPositionAsync: jest.fn(),
  getProviderStatusAsync: jest.fn(), watchPositionAsync: jest.fn(), reverseGeocodeAsync: jest.fn(),
}));
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(), getAllScheduledNotificationsAsync: jest.fn(async () => []), setBadgeCountAsync: jest.fn(async () => true),
  getPermissionsAsync: jest.fn(async () => ({ granted: true })),
  cancelScheduledNotificationAsync: jest.fn(async () => {}),
  scheduleNotificationAsync: jest.fn(async () => 'weather-sunscreen.reapply'),
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));

const key = '@WeatherSunscreen:settings';
const timerKey = '@sunscreen_application';
const TimerProviders = ({ children }: React.PropsWithChildren) =>
  <SettingsProvider><SunscreenProvider>{children}</SunscreenProvider></SettingsProvider>;
const observation = {
  source: 'live', liveAt: Date.now(), position: { saved: false, phase: 'ready' },
  weatherData: { current: { condition: { main: 'Clear' }, temperature: 22, cloudCover: 80, humidity: 76, windSpeed: 2, visibility: 5000 },
    uvIndex: { value: 9, level: 'very-high' } },
  forecast: { today: { precipitation: { probability: 89 } }, days: [{ precipitation: { probability: 89 } }] },
};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  jest.mocked(useWeather).mockReturnValue(observation as ReturnType<typeof useWeather>);
  await AsyncStorage.setItem(key, JSON.stringify({ notificationsEnabled: true, weatherAlerts: true, uvAlerts: true }));
});
afterEach(() => { jest.restoreAllMocks(); });

it('serializes two edits through a pending hydration and does not publish a failed write', async () => {
  const { result } = await renderHook(useSettings, { wrapper: SettingsProvider });
  await act(async () => {
    await Promise.all([result.current.updatePreference('locale', 'pt-BR'), result.current.updatePreference('temperatureUnit', 'fahrenheit')]);
  });
  const saved = JSON.parse((await AsyncStorage.getItem(key))!);
  expect(saved).toMatchObject({ locale: 'pt-BR', temperatureUnit: 'fahrenheit', notificationsEnabled: true });
  expect(result.current.preferences).toEqual(saved);
  jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('full'));
  await act(async () => { await result.current.updatePreference('locale', 'en'); });
  expect(result.current.saveFailed).toBe(true);
  expect(result.current.preferences).toEqual(saved);
});

it('arms exactly one saved timer, re-localizes it and leaves other notifications alone', async () => {
  jest.mocked(Notifications.getAllScheduledNotificationsAsync).mockResolvedValueOnce([
    { identifier: 'earlier', content: { title: '☀️ Reaplicar Protetor Solar',
      body: 'É hora de reaplicar o protetor solar para manter a proteção!' } },
    { identifier: 'other', content: { title: 'A different app feature' } },
    { identifier: 'sunscreen-reapply', content: { title: 'Earlier version' } },
    { identifier: 'collision', content: { title: '☀️ Reaplicar Protetor Solar', body: 'Other message' } },
  ] as Notifications.NotificationRequest[]);
  const { result } = await renderHook(() => ({ timer: useSunscreen(), settings: useSettings() }), { wrapper: TimerProviders });
  let release!: () => void;
  const write = new Promise<void>(resolve => { release = resolve; });
  jest.spyOn(AsyncStorage, 'setItem').mockReturnValueOnce(write);
  await act(async () => { void result.current.timer.apply(); });
  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  await act(async () => { release(); await write; });
  expect(result.current.timer.phase).toBe('armed');
  const calls = jest.mocked(Notifications.scheduleNotificationAsync).mock.calls;
  expect(calls).toHaveLength(1);
  expect(calls[0][0].identifier).toBe('weather-sunscreen.reapply');
  expect(calls[0][0].trigger).toMatchObject({ date: new Date(result.current.timer.currentApplication!.reapplyAt) });
  await act(async () => { await result.current.settings.updatePreference('locale', 'pt-BR'); });
  expect(calls).toHaveLength(2);
  expect(calls[1][0].content.title).toContain('reaplicar');
  await act(async () => { await result.current.timer.clear(); });
  expect(result.current.timer.phase).toBe('idle');
  expect(calls).toHaveLength(2);
  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('earlier');
  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('sunscreen-reapply');
  expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalledWith('collision');
  expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalledWith('other');
  expect(JSON.parse((await AsyncStorage.getItem('@sunscreen_application'))!).currentApplication).toBeNull();
});

it.each([key, timerKey])('preserves an existing reminder until a failed read of %s recovers', async unavailable => {
  const appliedAt = Date.now();
  const reapplyAt = appliedAt + 60 * 60_000;
  await AsyncStorage.setItem(key, JSON.stringify({ notificationsEnabled: true, skinType: 'fair' }));
  jest.mocked(useWeather).mockReturnValue({ ...observation, uvIndex: { value: 2, level: 'low' } } as ReturnType<typeof useWeather>);
  await AsyncStorage.setItem(timerKey, JSON.stringify({ currentApplication: { appliedAt, reapplyAt, uvIndex: 9 } }));
  const get = jest.mocked(AsyncStorage.getItem);
  const read = get.getMockImplementation()!;
  get.mockImplementation(k => k === unavailable ? Promise.reject(new Error('temporarily unavailable')) : read(k));
  try {
    const { result } = await renderHook(() => ({ ...useSunscreen(), ...useUVIndex() }), { wrapper: TimerProviders });
    expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(result.current.phase).toBe('unavailable');
    expect(result.current.spfRecommendation).toBe(unavailable === key ? null : 50);
    get.mockImplementation(read);
    await act(async () => { result.current.retryRestore(); });
    expect(result.current.phase).toBe('armed');
    expect(result.current.spfRecommendation).toBe(50);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(jest.mocked(Notifications.scheduleNotificationAsync).mock.calls[0][0].trigger)
      .toMatchObject({ date: new Date(reapplyAt) });
  } finally {
    get.mockImplementation(read);
  }
});

it('uses the current clock when a tap precedes the foreground render', async () => {
  const clock = jest.spyOn(Date, 'now').mockReturnValue(100);
  jest.mocked(useWeather).mockReturnValue({ ...observation, liveAt: 100 } as ReturnType<typeof useWeather>);
  const { result } = await renderHook(useSunscreen, { wrapper: TimerProviders });
  await act(async () => { await result.current.apply(); });
  expect(result.current.currentApplication?.uvIndex).toBe(9);
  const original = await AsyncStorage.getItem(timerKey);
  clock.mockReturnValue(300_100);
  await act(async () => { expect(await result.current.apply()).toBe(false); });
  expect(await AsyncStorage.getItem(timerKey)).toBe(original);
  expect(result.current.currentApplication?.uvIndex).toBe(9);
});

it('preserves a saved offline timer without creating a new one and lets the due notification fire', async () => {
  jest.useFakeTimers();
  try {
    jest.mocked(useWeather).mockReturnValue({ weatherData: null } as ReturnType<typeof useWeather>);
    const appliedAt = Date.now();
    await AsyncStorage.setItem(timerKey, JSON.stringify({ isSwimming: false, currentApplication: {
      appliedAt, reapplyAt: appliedAt + 7200000, reapplicationMinutes: 120, uvIndex: null,
    } }));
    const { result } = await renderHook(useSunscreen, { wrapper: TimerProviders });
    expect(result.current.phase).toBe('armed');
    await act(async () => { expect(await result.current.apply()).toBe(false); });
    expect(result.current.currentApplication).toMatchObject({ uvIndex: null, reapplicationMinutes: 120, appliedAt });
    const prior = jest.mocked(Notifications.cancelScheduledNotificationAsync).mock.calls.length;
    // Flush React after each one-shot timeout, as happens between foreground minute ticks.
    for (let minute = 0; minute < 120; minute++) {
      await act(async () => { await jest.advanceTimersByTimeAsync(60_000); });
    }
    expect(result.current.phase).toBe('due');
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(prior);
  } finally {
    jest.useRealTimers();
  }
});

it('evaluates real rain and UV once and keeps unread counts consistent across mutations', async () => {
  const wrapper = ({ children }: React.PropsWithChildren) =>
    <SettingsProvider><MessagesProvider>{children}</MessagesProvider></SettingsProvider>;
  const { result, rerender } = await renderHook(useMessages, { wrapper });
  expect(result.current.unreadCount).toBe(2);
  expect(result.current.messages.map(m => m.category).sort()).toEqual(['uv-alert', 'weather-alert']);
  expect(result.current.messages.find(m => m.category === 'weather-alert')?.body).toContain('89%');
  const ids = result.current.messages.map(item => item.id);
  await act(async () => { await Promise.all([result.current.markAsRead([ids[0]]), result.current.deleteMessages([ids[1]])]); });
  jest.mocked(useWeather).mockReturnValue({ ...observation, weatherData: { ...observation.weatherData } } as ReturnType<typeof useWeather>);
  await rerender(undefined);
  expect(result.current.messages).toHaveLength(1);
  expect(result.current.unreadCount).toBe(0);
  expect(JSON.parse((await AsyncStorage.getItem('@WeatherSunscreen:messages'))!)).toEqual(result.current.messages);
});

it('suppresses disabled, stale and tomorrow-only alerts', async () => {
  const wrapper = ({ children }: React.PropsWithChildren) =>
    <SettingsProvider><MessagesProvider>{children}</MessagesProvider></SettingsProvider>;
  jest.mocked(useWeather).mockReturnValue({ ...observation, source: 'stale' } as ReturnType<typeof useWeather>);
  const first = await renderHook(useMessages, { wrapper });
  expect(first.result.current.ready).toBe(true);
  expect(first.result.current.messages).toEqual([]);
  await first.unmount();
  jest.mocked(useWeather).mockReturnValue({ ...observation, position: { saved: true, phase: 'requesting' } } as ReturnType<typeof useWeather>);
  const restoring = await renderHook(useMessages, { wrapper });
  expect(restoring.result.current.messages).toEqual([]);
  await restoring.unmount();
  jest.mocked(useWeather).mockReturnValue({
    ...observation, forecast: { ...observation.forecast, today: undefined },
  } as ReturnType<typeof useWeather>);
  const tomorrowOnly = await renderHook(useMessages, { wrapper });
  expect(tomorrowOnly.result.current.messages.map(m => m.category)).toEqual(['uv-alert']);
  await tomorrowOnly.unmount();
  await AsyncStorage.removeItem('@WeatherSunscreen:messages');
  await AsyncStorage.setItem(key, '{}');
  jest.mocked(useWeather).mockReturnValue(observation as ReturnType<typeof useWeather>);
  const second = await renderHook(useMessages, { wrapper });
  expect(second.result.current.ready).toBe(true);
  expect(second.result.current.messages).toEqual([]);
});

it('restores valid flat legacy coordinates even when access is denied', async () => {
  const coordinates = { latitude: 0, longitude: -46.63 };
  await AsyncStorage.setItem('@WeatherSunscreen:lastLocation', JSON.stringify(coordinates));
  jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue({ status: 'denied', granted: false } as Location.PermissionResponse);
  const { result } = await renderHook(usePosition);
  expect(result.current).toMatchObject({ phase: 'denied', saved: true, place: { coordinates } });
  expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
});

it('keeps the original coordinates and city for a stationary fix after restoration', async () => {
  const coords = { latitude: 1, longitude: 20 };
  await AsyncStorage.setItem('@WeatherSunscreen:lastLocation', JSON.stringify({ coords, details: { city: 'A' } }));
  jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue({ granted: true } as Location.PermissionResponse);
  jest.mocked(Location.getProviderStatusAsync).mockResolvedValue({
    locationServicesEnabled: true, backgroundModeEnabled: false, gpsAvailable: true, networkAvailable: false,
  });
  jest.mocked(Location.getCurrentPositionAsync).mockResolvedValue({ coords: { ...coords, latitude: 1.0001 } } as Location.LocationObject);
  jest.mocked(Location.watchPositionAsync).mockResolvedValueOnce({ remove: jest.fn() });
  const { result } = await renderHook(usePosition);
  expect(result.current).toMatchObject({ saved: false, phase: 'ready', place: { city: 'A', coordinates: coords } });
  expect(Location.getCurrentPositionAsync).toHaveBeenCalledWith({ accuracy: Location.Accuracy.High, mayShowUserSettingsDialog: false });
  expect(Location.watchPositionAsync).toHaveBeenCalledWith(expect.objectContaining({ accuracy: Location.Accuracy.Balanced }), expect.any(Function));
  expect(Location.reverseGeocodeAsync).not.toHaveBeenCalled();
});

it('removes a watcher that arrived after unmount and rejects stale geocodes', async () => {
  const fix = (latitude: number) => ({ coords: { latitude, longitude: 20 } }) as Location.LocationObject;
  jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue({ granted: true } as Location.PermissionResponse);
  jest.mocked(Location.getProviderStatusAsync).mockResolvedValue({ locationServicesEnabled: true, backgroundModeEnabled: false });
  jest.mocked(Location.getCurrentPositionAsync).mockResolvedValue(fix(1));
  let finish!: (value: Location.LocationSubscription) => void;
  let first!: (value: Location.LocationGeocodedAddress[]) => void;
  jest.mocked(Location.reverseGeocodeAsync).mockImplementationOnce(() => new Promise(resolve => { first = resolve; }))
    .mockResolvedValueOnce([{ city: 'B' } as Location.LocationGeocodedAddress]);
  jest.mocked(Location.watchPositionAsync).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  const { result, unmount } = await renderHook(usePosition);
  const listener = jest.mocked(Location.watchPositionAsync).mock.calls[0][1];
  await act(async () => { listener(fix(2)); });
  await act(async () => { first([{ city: 'A' } as Location.LocationGeocodedAddress]); });
  expect(result.current.place?.city).toBe('B');
  expect(result.current.place?.coordinates.latitude).toBe(2);
  await unmount();
  const remove = jest.fn();
  await act(async () => { finish({ remove }); });
  expect(remove).toHaveBeenCalledTimes(1);
});

it('does not automatically reenter GPS acquisition after a failed attempt', async () => {
  jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue({ granted: true } as Location.PermissionResponse);
  jest.mocked(Location.getProviderStatusAsync).mockResolvedValue({ locationServicesEnabled: true, backgroundModeEnabled: false });
  jest.mocked(Location.getCurrentPositionAsync).mockRejectedValue(new Error('GPS unavailable'));
  const { result, rerender } = await renderHook(usePosition);
  await rerender(undefined);
  expect(result.current.phase).toBe('unavailable');
  expect(Location.getCurrentPositionAsync).toHaveBeenCalledTimes(1);
  expect(Location.watchPositionAsync).not.toHaveBeenCalled();
});
