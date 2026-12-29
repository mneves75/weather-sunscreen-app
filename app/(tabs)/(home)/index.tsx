import { useRouter } from 'expo-router';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import CloudSun from 'lucide-react-native/icons/cloud-sun';
import Info from 'lucide-react-native/icons/info';
import Sun from 'lucide-react-native/icons/sun';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Action, Card, Copy, Row, Screen, s } from '@/src/components/ui/Layout';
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
  return <Screen title={t('ui.today')} weather fallback={<SunscreenTracker />} extra={<Action label={t('ui.about')} onPress={() => router.push('/modal')} compact icon={Info} />}>
    <Conditions />
    <View style={width >= 720 ? styles.wide : s.column}>
      <View style={styles.column}>
        <Card style={styles.sun}>
          <View style={s.between}>
            <Copy tone="title">{t('uv.title')}</Copy>
            <Copy tone="accent">{spfRecommendation ? t('uv.spfBanner', { value: spfRecommendation }) : '—'}</Copy>
          </View>
          <View style={s.row}>
            <Copy tone="value">{uvIndex?.value ?? '—'}</Copy>
            <Copy>{uvIndex ? uvLevelLabel : t(loading ? 'common.loading' : 'ui.missingUV')}</Copy>
          </View>
          {uvIndex ? <UVIndexBar value={uvIndex.value} variant="compact" /> : <View style={styles.blank} />}
          <Row icon={Sun} title={t('home.uvAndSpf')} to="/uv" />
        </Card>
        <Card>
          <Row title={t('weatherDetails.title')} to="/weather" icon={CloudSun} />
          <Row title={t('ui.forecast')} to="/forecast" icon={CalendarDays} />
        </Card>
      </View>
      <View style={styles.column}>
        <SunscreenTracker />
        <Card>
          <Copy tone="title">{t('home.nextDays')}</Copy>
          {[1, 2, 3].map(i => <ForecastRow key={i} day={forecast?.days[i]} />)}
          <Row title={t('ui.forecast')} to="/forecast" />
        </Card>
      </View>
    </View>
  </Screen>;
}

const styles = StyleSheet.create({
  wide: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  column: { flexGrow: 1, flexBasis: 'auto', flexShrink: 1, minWidth: 0, gap: 14 },
  blank: { height: 12 },
  sun: { minHeight: 204 },
});
