// Executes a bounded comparison of the old and current query shapes at public test coordinates.
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { weatherURL } from '../src/services/OpenMeteoClient.ts';

const out = resolve('.scratch/wire');
mkdirSync(out, { recursive: true });
const baseline = JSON.parse(readFileSync('tests.json')).checks.browser.homeRequestPaths;
const results = [];
for (const [latitude, longitude] of [[-23.55, -46.63], [-23.55, -46.63], [52.52, 13.41]]) {
  const previous = baseline.map(path => {
    const url = new URL('https://api.open-meteo.com' + path);
    url.searchParams.set('latitude', String(latitude));
    url.searchParams.set('longitude', String(longitude));
    return url.href;
  });
  const combined = weatherURL({ latitude, longitude });
  const requests = [...previous, combined].map((url, i) => {
    const path = out + '/body-' + i + '.json';
    const metrics = execFileSync('curl', ['-fsS', '--http1.1', '--compressed', '-H', 'Accept-Encoding: gzip',
      '--max-time', '20', '-w', '%{size_request} %{size_header} %{size_download} %{time_total}', '-o', path, url],
    { encoding: 'utf8' }).split(' ').map(Number);
    const [sent, headers, body, seconds] = metrics;
    return { sent, received: headers + body, ms: Math.round(seconds * 1000), response: JSON.parse(readFileSync(path)) };
  });
  const after = requests[4];
  const old = requests.slice(0, 4);
  const mismatches = [];
  for (const [part, original] of [['current', old[0]], ['hourly', old[1]], ['daily', old[1]]]) {
    if (!after.response[part]) throw new Error('Missing ' + part);
    for (const [field, value] of Object.entries(after.response[part])) {
      if (JSON.stringify(original.response[part][field]) !== JSON.stringify(value)) mismatches.push(part + '.' + field);
    }
  }
  for (const uv of old.slice(2)) {
    if (!uv.response.hourly.uv_index.every((value, i) => value === after.response.hourly.uv_index[i])) mismatches.push('uv');
  }
  const before = old.reduce((total, r) => total + r.sent + r.received, 0);
  const bytes = after.sent + after.received;
  const sample = { latitude, longitude, before, bytes, sent: after.sent, received: after.received,
    ms: after.ms, reductionPercent: +((1 - bytes / before) * 100).toFixed(2), mismatches };
  results.push(sample);
  console.log(JSON.stringify(sample));
  if (mismatches.length) process.exitCode = 1;
}
writeFileSync(out + '/results.json', JSON.stringify(results, null, 2) + '\n');
