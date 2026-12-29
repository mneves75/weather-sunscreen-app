import { memo } from 'react';
import { FlashList } from '@shopify/flash-list';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Card, Copy, Screen } from '@/src/components/ui/Layout';
import { ForecastRow } from '@/src/components/weather/Conditions';
import { useWeather } from '@/src/context/WeatherContext';
import { useWeatherUnits } from '@/src/hooks/useWeatherUnits';
import type { ForecastDay } from '@/src/types';

const Day = memo(function Day({ day }: { day: ForecastDay }) {
  const { t } = useTranslation();
  const { formatWindSpeed } = useWeatherUnits();
  return <Card style={styles.item}>
    <ForecastRow day={day} />
    <View style={styles.facts}>
      <Copy tone="label">UV {day.uvIndex?.max ?? '—'}</Copy>
      <Copy tone="label">{t('weather.humidity')} {day.humidity == null ? '—' : day.humidity + '%'}</Copy>
      <Copy tone="label">{Number.isFinite(day.wind.speed) ? formatWindSpeed(day.wind.speed) : '—'}</Copy>
    </View>
  </Card>;
});

const renderDay = ({ item }: { item: ForecastDay }) => <Day day={item} />;
const dayKey = (item: ForecastDay) => item.date;

export default function ForecastScreen() {
  const { t } = useTranslation();
  const { forecast, loading, refresh } = useWeather();
  return <Screen title={t('ui.forecast')} back weather list>
    <FlashList data={forecast?.days ?? []} keyExtractor={dayKey}
      renderItem={renderDay} refreshing={loading && !!forecast}
      onRefresh={() => void refresh()}
      ListEmptyComponent={loading ? <View accessibilityLabel={t('common.loading')} accessibilityState={{ busy: true }}>
        {[0, 1, 2, 3].map(index => <Card key={index} style={styles.item}>
          <ForecastRow />
          <Copy tone="label">—</Copy>
        </Card>)}
      </View> : <Card><Copy>{t('forecast.noData')}</Copy></Card>} />
  </Screen>;
}

const styles = StyleSheet.create({
  item: { marginBottom: 12, gap: 6 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, justifyContent: 'space-between' },
});
