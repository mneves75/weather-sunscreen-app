// Run against an Expo static export. Only serves exported files and the local product page on loopback.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { gzipSync } from 'node:zlib';

const root = resolve(process.argv[2] ?? 'dist');
const output = resolve(process.argv[3] ?? '.scratch/browser');
const site = resolve('website-weather');
const mode = process.argv[4] ?? 'all';
if (!['all', 'flows', 'smoke', 'retention', 'recovery'].includes(mode)) throw Error('Unsupported profile ' + mode);
const fast = mode === 'smoke';
const profiles = [[390, 844], [1440, 900]];
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.ttf': 'font/ttf' };
const routes = readdirSync(root, { recursive: true }).filter(name => name.endsWith('.html')).map(name =>
  '/' + name.replace(/(?:^|\/)index\.html$/, '').replace(/\.html$/, ''));
const paths = [...new Set([...routes, '/site/'])].sort();
if (!paths.includes('/uv') || !paths.includes('/') || !paths.includes('/settings')) throw new Error('Incomplete web export');
for (const name of ['index.html', 'uv.html', 'settings.html']) {
  if (!/<script\b[^>]*\bsrc=/.test(readFileSync(resolve(root, name), 'utf8'))) {
    throw new Error(name + ' has no Expo bootstrap script');
  }
}
mkdirSync(output, { recursive: true });

const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const folder = path.startsWith('/site/') ? site : root;
  if (folder === site) path = path.slice(5);
  const file = resolve(folder, '.' + path);
  const target = [file, file + '.html', file + '/index.html'].find(name =>
    name.startsWith(folder + sep) && existsSync(name) && statSync(name).isFile());
  if (!target) { res.writeHead(404); res.end(); return; }
  const ext = extname(target);
  const raw = readFileSync(target);
  const headers = { 'Content-Type': types[ext] ?? 'application/octet-stream', 'Cache-Control': 'no-store' };
  const gzip = ['.js', '.html', '.css', '.svg', '.json'].includes(ext);
  const bytes = gzip ? gzipSync(raw, { level: 6 }) : raw;
  if (gzip) headers['Content-Encoding'] = 'gzip';
  headers['Content-Length'] = bytes.length;
  res.writeHead(200, headers);
  res.end(bytes);
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const report = { browser: browser.version(), conditions: { delay: 150, download: 200000, upload: 93750, cache: false },
  cold: [], interactions: [], timerGeometry: [], memory: [], failures: [] };

function weather(scenario) {
  const now = new Date(Date.now() - 3 * 3600_000);
  const days = Array.from({ length: 10 }, (_, i) => new Date(+now + i * 86400000).toISOString().slice(0, 10));
  const time = days.flatMap(day => Array.from({ length: 24 }, (_, i) => day + 'T' + String(i).padStart(2, '0') + ':00'));
  const temperature = scenario === 'stress' ? -19 : 20;
  const code = scenario === 'stress' ? 99 : 1;
  const uv = scenario === 'missing' ? null : scenario === 'stress' ? 2.1 : 8;
  const payload = {
    timezone: 'America/Sao_Paulo', utc_offset_seconds: -10800,
    current: { time: days[0] + 'T12:15', temperature_2m: temperature, apparent_temperature: temperature > 0 ? 21 : -25,
      relative_humidity_2m: 99, pressure_msl: 1012, wind_speed_10m: 100, wind_direction_10m: 251, visibility: 0,
      cloud_cover: 99, weather_code: code, is_day: 1 },
    hourly: { time, temperature_2m: time.map((_, i) => temperature + i % 4), relative_humidity_2m: time.map(() => 94),
      uv_index: time.map(() => uv) },
    daily: { time: days, temperature_2m_min: days.map(() => temperature - 4), temperature_2m_max: days.map(() => temperature + 4),
      weather_code: days.map(() => code), uv_index_max: days.map(() => uv), precipitation_probability_max: days.map(() => 95),
      wind_speed_10m_max: days.map(() => 25), wind_direction_10m_dominant: days.map(() => 90),
      sunrise: days.map(d => d + 'T06:00'), sunset: days.map(d => d + 'T19:00'), daylight_duration: days.map(() => 46800) },
  };
  if (scenario === 'expiry') {
    // Tomorrow's record must remain in Next Days, never in the current card or today's alerts.
    for (const values of Object.values(payload.daily)) values.shift();
    payload.daily.temperature_2m_max[0] = 43;
  }
  return payload;
}

