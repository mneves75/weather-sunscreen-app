import Cloud from 'lucide-react-native/icons/cloud';
import CloudFog from 'lucide-react-native/icons/cloud-fog';
import CloudLightning from 'lucide-react-native/icons/cloud-lightning';
import CloudRain from 'lucide-react-native/icons/cloud-rain';
import CloudSun from 'lucide-react-native/icons/cloud-sun';
import Droplets from 'lucide-react-native/icons/droplets';
import Moon from 'lucide-react-native/icons/moon';
import Snowflake from 'lucide-react-native/icons/snowflake';
import Sun from 'lucide-react-native/icons/sun';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useWeather } from '@/src/context/WeatherContext';
import { useSettings } from '@/src/context/SettingsContext';
import { useWeatherUnits } from '@/src/hooks/useWeatherUnits';
import { useColors } from '@/src/theme/theme';
import type { ForecastDay, WeatherCondition } from '@/src/types';
import { Copy, s } from '../ui/Layout';

export function ConditionIcon({ condition, size = 26 }: { condition?: WeatherCondition; size?: number }) {
  const colors = useColors();
  const code = condition?.id;
  const Glyph = code === 0 ? condition?.icon.endsWith('n') ? Moon : Sun :
    code === 1 || code === 2 ? CloudSun : code === 45 || code === 48 ? CloudFog :
    code && code >= 95 ? CloudLightning : code && (code >= 71 && code <= 77 || code === 85 || code === 86) ? Snowflake :
    code && code >= 51 ? CloudRain : Cloud;
  return <Glyph size={size} color={colors.primary} />;
}

function Horizon() {
  return <View pointerEvents="none" style={styles.art} accessible={false}>
    <Svg width="100%" height="100%" viewBox="0 0 260 220" preserveAspectRatio="xMaxYMax slice">
      <Circle cx="174" cy="94" r="90" fill="#8AD4B6" opacity={0.12} />
      <Circle cx="174" cy="94" r="69" fill="#C6E599" opacity={0.2} />
      <Circle cx="174" cy="94" r="49" fill="#FFD865" />
      <Path d="M76 160Q119 111 177 125T275 92V230H76Z" fill="#56AF9D" />
      <Path d="M31 174Q90 128 157 154T287 115V230H31Z" fill="#268678" />
      <Path d="M0 198Q110 131 192 176T280 156V230H0Z" fill="#106759" />
      <Path d="M0 214Q73 181 132 198T268 170V230H0Z" fill="#094A46" />
    </Svg>
  </View>;
}

export function Conditions() {
  const { t } = useTranslation();
  const { getTemperatureWithUnit } = useWeatherUnits();
  const { weatherData: data, forecast, position } = useWeather();
  const { preferences } = useSettings();
  const c = data?.current;
  const today = forecast?.days[0];
  const time = c && new Date(c.timestamp).toLocaleTimeString(preferences.locale, {
    hour: '2-digit', minute: '2-digit', timeZone: data?.location.timezone,
    hour12: preferences.timeFormat === 'system' ? undefined : preferences.timeFormat === '12h',
  });
  return <View style={styles.hero}>
    <Horizon />
    <View style={styles.content}>
      <Copy invert tone="label">{position.place?.city || t('ui.current')}{time ? '   ·   ' + time : ''}</Copy>
      <Text adjustsFontSizeToFit numberOfLines={1} style={styles.temp}>{c ? getTemperatureWithUnit(c.temperature) : '—'}</Text>
      <Copy tone="title" invert>{c ? t(c.condition.description) : t('common.loading')}</Copy>
      <Copy invert tone="label">{c?.feelsLike != null ? t('weatherCard.feelsLike', { value: getTemperatureWithUnit(c.feelsLike) }) : ' '}</Copy>
      <Copy invert tone="label">{today ? '↑ ' + getTemperatureWithUnit(today.temperature.max) + '     ↓ ' +
        getTemperatureWithUnit(today.temperature.min) : ' '}</Copy>
    </View>
  </View>;
}

export const ForecastRow = memo(function ForecastRow({ day }: { day?: ForecastDay }) {
  const { getTemperatureWithUnit: temp } = useWeatherUnits();
  const { t, i18n } = useTranslation();
  const colors = useColors();
  const date = day && new Date(day.date + 'T12:00:00').toLocaleDateString(i18n.language, { day: 'numeric', weekday: 'short' });
  const probability = day?.precipitation.probability;
  return <View style={styles.forecast}>
    <ConditionIcon condition={day?.condition} />
    <View style={s.flex}>
      <Copy>{date || '—'}</Copy>
      <Copy tone="small">{day ? t(day.condition.description) : ' '}</Copy>
    </View>
    <View style={styles.rain}><Droplets size={15} color={colors.primary} />
      <Copy tone="small">{probability == null ? '—' : probability + '%'}</Copy>
    </View>
    <View style={styles.temps}>
      <Copy tone="accent">{day ? temp(day.temperature.max) : '—'}</Copy>
      <Copy tone="small">{day ? temp(day.temperature.min) : ' '}</Copy>
    </View>
  </View>;
});

const styles = StyleSheet.create({
  hero: { borderRadius: 24, backgroundColor: '#094A46', overflow: 'hidden', minHeight: 228, justifyContent: 'center' },
  content: { padding: 22, width: '73%', gap: 4 },
  art: { width: '52%', maxWidth: 290, position: 'absolute', right: 0, top: 0, bottom: 0 },
  temp: { fontSize: 56, lineHeight: 66, color: '#fff', letterSpacing: -2.2, fontWeight: '500', fontVariant: ['tabular-nums'] },
  forecast: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62 },
  rain: { flexDirection: 'row', alignItems: 'center', gap: 4, minWidth: 55, justifyContent: 'flex-end' },
  temps: { alignItems: 'flex-end', minWidth: 54 },
});
