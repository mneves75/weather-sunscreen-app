import AsyncStorage from '@react-native-async-storage/async-storage';
import { renderHook } from '@testing-library/react-native';
import { SettingsProvider, useSettings } from '../../context/SettingsContext';
import i18n from '../index';

it('starts in the reset locale even if the language cache is stale', async () => {
  await AsyncStorage.setItem('@WeatherSunscreen:language', 'pt-BR');
  await AsyncStorage.setItem('@WeatherSunscreen:settings', JSON.stringify({ locale: 'en' }));
  await i18n.changeLanguage('pt-BR');
  const { result } = await renderHook(useSettings, { wrapper: SettingsProvider });
  expect(result.current.preferences.locale).toBe('en');
  expect(i18n.language).toBe('en');
});
