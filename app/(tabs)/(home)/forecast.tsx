import { FlashList } from '@shopify/flash-list';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Card, Copy, Screen } from '@/src/components/ui/Layout';
import { ForecastRow } from '@/src/components/weather/Conditions';
import { useWeather } from '@/src/context/WeatherContext';
import { useWeatherData } from '@/src/hooks/useWeatherData';
import type { ForecastDay } from '@/src/types';

function Day({ day }: { day: ForecastDay }) {
  const { t } = useTranslation();
  const { formatWindSpeed } = useWeatherData();
  return <Card style={styles.item}>
    <ForecastRow day={day} />
    <View style={styles.facts}>
      <Copy tone="label">UV {day.uvIndex?.max ?? '—'}</Copy>
      <Copy tone="label">{t('weather.humidity')} {day.humidity == null ? '—' : day.humidity + '%'}</Copy>
      <Copy tone="label">{Number.isFinite(day.wind.speed) ? formatWindSpeed(day.wind.speed) : '—'}</Copy>
    </View>
  </Card>;
}

export default function ForecastScreen() {
  const { t } = useTranslation();
  const { forecast, loading, refresh } = useWeather();
  return <Screen title={t('ui.forecast')} back weather list>
    <FlashList data={forecast?.days ?? []} keyExtractor={item => item.date}
      renderItem={({ item }) => <Day day={item} />} refreshing={loading && !!forecast}
      onRefresh={() => void refresh()}
      ListEmptyComponent={<Card><Copy>{t(loading ? 'common.loading' : 'forecast.noData')}</Copy></Card>} />
  </Screen>;
}

const styles = StyleSheet.create({
  item: { marginBottom: 12, gap: 6 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, justifyContent: 'space-between' },
});
