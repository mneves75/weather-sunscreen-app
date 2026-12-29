import Cloud from 'lucide-react-native/icons/cloud';
import Droplets from 'lucide-react-native/icons/droplets';
import Eye from 'lucide-react-native/icons/eye';
import Gauge from 'lucide-react-native/icons/gauge';
import Thermometer from 'lucide-react-native/icons/thermometer';
import Wind from 'lucide-react-native/icons/wind';
import { useTranslation } from 'react-i18next';
import { Card, Row, Screen } from '@/src/components/ui/Layout';
import { Conditions } from '@/src/components/weather/Conditions';
import { useWeather } from '@/src/context/WeatherContext';
import { useWeatherUnits } from '@/src/hooks/useWeatherUnits';
import { getHumidityLevel, getWindDescription } from '@/src/utils/weather';
import { formatVisibility, degreesToCardinal } from '@/src/utils/units';

export default function WeatherScreen() {
  const { t } = useTranslation();
  const { weatherData } = useWeather();
  const { getTemperatureWithUnit, formatWindSpeed, speedUnit, formatPressure } = useWeatherUnits();
  const c = weatherData?.current;
  return <Screen title={t('weatherDetails.title')} weather back>
    <Conditions />
    <Card>
      <Row pending={!c} icon={Thermometer} title={t('weather.feelsLike')} value={c?.feelsLike != null ? getTemperatureWithUnit(c.feelsLike) : '—'} />
      <Row pending={!c} icon={Droplets} title={t('weather.humidity')}
        description={c?.humidity == null ? '' : t(getHumidityLevel(c.humidity))} value={c?.humidity != null ? c.humidity + '%' : '—'} />
      <Row pending={!c} icon={Wind} title={t('weather.wind')}
        description={c?.windSpeed == null ? '' : t(getWindDescription(c.windSpeed))}
        value={c?.windSpeed != null ? formatWindSpeed(c.windSpeed) + (c.windDirection == null ? '' : ' ' + t(degreesToCardinal(c.windDirection))) : '—'} />
      <Row pending={!c} icon={Gauge} title={t('weather.pressure')} value={c?.pressure != null ? formatPressure(c.pressure) : '—'} />
      <Row pending={!c} icon={Eye} title={t('weather.visibility')} value={c?.visibility != null ? formatVisibility(c.visibility, speedUnit === 'mph' ? 'imperial' : 'metric') : '—'} />
      <Row pending={!c} icon={Cloud} title={t('weather.cloudCover')} value={c?.cloudCover != null ? c.cloudCover + '%' : '—'} />
    </Card>
  </Screen>;
}
