import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

const { SIMULATOR_ID: device, AXE_DEVICE_SET_PATH: deviceSet } = process.env;
const [platform, screen] = process.argv.slice(2);
const locale = process.env.STORE_LOCALE ?? 'en-US';
if (!['en-US', 'pt-BR'].includes(locale)) throw Error('Use STORE_LOCALE=en-US or pt-BR');
if (!['ios', 'ios-ipad'].includes(platform) || !/^[a-f\d-]{36}$/i.test(device ?? '')) {
  throw Error('Set SIMULATOR_ID to the UDID of a booted test simulator');
}
const t = JSON.parse(readFileSync(new URL('../src/i18n/' + (locale === 'en-US' ? 'en' : locale) + '.json', import.meta.url)));
const screens = { home: t.ui.today, uv: t.uv.title, forecast: t.ui.forecast, settings: t.settings.title,
  messages: t.messages.title, details: t.weatherDetails.title };
if (screen && !Object.hasOwn(screens, screen)) throw Error('Choose ' + Object.keys(screens).join(', '));
const sim = ['simctl', ...(deviceSet ? ['--set', deviceSet] : [])];
const list = JSON.parse(execFileSync('xcrun', [...sim, 'list', 'devices', 'booted', '-j']));
const match = Object.values(list.devices).flat().find(d => d.udid === device);
const type = platform === 'ios' ? 'iPhone' : 'iPad';
if (!match?.deviceTypeIdentifier.includes(type)) throw Error('Choose a booted ' + type + ' simulator');
const dir = fileURLToPath(new URL(`../.scratch/store/${platform}/${locale}/${Date.now()}`, import.meta.url));
function visibleHeading(node, title, height) {
  const rect = node.frame;
  return (node.role === 'AXHeading' && node.AXLabel === title && rect.y >= 0 && rect.y + rect.height <= height)
    || node.children?.some(child => visibleHeading(child, title, height));
}
function capture(name) {
  const tree = JSON.parse(execFileSync('axe', ['describe-ui', '--udid', device], { maxBuffer: 4000000 }));
  const [app] = tree;
  if (tree.length !== 1 || app.AXLabel !== 'Weather Sunscreen' || !visibleHeading(app, screens[name], app.frame.height)) {
    throw Error('Open Weather Sunscreen, dismiss dialogs and scroll to ' + screens[name]);
  }
  mkdirSync(dir, { recursive: true });
  const file = dir + '/' + name + '.png';
  execFileSync('xcrun', [...sim, 'io', device, 'screenshot', file]);
  if (!statSync(file).size) throw Error('Empty screenshot');
  console.log(file);
}

if (screen) capture(screen);
else {
  if (!stdin.isTTY) throw Error('Choose a screen for non-interactive capture');
  const input = createInterface({ input: stdin, output: stdout });
  try {
    for (const [name, title] of Object.entries(screens)) {
      if (await input.question('Open ' + title + ' and press Enter, or type s to skip. ') !== 's') capture(name);
    }
  } finally {
    input.close();
  }
}
