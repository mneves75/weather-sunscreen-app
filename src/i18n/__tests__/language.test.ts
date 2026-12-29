import AsyncStorage from '@react-native-async-storage/async-storage';

it('starts in the reset locale even if the language cache is stale', async () => {
  await AsyncStorage.setItem('@WeatherSunscreen:language', 'pt-BR');
  await AsyncStorage.setItem('@WeatherSunscreen:settings', JSON.stringify({ locale: 'en' }));
  const i18n = require('../index').default;
  if (!i18n.isInitialized) await new Promise(resolve => i18n.on('initialized', resolve));
  expect(i18n.language).toBe('en');
});