async function open(path, [width, height], scenario = 'normal', slow = !fast) {
  const context = await browser.newContext({ viewport: { width, height }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo',
    isMobile: width < 500, hasTouch: width < 500, permissions: [], serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const client = await context.newCDPSession(page);
  await client.send('Network.enable');
  await client.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (slow) await client.send('Network.emulateNetworkConditions', { offline: false, latency: 150,
    downloadThroughput: 200000, uploadThroughput: 93750, connectionType: 'cellular3g' });
  const stats = { path, width, scenario, receivedBytes: 0, requestHeaderEstimateBytes: 0, hits: 0, weatherCalls: 0,
    errors: [], injectedFailures: [], assets: [] };
  const files = new Map();
  page.on('pageerror', error => stats.errors.push(String(error).slice(0, 250)));
  page.on('console', message => {
    if (message.type() !== 'error') return;
    const injected = scenario === 'offline' && message.location().url.startsWith('https://api.open-meteo.com/') &&
      message.text().includes('ERR_INTERNET_DISCONNECTED');
    (injected ? stats.injectedFailures : stats.errors).push(message.text().slice(0, 220));
  });
  client.on('Network.requestWillBeSent', ({ requestId, request }) => {
    if (!request.url.startsWith('http')) return;
    files.set(requestId, new URL(request.url).pathname);
    stats.requestHeaderEstimateBytes += Buffer.byteLength(request.url + JSON.stringify(request.headers));
  });
  client.on('Network.requestServedFromCache', () => stats.hits++);
  client.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => {
    stats.receivedBytes += encodedDataLength;
    stats.assets.push([files.get(requestId), encodedDataLength]);
  });
  await page.addInitScript(scenario => {
    window.probe = { events: [], longTasks: [], lcp: 0, lastPress: null };
    const bounds = rect => [rect.x, rect.y, rect.width, rect.height].map(n => Math.round(n * 10) / 10);
    document.addEventListener('pointerdown', event => {
      const control = event.target.closest('[role="button"],[role="tab"],[role="link"],[role="switch"]');
      const press = control && { role: control.role, rect: bounds(control.getBoundingClientRect()),
        x: event.clientX, y: event.clientY };
      window.probe.lastPress = press;
      if (press) requestAnimationFrame(() => requestAnimationFrame(() => {
        press.twoFrameMs = Math.round(performance.now() - event.timeStamp);
      }));
    }, true);
    for (const type of ['layout-shift', 'longtask', 'largest-contentful-paint']) {
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          if (type === 'layout-shift') window.probe.events.push({ ms: Math.round(entry.startTime), score: entry.value,
            recentInput: entry.hadRecentInput, affected: entry.sources.map(src => ({
              node: (src.node?.getAttribute?.('aria-label') || src.node?.innerText || src.node?.nodeName || '').slice(0, 62),
              from: bounds(src.previousRect), to: bounds(src.currentRect),
            })) });
          if (type === 'longtask') window.probe.longTasks.push(Math.round(entry.duration));
          if (type === 'largest-contentful-paint') window.probe.lcp = Math.round(entry.startTime);
        }
      }).observe({ type, buffered: true });
    }
    if (scenario !== 'denied') localStorage.setItem('@WeatherSunscreen:lastLocation', JSON.stringify({
      coords: { latitude: -23.55, longitude: -46.63 },
      details: { city: scenario === 'stress' ? 'São José do Vale do Rio Preto' : 'São Paulo', country: 'Brasil', timezone: 'America/Sao_Paulo' },
    }));
    if (scenario === 'inbox') localStorage.setItem('@WeatherSunscreen:settings',
      JSON.stringify({ weatherAlerts: true, uvAlerts: true }));
    if (scenario === 'expiry') {
      localStorage.setItem('@WeatherSunscreen:lastLocation', JSON.stringify({ latitude: -23.55, longitude: -46.63 }));
      localStorage.setItem('@WeatherSunscreen:settings', JSON.stringify({ weatherAlerts: true }));
    }
    if (scenario === 'timer-read' || scenario === 'settings-read') {
      const appliedAt = Date.now();
      window.probe.deadline = appliedAt + 3600000;
      localStorage.setItem('@sunscreen_application', JSON.stringify({
        currentApplication: { appliedAt, reapplyAt: window.probe.deadline, uvIndex: 9 },
      }));
      localStorage.setItem('@WeatherSunscreen:settings', JSON.stringify({ notificationsEnabled: true }));
      const blocked = scenario === 'timer-read' ? '@sunscreen_application' : '@WeatherSunscreen:settings';
      const read = Storage.prototype.getItem;
      Storage.prototype.getItem = function (key) {
        if (key !== blocked) return read.call(this, key);
        Storage.prototype.getItem = read;
        throw new Error('Injected read failure');
      };
    }
  }, scenario);
  await page.route('https://api.open-meteo.com/**', async route => {
    stats.weatherCalls++;
    await new Promise(resolve => setTimeout(resolve, fast ? 90 : scenario === 'early' ? 110 : 1250));
    if (scenario === 'offline') await route.abort('internetdisconnected').catch(() => {});
    else await route.fulfill({ json: weather(scenario), headers: { 'Access-Control-Allow-Origin': '*' } }).catch(() => {});
  });
  const response = await page.goto(base + path, { waitUntil: 'load', timeout: 60000 });
  stats.http = response?.status();
  await page.waitForTimeout(fast ? 440 : 2600);
  await page.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => stats.errors.push('Never idle'));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(fast ? 150 : 850);
  Object.assign(stats, await page.evaluate(() => ({
    ...window.probe, fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0),
    overflow: document.documentElement.scrollWidth - innerWidth, body: document.body.innerText.slice(0, 1600),
    visibleHeaders: [...document.querySelectorAll('[role="heading"]')].filter(node => {
      const box = node.getBoundingClientRect();
      if (!box.width || !box.height || box.top > innerHeight || box.bottom < 0) return false;
      const target = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      return node.contains(target) || target?.contains(node);
    }).map(node => node.innerText.slice(0, 80)),
    controls: [...document.querySelectorAll('[role="button"],[role="link"],[role="switch"],[role="tab"]')].flatMap(node => {
      const r = node.getBoundingClientRect();
      if (!r.width || !r.height || node.closest('[aria-hidden="true"]')) return [];
      return [{ label: (node.getAttribute('aria-label') || node.innerText || '').slice(0, 64),
        rect: [r.x, r.y, r.width, r.height].map(n => Math.round(n)) }];
    }),
    transparent: [...document.querySelectorAll('[role="button"],[role="link"]')].filter(node => {
      for (let el = node; el; el = el.parentElement) if (Number(getComputedStyle(el).opacity) === 0) return true;
      return false;
    }).map(node => node.getAttribute('aria-label')),
  })));
  const key = (path.replace(/[^a-z0-9-]/gi, '_') || 'home') + '-' + width + '-' + scenario;
  if (fast || ['/', '/forecast', '/weather', '/settings', '/uv', '/messages', '/site/', '/glass-gallery'].includes(path))
    await page.screenshot({ path: output + '/' + key + '.png', timeout: 6000 }).catch(() => stats.errors.push('screenshot'));
  console.log(width, path, scenario, stats.http, stats.receivedBytes, stats.events.length, stats.weatherCalls,
    stats.body.slice(0, 38).replaceAll('\n', ' '), stats.errors[0]?.slice(0, 88) ?? '');
  if (stats.http !== 200 || stats.overflow > 0 || !stats.body || stats.hits || stats.errors.length || stats.transparent.length)
    report.failures.push([width, path, scenario, 'load']);
  if (stats.events.length) report.failures.push([width, path, scenario, 'layout shifted during load']);
  if (path === '/' && ['normal', 'early', 'retention'].includes(scenario) && (!stats.body.includes('20°C') || stats.weatherCalls !== 1))
    report.failures.push([width, path, scenario, 'reading']);
  if (path === '/' && ['denied','offline','missing'].includes(scenario)) {
    const expected = { denied: 'Allow Location', offline: 'Weather unavailable', missing: 'No current UV reading' };
    const apply = page.getByRole('button', { name: 'Apply Sunscreen', exact: true });
    if (!stats.body.includes(expected[scenario]) || await apply.count() !== 1 || !await apply.isDisabled() ||
        stats.body.includes('SPF 50+') || (scenario === 'denied' && stats.weatherCalls !== 0))
      report.failures.push([width, path, scenario, 'fallback']);
  }
  if (path === '/' && scenario === 'stress' && (!stats.body.includes('-19°C') || !stats.body.includes('Low')))
    report.failures.push([width, path, scenario, 'classification']);
  const screen = path.split('/').filter(part => part && !part.startsWith('(')).at(-1) ?? 'home';
  const heading = { home: 'Today', weather: 'Details', settings: 'Settings', uv: 'UV Index', messages: 'Messages',
    forecast: '10-day forecast', detail: 'Message', modal: 'About this forecast', 'glass-gallery': 'Today' }[screen];
  if (heading && stats.controls.some(({ rect }) => rect[2] < 48 || rect[3] < 48))
    report.failures.push([width, path, scenario, 'small hit target']);
  if (heading && !stats.visibleHeaders.includes(heading)) report.failures.push([width, path, scenario, 'wrong screen', heading]);
  if (scenario === 'inbox' && !stats.body.includes('4 unread of 4')) report.failures.push([width, path, scenario, 'alerts']);
  if (stats.body.includes('returned an object') || stats.body.includes('NaN')) report.failures.push([width, path, scenario, 'invalid text']);
  report.cold.push(structuredClone(stats));
  return { context, page, client, stats };
}

