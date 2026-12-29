import type {
  ForecastDay, Location, OpenMeteoDailyData, OpenMeteoHourlyData, UVHourlyPoint,
  UVIndex, WeatherCondition, WeatherData, WeatherResponse,
} from '@/src/types/weather';
import { calculateDaylightDuration, calculateSolarNoon } from '@/src/utils/daylight';
import { calculateUVLevel } from '@/src/utils/uv';

const WMO_CODES: Record<number, { main: string; description: string; icon: string }> = {
  0: { main: 'Clear', description: 'weather.conditions.0', icon: '01d' },
  1: { main: 'Clouds', description: 'weather.conditions.1', icon: '02d' },
  2: { main: 'Clouds', description: 'weather.conditions.2', icon: '03d' },
  3: { main: 'Clouds', description: 'weather.conditions.3', icon: '04d' },
  45: { main: 'Fog', description: 'weather.conditions.45', icon: '50d' },
  48: { main: 'Fog', description: 'weather.conditions.48', icon: '50d' },
  51: { main: 'Drizzle', description: 'weather.conditions.51', icon: '09d' },
  53: { main: 'Drizzle', description: 'weather.conditions.53', icon: '09d' },
  55: { main: 'Drizzle', description: 'weather.conditions.55', icon: '09d' },
  56: { main: 'Drizzle', description: 'weather.conditions.56', icon: '09d' },
  57: { main: 'Drizzle', description: 'weather.conditions.57', icon: '09d' },
  61: { main: 'Rain', description: 'weather.conditions.61', icon: '10d' },
  63: { main: 'Rain', description: 'weather.conditions.63', icon: '10d' },
  65: { main: 'Rain', description: 'weather.conditions.65', icon: '10d' },
  66: { main: 'Rain', description: 'weather.conditions.66', icon: '13d' },
  67: { main: 'Rain', description: 'weather.conditions.67', icon: '13d' },
  71: { main: 'Snow', description: 'weather.conditions.71', icon: '13d' },
  73: { main: 'Snow', description: 'weather.conditions.73', icon: '13d' },
  75: { main: 'Snow', description: 'weather.conditions.75', icon: '13d' },
  77: { main: 'Snow', description: 'weather.conditions.77', icon: '13d' },
  80: { main: 'Rain', description: 'weather.conditions.80', icon: '09d' },
  81: { main: 'Rain', description: 'weather.conditions.81', icon: '09d' },
  82: { main: 'Rain', description: 'weather.conditions.82', icon: '09d' },
  85: { main: 'Snow', description: 'weather.conditions.85', icon: '13d' },
  86: { main: 'Snow', description: 'weather.conditions.86', icon: '13d' },
  95: { main: 'Thunderstorm', description: 'weather.conditions.95', icon: '11d' },
  96: { main: 'Thunderstorm', description: 'weather.conditions.96', icon: '11d' },
  99: { main: 'Thunderstorm', description: 'weather.conditions.99', icon: '11d' },
};

function condition(id: number, isDay = true): WeatherCondition {
  const code = WMO_CODES[id] ?? { main: 'Unknown', description: 'weather.conditions.unknown', icon: '01d' };
  return { ...code, id, wmoCode: id, icon: isDay ? code.icon : code.icon.replace('d', 'n') };
}

type Hours = {
  temperatures: Partial<ForecastDay['temperature']>;
  humidity: number;
  count: number;
};

