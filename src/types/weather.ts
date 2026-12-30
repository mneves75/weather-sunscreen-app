/**
 * Weather-related TypeScript type definitions
 */

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Location {
  coordinates: Coordinates;
  city?: string;
  country?: string;
  timezone?: string;
}

export interface WeatherCondition {
  id: number;
  main: string;
  description: string;
  icon: string;
  wmoCode?: number; // WMO weather code for standardized icons
}

export interface WeatherData {
  isSample?: boolean;
  location: Location;
  current: {
    temperature: number;
    feelsLike: number;
    humidity: number;
    pressure: number;
    windSpeed: number;
    windDirection: number;
    visibility: number;
    cloudCover: number;
    condition: WeatherCondition;
    timestamp: number;
  };
  uvIndex?: UVIndex;
}

export interface UVHourlyPoint {
  timestamp: number;
  value: number;
  level: UVLevel;
}

export interface UVIndex {
  value: number;
  level: UVLevel;
  peakTime?: string;
  recommendations: UVRecommendation[];
  hourly: UVHourlyPoint[];
  timestamp: number;
}

export type UVLevel = 'low' | 'moderate' | 'high' | 'very-high' | 'extreme';

export interface UVRecommendation {
  type: 'spf' | 'clothing' | 'timing' | 'shade' | 'sunglasses';
  message: string;
  priority: 'low' | 'medium' | 'high';
}

export interface DaylightData {
  sunrise: string;
  sunset: string;
  daylightDuration: number; // minutes
  solarNoon: string;
}

export interface ForecastDay {
  date: string;
  sunrise: string;
  sunset: string;
  daylight: DaylightData;
  temperature: {
    min: number;
    max: number;
    morning: number;
    afternoon: number;
    evening: number;
    night: number;
  };
  condition: WeatherCondition;
  precipitation: {
    probability: number;
    amount?: number;
  };
  uvIndex?: {
    max: number;
    level: UVLevel;
  };
  wind: {
    speed: number;
    direction: number;
    gusts?: number;
  };
  humidity: number;
}

export interface Forecast {
  isSample?: boolean;
  location: Location;
  days: ForecastDay[];
  updatedAt: number;
}

export type TemperatureUnit = 'celsius' | 'fahrenheit';
export type SpeedUnit = 'kmh' | 'mph' | 'ms';
export type PressureUnit = 'hPa' | 'inHg' | 'mmHg';

export interface WeatherUnits {
  temperature: TemperatureUnit;
  speed: SpeedUnit;
  pressure: PressureUnit;
}

// Open-Meteo API Response Types
export interface OpenMeteoCurrentWeather {
  temperature_2m: number;
  relative_humidity_2m: number;
  apparent_temperature: number;
  pressure_msl: number;
  wind_speed_10m: number;
  wind_direction_10m: number;
  visibility: number;
  cloud_cover: number;
  weather_code: number;
  is_day: 1 | 0;
  time: string;
}

export interface OpenMeteoHourlyData {
  time: string[];
  temperature_2m: number[];
  relative_humidity_2m: number[];
  uv_index: number[];
  wind_speed_10m: number[];
  wind_direction_10m: number[];
  precipitation_probability: number[];
  cloud_cover: number[];
  weather_code: number[];
}

export interface OpenMeteoDailyData {
  time: string[];
  weather_code: number[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
  uv_index_max: number[];
  precipitation_probability_max: number[];
  wind_speed_10m_max: number[];
  wind_direction_10m_dominant: number[];
  sunrise: string[];
  sunset: string[];
  daylight_duration?: number[];
}

export interface OpenMeteoUVIndex {
  latitude: number;
  longitude: number;
  generationtime_ms: number;
  utc_offset_seconds: number;
  timezone: string;
  timezone_abbreviation: string;
  hourly: {
    time: string[];
    uv_index: number[];
  };
  hourly_units: {
    uv_index: string;
  };
}

// Re-export SkinType from services for convenience
export type { SkinType } from './services';