async function act(page, name, click, after = 1100) {
  const before = await page.evaluate(() => {
    window.probe.lastPress = null;
    return window.probe.events.length;
  });
  const start = performance.now();
  await click();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const latency = Math.round(performance.now() - start);
  if (after) await page.waitForTimeout(after);
  const info = await page.evaluate(before => ({ width: innerWidth, path: location.pathname,
    events: window.probe.events.slice(before), press: window.probe.lastPress, body: document.body.innerText.slice(0, 200) }), before);
  if (!info.press || !Number.isFinite(info.press.twoFrameMs))
    report.failures.push([info.width, name, 'missing hit target or frame sample']);
  for (const { node, from, to } of info.events.flatMap(event => event.affected)) {
    if (from.some((value, i) => value !== to[i])) report.failures.push([info.width, name, 'layout shifted', node, from, to]);
  }
  report.interactions.push({ name, latency, ...info });
  return info;
}

function tab(page, name) {
  return page.getByRole('tab', { name, exact: true }).click();
}

async function recover(profile, scenario) {
  const { context, page, stats } = await open('/', profile, scenario);
  const press = name => page.getByRole('button', { name, exact: true }).click();
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('@sunscreen_application'))?.currentApplication);
  try {
    if (scenario === 'expiry') {
      const rules = await page.evaluate(() => JSON.parse(localStorage.getItem('@WeatherSunscreen:messages')).map(m => m.data.ruleName));
      if (!rules.includes('High Wind Warning') || rules.includes('Rain Alert') ||
          !stats.body.includes('43°C') || stats.body.includes('↑ 43°C') || !stats.body.includes('Saved location'))
        throw Error('Missing or misdated forecast');
      const spf = page.getByText(/^SPF \d+\+$/);
      await spf.waitFor();
      // Hold the response until after Apply. A fast fixture would mask the race.
      let held;
      await page.route('https://api.open-meteo.com/**', route => { held = route; });
      await page.clock.setFixedTime(new Date(Date.now() + 6 * 60_000));
      const requested = page.waitForRequest('https://api.open-meteo.com/**');
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      await requested;
      await spf.waitFor({ state: 'hidden' });
      const apply = page.getByRole('button', { name: 'Apply Sunscreen', exact: true });
      if (!await apply.isDisabled()) throw Error('Expired UV still actionable');
      await apply.evaluate(el => el.click());
      if (await saved()) throw Error('Used expired UV');
      const live = weather('normal');
      live.hourly.uv_index.fill(0);
      await held.fulfill({ json: live, headers: { 'Access-Control-Allow-Origin': '*' } });
      await spf.waitFor();
      await act(page, 'Apply with UV zero', () => press('Apply Sunscreen'));
      if ((await saved())?.uvIndex !== 0) throw Error('Valid UV zero did not restore Apply');
    } else {
      if (!stats.body.includes('Existing reminders') || stats.body.includes('Apply Sunscreen')) throw Error('Read failure hidden');
      if (scenario === 'settings-read' && stats.body.includes('SPF 50+')) throw Error('Used default skin profile');
      const recovery = await act(page, 'Retry ' + scenario, () => press('Retry'));
      if (recovery.events.length) throw Error('Layout shifted while restoring the reminder');
      await page.getByText('60 min', { exact: true }).waitFor();
      await page.getByText('SPF 50+', { exact: true }).waitFor();
      if ((await saved()).reapplyAt !== stats.deadline) throw Error('Saved reminder changed');
    }
    if (stats.errors.length) throw Error(stats.errors.join(', '));
  } catch (error) { report.failures.push([scenario, profile[0], String(error).slice(0, 320)]); }
  finally { await context.close(); }
}

