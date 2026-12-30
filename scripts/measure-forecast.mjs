// Run on Node 26 in a checkout that includes the baseline commit.
import { deepStrictEqual, equal } from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { compileFunction } from 'node:vm';
import ts from 'typescript';
import * as daylight from '../src/utils/daylight.ts';

// Measure a case where both mappers should agree. The regression suite also
// exercises negative offsets, where the old mapper assigned the wrong day.
process.env.TZ = 'UTC';
const baseline = '896b3c821d63412968c103f551492ef026c79c70';
const mapper = 'src/services/OpenMeteoMapper.ts';
const source = path => readFileSync(path, 'utf8');
function load(code, imports) {
  const { outputText } = ts.transpileModule(code, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  });
  const exports = {};
  compileFunction(outputText, ['exports', 'require'])(exports, name => {
    if (Object.hasOwn(imports, name)) return imports[name];
    throw new Error('Unexpected import ' + name);
  });
  return exports;
}
const oldSource = execFileSync('git', ['show', baseline + ':' + mapper], { encoding: 'utf8' });
const old = load(oldSource, { '@/src/utils': daylight, './LoggerService': { logger: console } }).OpenMeteoMapper;
const uv = load(source('src/utils/uv.ts'), {
  '@/src/i18n/en.json': JSON.parse(source('src/i18n/en.json')),
  '@/src/i18n/pt-BR.json': JSON.parse(source('src/i18n/pt-BR.json')),
});
const { mapWeather } = load(source(mapper), { '@/src/utils/daylight': daylight, '@/src/utils/uv': uv });
const dates = Array.from({ length: 10 }, (_, i) => new Date(Date.UTC(2026, 11, 29 + i)).toISOString().slice(0, 10));
const hours = dates.flatMap(d => Array.from({ length: 24 }, (_, h) => d + 'T' + String(h).padStart(2, '0') + ':00'));
const location = { coordinates: { latitude: 51.51, longitude: -0.13 }, timezone: 'UTC' };
const input = {
  current: { time: dates[0] + 'T12:15', temperature_2m: 10, weather_code: 1, is_day: 1 },
  utc_offset_seconds: 0,
  hourly: { time: hours, temperature_2m: hours.map((_, i) => i % 24), relative_humidity_2m: hours.map((_, i) => i % 83),
    uv_index: hours.map((_, i) => Math.max(0, 5 - Math.abs(12 - i % 24))) },
  daily: { time: dates, temperature_2m_min: dates.map(() => 0), temperature_2m_max: dates.map(() => 23),
    weather_code: dates.map(() => 1), uv_index_max: dates.map(() => 5), precipitation_probability_max: dates.map(() => 40),
    wind_speed_10m_max: dates.map(() => 12), wind_direction_10m_dominant: dates.map(() => 270),
    sunrise: dates.map(d => d + 'T08:00'), sunset: dates.map(d => d + 'T16:00') },
};
const before = () => old.transformForecast(input.hourly, input.daily, location.coordinates).days;
const after = () => mapWeather(input, location).days;
function comparable(days) {
  equal(days.length, 10);
  return days.map(({ precipitation, ...rest }) => ({ ...rest, probability: precipitation.probability }));
}
deepStrictEqual(comparable(after()), comparable(before()));
let checksum = 0;
const iterations = 100;
function measure(run) {
  const start = performance.now();
  for (let i = 0; i < iterations; i++) checksum += run()[i % 10].humidity;
  return (performance.now() - start) * 1000 / iterations;
}
measure(before);
measure(after);
const samples = { before: [], after: [] };
for (const key of ['before', 'after', 'after', 'before', 'before', 'after', 'after', 'before', 'before', 'after']) {
  samples[key].push(measure(key === 'before' ? before : after));
}
const median = values => values.toSorted((a, b) => a - b)[2];
console.log(JSON.stringify({ baseline, node: process.version, iterations, samples, checksum,
  unit: 'microseconds per mapping', speedup: median(samples.before) / median(samples.after) }));
