import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import ts from 'typescript';

const work = resolve('.scratch/verification');
mkdirSync(work, { recursive: true });
const tla = process.env.TLA_BIN ? resolve(process.env.TLA_BIN) : 'tla';
const baseline = JSON.parse(readFileSync('tests.json', 'utf8')).checks.formal.models;
const followUp = {
  Expiry: ['FreshWhenApplied', 'ExpiredHidden', 'MissingBlocked', 'ZeroAllowed'],
  LocalDay: ['SameCalendarDay'],
  Restoration: ['PreserveUnknown', 'MatchesRestored'],
  Undo: ['ConfirmedOnly', 'RetryUndo'],
};
const checks = [];
const controls = [];
function check(name, tool, args, violation) {
  const cwd = violation ? work + '/controls' : work;
  const { status, stdout, stderr, error } = spawnSync(tool, args, { cwd, encoding: 'utf8' });
  const log = [stdout, stderr, error].filter(Boolean).join('\n');
  const result = { name, checker: tool === tla ? 'tla' : 'everystate', status,
    states: Number(log.match(/(\d+) distinct states found/i)?.[1] ?? log.match(/"distinct"\s*:\s*(\d+)/)?.[1]) || null };
  if (violation) controls.push({ ...result, violation });
  else checks.push(result);
  console.log(name, result.checker, status, result.states, violation ?? '');
  writeFileSync(cwd + '/' + name + '.' + result.checker + '.log', log);
  const expected = violation ? status === 12 && log.includes(violation) : status === 0;
  if (!expected || !result.states || result.states < 2) {
    process.exitCode = 1;
    console.error(log.slice(-600));
  }
}

function verify(name, source, predicates, violation) {
  const cwd = violation ? work + '/controls' : work;
  const file = name + '.tla';
  const cfg = name + '.cfg';
  writeFileSync(cwd + '/' + file, source);
  writeFileSync(cwd + '/' + cfg, ['INIT Init', 'NEXT Next', ...predicates.map(p => 'INVARIANT ' + p), ''].join('\n'));
  check(name, tla, [file, '-config', cfg, '-noTE'], violation);
  check(name, 'everystate', ['-workers', '1', '-Xmx512m', '-config', cfg, '-json', file], violation);
}

for (const file of readdirSync('verification').filter(file => file.endsWith('.tla'))) {
  const name = file.slice(0, -4);
  const properties = followUp[name] ?? baseline.filter(row => row.model === name).map(row => row.property);
  if (!properties.length) throw new Error('Missing predicates for ' + name);
  verify(name, readFileSync('verification/' + file, 'utf8'), properties);
}
const required = new Set([...baseline.map(item => item.model), ...Object.keys(followUp)]);
if (checks.length !== 2 * required.size) throw new Error('Missing model');

function body(path, name) {
  const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true);
  const fn = source.statements.find(node => ts.isFunctionDeclaration(node) && node.name.text === name);
  return fn.body.statements.map(statement => statement.getText(source));
}
const classify = body('src/utils/uv.ts', 'calculateUVLevel');
// Domain below is finite and nonnegative. The invalid-input exception is outside it.
const valid = classify.filter(row => !row.includes('throw new RangeError'));
if (valid.length + 1 !== classify.length) throw new Error('Review UV domain restriction');
const interval = body('src/services/SunscreenTrackerService.ts', 'reminderMinutes');
const tenths = Array.from({ length: 121 }, (_, i) => i).join(' | ');
const models = {
  UV: [
    'function classify(uvIndex: number): string {', ...valid, '}',
    'let observed = 0;',
    'export const observe = (value: ' + tenths + ') => { observed = value; };',
    'export const consistent = () => classify(observed / 10) === (observed < 25 ? "low" : observed < 55 ? "moderate" : observed < 75 ? "high" : observed < 105 ? "very-high" : "extreme");',
  ],
  Deadline: [
    'function minutes(uv: number, humidity: number, isSwimming: boolean): number {', ...interval, '}',
    'let due = 120;', 'let swimming = false;',
    'export const apply = (uv: 0 | 2 | 3 | 5 | 6 | 7 | 8 | 10 | 11 | 12, humidity: 0 | 60 | 61 | 80 | 81 | 100, isSwimming: boolean) => {',
    'swimming = isSwimming;', 'due = minutes(uv, humidity, isSwimming);', '};',
    'export const withinBounds = () => due >= 30 && due <= (swimming ? 40 : 120);',
  ],
};
for (const [name, lines] of Object.entries(models)) {
  const file = name + '.tla.ts';
  writeFileSync(work + '/' + file, lines.join('\n'));
  check(name, tla, [file, '-noTE']);
}
for (const result of checks.filter(row => row.checker === 'everystate')) {
  if (checks.find(row => row.name === result.name && row.checker === 'tla')?.states !== result.states) {
    throw new Error('Checker disagreement: ' + result.name);
  }
}
writeFileSync(work + '/checks.json', JSON.stringify(checks, null, 2) + '\n');

// Each disposable mutation must produce the intended counterexample in both tools.
mkdirSync(work + '/controls', { recursive: true });
for (const [name, property, from, to] of [
  ['Watch', 'NoOverlap', 'accepting /\\ id = latest THEN', 'accepting THEN'],
  ['Startup', 'CoreBeforeData', 'queued /\\ inbox = "ready"', 'queued'],
  ['Presentation', 'VisibleAfterEntrance', 'UNCHANGED <<settingsReady, snapshot, visible>>',
    "visible' = FALSE /\\ UNCHANGED <<settingsReady, snapshot>>"],
  ['Reminder', 'CompletionSchedules', "fired' = TRUE", "fired' = FALSE"],
  ['Expiry', 'FreshWhenApplied', 'rendered = "live" /\\ age < 5', 'rendered = "live"'],
  ['LocalDay', 'SameCalendarDay', 'IF row = "absent" THEN "none"', 'IF row # "complete" THEN "tomorrow"'],
  ['Restoration', 'PreserveUnknown', '~reconciled /\\ Known', '~reconciled'],
  ['Undo', 'RetryUndo', "previous' = previous", "previous' = \"none\""],
]) {
  const source = readFileSync('verification/' + name + '.tla', 'utf8');
  if (source.split(from).length !== 2) throw new Error('Review control for ' + name);
  verify(name, source.replace(from, to), [property], property);
}
writeFileSync(work + '/controls/checks.json', JSON.stringify(controls, null, 2) + '\n');