async function navigate(profile) {
  const { context, page, stats } = await open('/', profile, 'early');
  const exact = label => page.getByText(label, { exact: true }).filter({ visible: true }).first().click();
  const button = label => page.getByRole('button', { name: label, exact: true }).first().click();
  try {
    for (const label of ["Details", 'UV & SPF', '10-day forecast']) {
      await act(page, label, () => exact(label));
      await act(page, 'Back', () => button('Back'));
    }
    await act(page, 'Apply', () => button('Apply Sunscreen'));
    await act(page, 'Reapply', () => button('Reapply Now'));
    const record = () => page.evaluate(() => localStorage.getItem('@sunscreen_application'));
    const earlier = await record();
    await act(page, 'Clear', () => button('Clear'));
    if (!earlier || JSON.parse(await record()).currentApplication !== null) throw Error('Clear did not persist');
    await act(page, 'Undo clear', () => button('Undo'));
    if (await record() !== earlier) throw Error('Undo changed the saved deadline');
    await act(page, 'Settings', () => tab(page, 'Settings'));
    await act(page, 'Fahrenheit', () => exact('°F'));
    await act(page, 'Dark', () => button('Dark'));
    await page.screenshot({ path: output + '/settings-' + profile[0] + '-dark.png' });
    await act(page, 'Light', () => button('Light'));
    await act(page, 'Home', () => tab(page, 'Home'));
    await page.getByText('68°F', { exact: true }).first().waitFor();
    // Chrome may only attribute the shift to other elements. Check the actual targets on Home.
    const timerBoxes = async (title, clear, reapply) => ({
      title: await page.getByRole('heading', { name: title, exact: true }).boundingBox(),
      clear: await page.getByRole('button', { name: clear, exact: true }).boundingBox(),
      reapply: await page.getByRole('button', { name: reapply, exact: true }).boundingBox(),
    });
    const en = await timerBoxes('Reapply timer', 'Clear', 'Reapply Now');
    await act(page, 'Settings', () => tab(page, 'Settings'));
    await act(page, 'Portuguese', () => exact('Português'));
    await act(page, 'Início', () => tab(page, 'Início'));
    await page.getByText('68°F', { exact: true }).first().waitFor();
    const pt = await timerBoxes('Reaplicação', 'Limpar', 'Reaplicar Agora');
    report.timerGeometry.push({ width: profile[0], en, pt });
    if (Object.values(en).includes(null) || !isDeepStrictEqual(en, pt)) throw Error('Timer geometry changed across languages');
    await act(page, 'Messages', () => tab(page, 'Mensagens'));
    if (stats.errors.length) throw new Error(stats.errors.join(', '));
  } catch (error) { report.failures.push(['interaction', profile[0], String(error).slice(0, 340)]); }
  finally { await context.close(); }
}

