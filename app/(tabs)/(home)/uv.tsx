import { useMemo } from 'react';
import { FlashList } from '@shopify/flash-list';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Card, Copy, Row, Screen, s } from '@/src/components/ui/Layout';
import { DaylightArc } from '@/src/components/weather/DaylightArc';
import { SunscreenTracker } from '@/src/components/weather/SunscreenTracker';
import { UVIndexBar } from '@/src/components/weather/UVIndexBar';
import { useWeather } from '@/src/context/WeatherContext';
import { useUVIndex } from '@/src/hooks/useUVIndex';
import { useSettings } from '@/src/context/SettingsContext';
import { useColors } from '@/src/theme/theme';
import { getUVLevelLabel } from '@/src/utils/uv';

export default function UVScreen() {
  const { t } = useTranslation();
  const { forecast, weatherData, loading } = useWeather();
  const { uvIndex, spfRecommendation, locale } = useUVIndex();
  const hourly = useMemo(() => uvIndex?.hourly.filter(point => point.timestamp > uvIndex.timestamp - 3600000) ?? [], [uvIndex]);
  const { preferences, restoreFailed } = useSettings();
  const today = forecast?.today;
  const daylight = today?.daylight;
  const timeZone = weatherData?.location.timezone;
  const pending = loading && !weatherData;
  const colors = useColors();
  const placeholder = [styles.placeholder, { backgroundColor: colors.surfaceVariant }];
  const arc = today && weatherData && daylight?.sunrise && daylight.sunset ?
    <DaylightArc sunrise={daylight.sunrise} sunset={daylight.sunset} solarNoon={daylight.solarNoon}
      currentTime={today.date + 'T' + new Date(weatherData.current.timestamp).toLocaleTimeString('en-GB', { timeZone, hour12: false })}
      daylightDurationMinutes={daylight.daylightDuration} peakUV={today.uvIndex?.max} /> : null;
  return <Screen title={t('uv.title')} back weather fallback={<SunscreenTracker />}>
    <Card>
      <View style={styles.scale}>
        {uvIndex ? <UVIndexBar value={uvIndex.value} max={Math.max(11, uvIndex.value)} showLabel showScale /> :
          <View style={s.column}>
            <Copy>{t(pending ? 'common.loading' : 'ui.missingUV')}</Copy>
            {pending && <View style={placeholder} />}
          </View>}
      </View>
      <Row title={t('settings.skinType')} value={restoreFailed ? '—' :
        t('skinTypes.' + (preferences.skinType === 'very-fair' ? 'veryFair' : preferences.skinType))} to="/settings" />
      <Copy>{t('ui.advice')}</Copy>
      <View style={styles.spf}>
        {spfRecommendation ? <Copy tone="accent">{t('uv.spfBanner', { value: spfRecommendation })}</Copy> :
          pending && <View style={[placeholder, styles.short]} />}
      </View>
    </Card>
    {(pending || hourly.length > 0) && <Card>
      <Copy tone="title">{t('ui.hourly')}</Copy>
      <View style={styles.hours}>
        {pending ? <View style={s.row}>
          {[0, 1, 2, 3].map(index => <View key={index} style={[placeholder, s.flex, styles.hours]} />)}
        </View> : <FlashList horizontal data={hourly} keyExtractor={point => String(point.timestamp)}
          renderItem={({ item }) => <View style={styles.point}>
            <Copy tone="small">{new Date(item.timestamp).toLocaleTimeString(locale, {
              timeZone, hour: '2-digit', minute: '2-digit',
              hour12: preferences.timeFormat === 'system' ? undefined : preferences.timeFormat === '12h',
            })}</Copy>
            <Copy tone="title">{Math.round(item.value)}</Copy>
            <Copy tone="small">{getUVLevelLabel(item.level, locale)}</Copy>
          </View>} />}
      </View>
    </Card>}
    {pending || arc ? <Card>
      <View style={s.between}><Copy tone="title">{t('daylight.title')}</Copy><Copy tone="label">{t('ui.localTime')}</Copy></View>
      {pending ? <View style={[placeholder, styles.daylight]} /> : arc}
    </Card> : null}
    {uvIndex && uvIndex.value >= 3 && <Card>
      <Copy>{t('uv.glasses')}</Copy>
      {uvIndex.value >= 6 && <Copy>{t('uv.shade')}</Copy>}
      {uvIndex.value >= 8 && <Copy>{t('uv.clothing')}</Copy>}
    </Card>}
    <SunscreenTracker />
  </Screen>;
}

const styles = StyleSheet.create({
  placeholder: { height: 12, borderRadius: 8 },
  scale: { minHeight: 112, justifyContent: 'center' },
  spf: { minHeight: 22, justifyContent: 'center' },
  short: { width: 86 },
  daylight: { height: 249 },
  hours: { minHeight: 102 },
  point: { minWidth: 92, alignItems: 'center', justifyContent: 'center', padding: 6, gap: 4 },
});
