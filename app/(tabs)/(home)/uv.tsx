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
import { getUVLevelLabel } from '@/src/utils/uv';

export default function UVScreen() {
  const { t } = useTranslation();
  const { forecast, weatherData, loading } = useWeather();
  const { uvIndex, spfRecommendation, locale } = useUVIndex();
  const hourly = useMemo(() => uvIndex?.hourly.filter(point => point.timestamp > uvIndex.timestamp - 3600000) ?? [], [uvIndex]);
  const { preferences } = useSettings();
  const today = forecast?.days[0];
  const daylight = today?.daylight;
  const timeZone = weatherData?.location.timezone;
  return <Screen title={t('uv.title')} back weather fallback={<SunscreenTracker />}>
    <Card>
      {uvIndex ? <>
        <UVIndexBar value={uvIndex.value} max={Math.max(11, uvIndex.value)} showLabel showScale />
        <Copy>{t('ui.advice')}</Copy>
        <Copy tone="accent">{t('uv.spfBanner', { value: spfRecommendation })}</Copy>
        {uvIndex.value >= 3 && <Copy>{t('uv.glasses')}</Copy>}
        {uvIndex.value >= 6 && <Copy>{t('uv.shade')}</Copy>}
        {uvIndex.value >= 8 && <Copy>{t('uv.clothing')}</Copy>}
      </> : <Copy>{t(loading ? 'common.loading' : 'ui.missingUV')}</Copy>}
      <Row title={t('settings.skinType')} value={t('skinTypes.' + (preferences.skinType === 'very-fair' ? 'veryFair' : preferences.skinType))} to="/settings" />
    </Card>
    {hourly.length > 0 && <Card>
      <Copy tone="title">{t('ui.hourly')}</Copy>
      <View style={styles.hours}>
        <FlashList horizontal data={hourly} keyExtractor={point => String(point.timestamp)}
          renderItem={({ item }) => <View style={styles.point}>
            <Copy tone="small">{new Date(item.timestamp).toLocaleTimeString(locale, {
              timeZone, hour: '2-digit', minute: '2-digit',
              hour12: preferences.timeFormat === 'system' ? undefined : preferences.timeFormat === '12h',
            })}</Copy>
            <Copy tone="title">{Math.round(item.value)}</Copy>
            <Copy tone="small">{getUVLevelLabel(item.level, locale)}</Copy>
          </View>} />
      </View>
    </Card>}
    {today && weatherData && daylight?.sunrise && daylight.sunset ? <Card>
      <View style={s.between}><Copy tone="title">{t('daylight.title')}</Copy><Copy tone="label">{t('ui.localTime')}</Copy></View>
      <DaylightArc sunrise={daylight.sunrise} sunset={daylight.sunset} solarNoon={daylight.solarNoon}
        currentTime={today.date + 'T' + new Date(weatherData.current.timestamp).toLocaleTimeString('en-GB', { timeZone, hour12: false })}
        daylightDurationMinutes={daylight.daylightDuration} peakUV={today.uvIndex?.max} />
    </Card> : null}
    <SunscreenTracker />
  </Screen>;
}

const styles = StyleSheet.create({
  hours: { minHeight: 102 },
  point: { minWidth: 92, alignItems: 'center', justifyContent: 'center', padding: 6, gap: 4 },
});