async function memory(profile) {
  const { context, page, client, stats } = await open('/', profile, 'retention', false);
  await client.send('Performance.enable');
  // These sessions run sequentially after the cold contexts close. Count what
  // reaches the HTTP server independently of Chrome's request notifications.
  const serverRequests = new Map();
  const attempts = new Map();
  function count(map, url) {
    const path = new URL(url, base).pathname;
    map.set(path, (map.get(path) ?? 0) + 1);
  }
  const countRequest = req => count(serverRequests, req.url);
  server.on('request', countRequest);
  client.on('Network.requestWillBeSent', ({ request }) => {
    if (request.url.startsWith(base + '/')) count(attempts, request.url);
  });
  const samples = [0, 1, 5, 10, 15, 20];
  if (mode === 'retention') samples.push(40, 60, 80, 100, 150, 200);
  try {
    for (let i = 0; i <= samples.at(-1); ++i) {
      if (i) for (const destination of ['Settings', 'Home']) {
        await act(page, 'loop ' + destination, () => tab(page, destination), 0);
        const expected = destination === 'Home' ? '/' : '/settings';
        if (report.interactions.at(-1).path !== expected) throw Error('Navigation missed ' + destination);
      }
      if (samples.includes(i)) {
        await client.send('HeapProfiler.collectGarbage');
        const heap = await client.send('Runtime.getHeapUsage');
        const dom = await client.send('Memory.getDOMCounters');
        report.memory.push({ width: profile[0], cycles: i, bytes: heap.usedSize, ...dom,
          weatherCalls: stats.weatherCalls, responses: stats.assets.length, receivedBytes: stats.receivedBytes,
          requestHeaderEstimateBytes: stats.requestHeaderEstimateBytes,
          navigationAttempts: Object.fromEntries(attempts), navigationRequests: Object.fromEntries(serverRequests) });
      }
    }
    if (stats.errors.length) throw Error(stats.errors.join(', '));
  } catch (error) {
    report.failures.push(['retention', profile[0], String(error).slice(0, 340)]);
  } finally {
    server.off('request', countRequest);
    await context.close();
  }
}

