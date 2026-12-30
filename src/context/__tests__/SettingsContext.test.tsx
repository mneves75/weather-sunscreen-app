import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook } from '@testing-library/react-native';
import { SettingsProvider, useSettings } from '../SettingsContext';

it('saves rapid edits together and keeps them if reset fails', async () => {
  await AsyncStorage.clear();
  const { result } = await renderHook(useSettings, { wrapper: SettingsProvider });
  await act(async () => {
    await Promise.all([
      result.current.updatePreference('skinType', 'olive'),
      result.current.updatePreference('timeFormat', '24h'),
    ]);
  });
  const saved = await AsyncStorage.getItem('@WeatherSunscreen:settings');
  expect(JSON.parse(saved!)).toMatchObject({ skinType: 'olive', timeFormat: '24h' });
  jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('full'));
  await act(async () => {
    await expect(result.current.resetPreferences()).rejects.toThrow('full');
  });
  expect(result.current.preferences).toMatchObject({ skinType: 'olive', timeFormat: '24h' });
  await act(async () => { await result.current.resetPreferences(); });
  expect(result.current.preferences.skinType).toBe('medium');
  expect(JSON.parse((await AsyncStorage.getItem('@WeatherSunscreen:settings'))!)).toEqual(result.current.preferences);
});
