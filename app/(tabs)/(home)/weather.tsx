import { Cloud, Droplets, Eye, Gauge, Thermometer, Wind } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Card, Row, Screen } from '@/src/components/ui/Layout';
import { Conditions } from '@/src/components/weather/Conditions';
import { useWeatherData } from '@/src/hooks/useWeatherData';
import { formatVisibility, degreesToCardinal } from '@/src/utils/units';

export default function WeatherScreen() {
  const { t } = useTranslation();
  const { weatherData, getTemperatureWithUnit, formatWindSpeed, speedUnit, formatPressure } = useWeatherData();
  const c = weatherData?.current;
  return <Screen title={t('weatherDetails.title')} weather back>
    <Conditions />
    <Card>
      <Row icon={Thermometer} title={t('weather.feelsLike')} value={c ? getTemperatureWithUnit(c.feelsLike) : '—'} />
      <Row icon={Droplets} title={t('weather.humidity')} value={c ? c.humidity + '%' : '—'} />
      <Row icon={Wind} title={t('weather.wind')} value={c ? formatWindSpeed(c.windSpeed) + ' ' + t(degreesToCardinal(c.windDirection)) : '—'} />
      <Row icon={Gauge} title={t('weather.pressure')} value={c ? formatPressure(c.pressure) : '—'} />
      <Row icon={Eye} title={t('weather.visibility')} value={c ? formatVisibility(c.visibility, speedUnit === 'mph' ? 'imperial' : 'metric') : '—'} />
      <Row icon={Cloud} title={t('weather.cloudCover')} value={c ? c.cloudCover + '%' : '—'} />
    </Card>
  </Screen>;
}