try {
  const entries = [];
  if (mode !== 'flows') for (const path of fast ? ['/', '/uv', '/forecast', '/settings', '/messages', '/site/'] : paths) {
    for (const size of profiles) entries.push([path, size, 'normal']);
  }
  for (const scenario of ['denied', 'offline', 'stress', 'missing', 'inbox']) entries.push([scenario === 'inbox' ? '/messages' : '/', profiles[0], scenario]);
  async function visit() {
    while (entries.length) {
      const args = entries.shift();
      const { context } = await open(...args);
      await context.close();
    }
  }
  if (!['retention', 'recovery'].includes(mode)) await Promise.all([visit(), visit(), visit()]);
  if (!fast && mode !== 'recovery') {
    if (mode !== 'retention') for (const size of profiles) await navigate(size);
    for (const size of profiles) await memory(size);
  }
  if (mode === 'all' || mode === 'recovery') for (const scenario of ['expiry', 'timer-read', 'settings-read']) {
    await Promise.all(profiles.map(profile => recover(profile, scenario)));
  }
} finally {
  writeFileSync(output + '/report.json', JSON.stringify(report, null, 2) + '\n');
  await browser.close();
  server.close();
}
console.log('Complete', report.cold.length, 'visits', report.interactions.length, 'actions', report.failures.length, 'failures');
if (report.failures.length) process.exitCode = 1;
