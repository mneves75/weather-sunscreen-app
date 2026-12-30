#!/usr/bin/env bash
# Only run on a fresh hosted runner with no account or saved app data.
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_OS:-}" == macOS ]]
app_id=$(node -p "require('./app.json').expo.ios.bundleIdentifier")
out="$RUNNER_TEMP/weather"
mkdir -p "$out"
xcodebuild -version
device=$(xcrun simctl list -j devices available | node -e '
  const runtimes = Object.entries(JSON.parse(require("node:fs").readFileSync(0)).devices)
    .filter(([os]) => os.includes(".iOS-")).sort(([a], [b]) => b.localeCompare(a, "en", {numeric:true}));
  const phone = runtimes.flatMap(([, devices]) => devices).find(d => d.name.startsWith("iPhone") && d.state === "Shutdown");
  if (!phone) throw new Error("No available iOS simulator");
  console.log(phone.udid);
')
xcrun simctl boot "$device"
trap 'xcrun simctl shutdown "$device"' EXIT
pod install --project-directory=ios > "$out/pods.log" 2>&1 || { tail -40 "$out/pods.log"; exit 1; }
xcodebuild -workspace ios/WeatherSunscreen.xcworkspace -scheme WeatherSunscreen \
  -configuration Release -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath "$out/Derived" -jobs 3 ARCHS=arm64 CODE_SIGNING_ALLOWED=NO \
  COMPILER_INDEX_STORE_ENABLE=NO build > "$out/xcode.log" 2>&1 || {
    grep -E 'error:|BUILD FAILED' "$out/xcode.log" | tail -25
    tail -12 "$out/xcode.log"
    exit 1
  }
app="$out/Derived/Build/Products/Release-iphonesimulator/WeatherSunscreen.app"
test -s "$app/main.jsbundle"
wc -c "$app/main.jsbundle"
xcrun simctl bootstatus "$device"
xcrun simctl install "$device" "$app"
cd "$RUNNER_TEMP"
curl -fLsS --retry 2 https://github.com/mobile-dev-inc/Maestro/releases/download/cli-2.14.0/maestro.zip -o maestro.zip
echo '8ec4d45b57d8fe1cabac5063fba93fe8badd1b0768a01918be2c192b28b96500  maestro.zip' | shasum -a 256 -c -
unzip -q maestro.zip
cd "$GITHUB_WORKSPACE"
export MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_DRIVER_STARTUP_TIMEOUT=300000
"$RUNNER_TEMP/maestro/bin/maestro" --device "$device" test -e "APP_ID=$app_id" .maestro/reminder.yaml
xcrun simctl io "$device" screenshot "$out/reminder.png"

# Exercise the persisted 1.x formats on this disposable runner after the clean-install flow.
xcrun simctl terminate "$device" "$app_id"
data=$(xcrun simctl get_app_container "$device" "$app_id" data)
manifest="$data/Library/Application Support/$app_id/RCTAsyncLocalStorage_V1/manifest.json"
node - "$manifest" "$out/timer.json" <<'NODE'
const fs = require('node:fs');
const [manifest, fixture] = process.argv.slice(2);
fs.mkdirSync(require('node:path').dirname(manifest), { recursive: true });
const stored = fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest)) : {};
require('node:assert/strict').equal(stored['@sunscreen_application'], undefined);
const appliedAt = Date.now();
stored['@WeatherSunscreen:lastLocation'] = JSON.stringify({ latitude: -23.55, longitude: -46.63 });
stored['@sunscreen_application'] = JSON.stringify({
  isSwimming: false, currentApplication: { appliedAt, reapplyAt: appliedAt + 3600000, reapplicationMinutes: 60, uvIndex: 9 },
});
fs.writeFileSync(fixture, stored['@sunscreen_application']);
fs.writeFileSync(manifest, JSON.stringify(stored));
NODE
"$RUNNER_TEMP/maestro/bin/maestro" --device "$device" test -e "APP_ID=$app_id" .maestro/upgrade.yaml
node - "$manifest" "$out/timer.json" <<'NODE'
const fs = require('node:fs');
const stored = JSON.parse(fs.readFileSync(process.argv[2]));
require('node:assert/strict').equal(stored['@sunscreen_application'], fs.readFileSync(process.argv[3], 'utf8'));
console.log('Original reminder record preserved across both launches');
NODE
