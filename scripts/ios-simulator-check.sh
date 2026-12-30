#!/usr/bin/env bash
# Only run on a fresh hosted runner with no account or saved app data.
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_OS:-}" == macOS ]] || {
  echo 'Requires a macOS GitHub Actions runner' >&2
  exit 1
}
[[ $# == 1 && ( ${1:-} == reminder || ${1:-} == upgrade ) ]] || {
  echo 'Expected one flow (reminder or upgrade)' >&2
  exit 2
}
flow=$1
out="$RUNNER_TEMP/weather"
tar -xf "$out/ios-release.tar" -C "$out"
app="$out/WeatherSunscreen.app"
test -s "$app/main.jsbundle"
executable=$(plutil -extract CFBundleExecutable raw -o - "$app/Info.plist")
test -f "$app/$executable"
test -x "$app/$executable"
app_id=$(plutil -convert json -o - "$app/Info.plist" | node -e '
  const assert = require("node:assert/strict");
  const config = require("./app.json").expo;
  const info = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
  assert.equal(info.CFBundleIdentifier, config.ios.bundleIdentifier);
  assert.equal(info.CFBundleShortVersionString, config.version);
  assert.equal(info.CFBundleVersion, config.ios.buildNumber);
  assert.equal(info.DTPlatformName, "iphonesimulator");
  console.log(info.CFBundleIdentifier);
')
device=$(xcrun simctl list -j devices available | node -e '
  const runtimes = Object.entries(JSON.parse(require("node:fs").readFileSync(0)).devices)
    .filter(([os]) => os.includes(".iOS-")).sort(([a], [b]) => b.localeCompare(a, "en", {numeric:true}));
  const phone = runtimes.flatMap(([, devices]) => devices).find(d => d.name.startsWith("iPhone") && d.state === "Shutdown");
  if (!phone) throw new Error("No available iOS simulator");
  console.log(phone.udid);
')
xcrun simctl boot "$device"
trap 'xcrun simctl shutdown "$device"' EXIT
echo 'Preparing Maestro while the simulator boots'
cd "$RUNNER_TEMP"
curl -fLsS --retry 2 https://github.com/mobile-dev-inc/Maestro/releases/download/cli-2.14.0/maestro.zip -o maestro.zip
echo '8ec4d45b57d8fe1cabac5063fba93fe8badd1b0768a01918be2c192b28b96500  maestro.zip' | shasum -a 256 -c -
unzip -q maestro.zip
cd "$GITHUB_WORKSPACE"
xcrun simctl bootstatus "$device"
echo "Installing $app_id for $flow"
xcrun simctl install "$device" "$app"
data=$(xcrun simctl get_app_container "$device" "$app_id" data)
test -d "$data"
manifest="$data/Library/Application Support/$app_id/RCTAsyncLocalStorage_V1/manifest.json"

# Seed the old formats before the first launch. Never overwrite an existing manifest.
if [[ $flow == upgrade ]]; then
  node - "$manifest" "$out/timer.json" <<'NODE'
const fs = require('node:fs');
const [manifest, fixture] = process.argv.slice(2);
fs.mkdirSync(require('node:path').dirname(manifest), { recursive: true });
const appliedAt = Date.now();
const timer = JSON.stringify({
  isSwimming: false, currentApplication: { appliedAt, reapplyAt: appliedAt + 3600000, reapplicationMinutes: 60, uvIndex: 9 },
});
fs.writeFileSync(manifest, JSON.stringify({
  '@WeatherSunscreen:lastLocation': JSON.stringify({ latitude: -23.55, longitude: -46.63 }),
  '@sunscreen_application': timer,
}), { flag: 'wx' });
fs.writeFileSync(fixture, timer, { flag: 'wx' });
NODE
fi

export MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_DRIVER_STARTUP_TIMEOUT=300000
echo "Starting Maestro for $flow"
"$RUNNER_TEMP/maestro/bin/maestro" --device "$device" test \
  --test-output-dir="$out/maestro" -e "APP_ID=$app_id" ".maestro/$flow.yaml"
if [[ $flow == reminder ]]; then
  xcrun simctl io "$device" screenshot "$out/reminder.png"
  xcrun simctl terminate "$device" "$app_id"
fi

node - "$flow" "$manifest" "$out/timer.json" <<'NODE'
const fs = require('node:fs');
const [flow, manifest, fixture] = process.argv.slice(2);
const stored = fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest)) : {};
const expected = flow === 'upgrade' ? fs.readFileSync(fixture, 'utf8') : undefined;
require('node:assert/strict').equal(stored['@sunscreen_application'], expected);
console.log(flow === 'upgrade' ? 'Original reminder record preserved across both launches' : 'No timer created on clean install');
NODE
