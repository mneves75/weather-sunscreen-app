import type { Coordinates, WeatherResponse } from '@/src/types/weather';

export function weatherURL({ latitude, longitude }: Coordinates) {
  const query = new URLSearchParams({
    // Only the forecast grid needs a location. Never send a full GPS fix.
    latitude: latitude.toFixed(2),
    longitude: longitude.toFixed(2),
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,pressure_msl,wind_speed_10m,wind_direction_10m,visibility,cloud_cover,weather_code,is_day',
    hourly: 'temperature_2m,relative_humidity_2m,uv_index',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,uv_index_max,precipitation_probability_max,wind_speed_10m_max,wind_direction_10m_dominant,sunrise,sunset,daylight_duration',
    forecast_days: '10',
    timezone: 'auto',
  });
  return 'https://api.open-meteo.com/v1/forecast?' + query;
}

export async function fetchWeather(coords: Coordinates, signal: AbortSignal): Promise<WeatherResponse> {
  const url = weatherURL(coords);
  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController();
    const abort = () => controller.abort();
    if (signal.aborted) throw new Error('Superseded');
    signal.addEventListener('abort', abort);
    const deadline = setTimeout(abort, 10000);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (response.ok) return await response.json();
      if (attempt || response.status < 500) throw new Error('Weather HTTP ' + response.status);
    } finally {
      clearTimeout(deadline);
      signal.removeEventListener('abort', abort);
    }
  }
}
