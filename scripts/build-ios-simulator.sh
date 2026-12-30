#!/usr/bin/env bash
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_OS:-}" == macOS ]] || {
  echo 'Requires a macOS GitHub Actions runner' >&2
  exit 1
}
out="$RUNNER_TEMP/weather"
mkdir -p "$out"
xcodebuild -version
pod install --project-directory=ios > "$out/pods.log" 2>&1 || { tail -40 "$out/pods.log"; exit 1; }
xcodebuild -workspace ios/WeatherSunscreen.xcworkspace -scheme WeatherSunscreen \
  -configuration Release -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath "$out/Derived" -jobs 3 ARCHS=arm64 CODE_SIGNING_ALLOWED=NO \
  COMPILER_INDEX_STORE_ENABLE=NO build > "$out/xcode.log" 2>&1 || {
    grep -E 'error:|BUILD FAILED' "$out/xcode.log" | tail -25
    tail -12 "$out/xcode.log"
    exit 1
  }
products="$out/Derived/Build/Products/Release-iphonesimulator"
test -s "$products/WeatherSunscreen.app/main.jsbundle"
tar -C "$products" -cf "$out/ios-release.tar" WeatherSunscreen.app
wc -c "$products/WeatherSunscreen.app/main.jsbundle" "$out/ios-release.tar"
