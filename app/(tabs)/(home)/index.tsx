import { useRouter } from 'expo-router';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import CloudSun from 'lucide-react-native/icons/cloud-sun';
import Info from 'lucide-react-native/icons/info';
import Sun from 'lucide-react-native/icons/sun';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Action, Card, Copy, Placeholder, Row, Screen, s } from '@/src/components/ui/Layout';
import { Conditions, ForecastRow } from '@/src/components/weather/Conditions';
import { UVIndexBar } from '@/src/components/weather/UVIndexBar';
import { SunscreenTracker } from '@/src/components/weather/SunscreenTracker';
import { useWeather } from '@/src/context/WeatherContext';
import { useUVIndex } from '@/src/hooks/useUVIndex';

export default function HomeScreen() {
  const { t } = useTranslation();
  const { forecast, loading } = useWeather();
  const { uvIndex, uvLevelLabel, spfRecommendation } = useUVIndex();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wide = width >= 720;
  const column = wide ? styles.column : s.column;
  return <Screen title={t('ui.today')} weather fallback={<SunscreenTracker />} extra={<Action label={t('ui.about')} onPress={() => router.push('/modal')} compact icon={Info} />}>
    <Conditions />
    <View style={wide ? styles.wide : s.column}>
      <View style={column}>
        <Card style={styles.sun}>
          <View style={s.between}>
            <Copy tone="title">{t('uv.title')}</Copy>
            {spfRecommendation ? <Copy tone="accent" numeric>{t('uv.spfBanner', { value: spfRecommendation })}</Copy> :
              loading && <Placeholder />}
          </View>
          <View style={s.row}>
            <View style={styles.value}><Copy tone="value">{uvIndex?.value ?? '—'}</Copy></View>
            <View style={styles.classification}>
              {loading && !uvIndex ? <Placeholder /> : <Copy>{uvIndex ? uvLevelLabel : t('ui.missingUV')}</Copy>}
            </View>
          </View>
          {uvIndex ? <UVIndexBar value={uvIndex.value} variant="compact" /> : <View style={styles.blank} />}
          <Row icon={Sun} title={t('home.uvAndSpf')} to="/uv" />
        </Card>
        <Card>
          <Row title={t('weatherDetails.title')} to="/weather" icon={CloudSun} />
          <Row title={t('ui.forecast')} to="/forecast" icon={CalendarDays} />
        </Card>
      </View>
      <View style={column}>
        <SunscreenTracker />
        <Card>
          <Copy tone="title">{t('home.nextDays')}</Copy>
          {[0, 1, 2].map(i => <ForecastRow key={i} day={forecast?.upcoming[i]} />)}
          <Row title={t('ui.forecast')} to="/forecast" />
        </Card>
      </View>
    </View>
  </Screen>;
}

const styles = StyleSheet.create({
  wide: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  column: { flex: 1, flexBasis: 0, minWidth: 0, gap: 14 },
  value: { minWidth: 42 },
  classification: { flex: 1, minWidth: 0, minHeight: 48, justifyContent: 'center' },
  blank: { height: 12 },
  sun: { minHeight: 204 },
});