function validUV(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

// Open-Meteo returns wall times in the forecast location. Never parse a calendar day as UTC midnight.
function indexHours(hourly: OpenMeteoHourlyData | undefined, now: string, offset: number) {
  const days = new Map<string, Hours>();
  const points: UVHourlyPoint[] = [];
  let current: number | undefined;
  let peak = 0;
  let peakTime: string | undefined;
  const today = now.slice(0, 10);
  const hourKey = now.slice(0, 13);
  hourly?.time?.forEach((time, i) => {
    if (typeof time !== 'string') return;
    const day = time.slice(0, 10);
    const hour = Number(time.slice(11, 13));
    const row: Hours = days.get(day) ?? { temperatures: {}, humidity: 0, count: 0 };
    const temp = hourly.temperature_2m?.[i];
    if (Number.isFinite(temp)) {
      const slot = hour < 6 ? 'night' : hour < 9 ? 'morning' :
        hour >= 12 && hour < 15 ? 'afternoon' : hour >= 18 && hour < 21 ? 'evening' : null;
      if (slot) row.temperatures[slot] = Math.round(temp);
    }
    const humidity = hourly.relative_humidity_2m?.[i];
    if (Number.isFinite(humidity)) {
      row.humidity += humidity;
      row.count++;
    }
    days.set(day, row);

    const value = hourly.uv_index?.[i];
    if (day !== today || !validUV(value)) return;
    const timestamp = Date.parse(time + 'Z') - offset;
    if (!Number.isFinite(timestamp)) return;
    points.push({ timestamp, value, level: calculateUVLevel(value) });
    if (time.slice(0, 13) === hourKey) current = value;
    if (value > peak) {
      peak = value;
      peakTime = time.slice(11, 16);
    }
  });
  const uvIndex: UVIndex | undefined = current === undefined ? undefined : {
    value: Math.round(current), level: calculateUVLevel(current), peakTime, hourly: points,
    timestamp: Date.parse(now + 'Z') - offset,
  };
  return { days, uvIndex };
}

function forecastDays(daily: OpenMeteoDailyData | undefined, days: Map<string, Hours>): ForecastDay[] {
  if (!Array.isArray(daily?.time)) return [];
  const result: ForecastDay[] = [];
  daily.time.forEach((date, i) => {
    const min = daily.temperature_2m_min?.[i];
    const max = daily.temperature_2m_max?.[i];
    const code = daily.weather_code?.[i];
    if (typeof date !== 'string' || ![min, max, code].every(Number.isFinite)) return;
    const sunrise = daily.sunrise?.[i] ?? '';
    const sunset = daily.sunset?.[i] ?? '';
    const duration = daily.daylight_duration?.[i];
    const uv = daily.uv_index_max?.[i];
    const probability = daily.precipitation_probability_max?.[i];
    const hours = days.get(date);
    result.push({
      date, sunrise, sunset,
      daylight: {
        sunrise, sunset,
        daylightDuration: typeof duration === 'number' ? Math.round(duration / 60) : calculateDaylightDuration(sunrise, sunset),
        solarNoon: sunrise && sunset ? calculateSolarNoon(sunrise, sunset) : '',
      },
      temperature: {
        min: Math.round(min), max: Math.round(max),
        morning: Math.round((min + max) / 2), afternoon: Math.round(max),
        evening: Math.round((min + max) / 2), night: Math.round(min), ...hours?.temperatures,
      },
      condition: condition(code),
      precipitation: { probability: Number.isFinite(probability) ? Math.round(probability) : undefined },
      uvIndex: validUV(uv) ? { max: Math.round(uv), level: calculateUVLevel(uv) } : undefined,
      wind: {
        speed: Math.round(daily.wind_speed_10m_max?.[i]),
        direction: Math.round(daily.wind_direction_10m_dominant?.[i]),
      },
      humidity: hours?.count ? Math.round(hours.humidity / hours.count) : undefined,
    });
  });
  return result;
}

export function mapWeather(data: WeatherResponse, location: Location) {
  const c = data.current;
  const offset = (data.utc_offset_seconds ?? 0) * 1000;
  const timestamp = Date.parse(c.time + 'Z') - offset;
  if (![timestamp, c.temperature_2m, c.weather_code, c.relative_humidity_2m, c.wind_speed_10m,
    c.apparent_temperature, c.visibility, c.wind_direction_10m, c.pressure_msl, c.cloud_cover].every(Number.isFinite)) {
    throw new Error('Invalid weather observation');
  }
  const { days, uvIndex } = indexHours(data.hourly, c.time, offset);
  const weather: WeatherData = {
    location, uvIndex,
    current: {
      timestamp,
      temperature: Math.round(c.temperature_2m),
      feelsLike: Math.round(c.apparent_temperature),
      humidity: Math.round(c.relative_humidity_2m),
      pressure: Math.round(c.pressure_msl),
      windSpeed: Math.round(c.wind_speed_10m),
      windDirection: Math.round(c.wind_direction_10m),
      visibility: Math.round(c.visibility),
      cloudCover: Math.round(c.cloud_cover),
      condition: condition(c.weather_code, c.is_day === 1),
    },
  };
  return { weather, days: forecastDays(data.daily, days) };
}
