# Weather Sunscreen 1.4.0 on iOS

With a current UV reading, Home records an application after local storage confirms the write. Undo restores the previous timer and swimming mode. It remains available until the next tracker change or the end of the session. Restarting preserves the last saved result. A failed save leaves the previous record visible and allows another attempt. The app does not queue a failed change for later.

## Build the current checkout

Use Node 26 and the committed npm lockfile. Expo SDK 58 generates a SceneDelegate backed by ExpoAppSceneDelegate. The SDK 54 plugin from 1.2.3 would add a second scene delegate. Check a fresh prebuild and test the URLs below after Expo changes.

```sh
./init.sh install
./init.sh check
npx expo prebuild --platform ios --no-install
(cd ios && pod install)
xcodebuild -workspace ios/WeatherSunscreen.xcworkspace \
  -scheme WeatherSunscreen -configuration Release \
  -destination 'generic/platform=iOS Simulator' \
  -sdk iphonesimulator ARCHS=arm64 CODE_SIGNING_ALLOWED=NO build
```

Run heavy jobs under the host test lock. The deployment minimum is 16.4. The [CI runner](../scripts/ios-simulator-check.sh) installs an unsigned simulator build on a disposable device. For a physical build select the paired device, enable automatic signing and omit the simulator signing override. Verify the installed version and running process. A returned launch PID alone does not demonstrate a successful startup.

## Verify on an isolated simulator

1. Start with denied permission and empty storage. Verify that Apply stays disabled. Grant location access with simulated coordinates and open Home. Tap near the edge of Apply Sunscreen. Confirm a single timer appears.
2. Turn on Reduce Motion, tap Undo and restart the app. The tracker should still offer Apply Sunscreen.
3. In Settings, select Fahrenheit and confirm Reset Settings. Verify Celsius returns and the alert disappears.
4. Terminate the app and open `weathersunscreenapp:///settings`. Verify Appearance opens directly. With the app running, open `weathersunscreenapp:///weather` and check the temperature accessibility label includes the translated condition.
5. Simulate a failed UV request without a cache. Check that retry replaces the reading and new timer actions are unavailable. Return a current zero reading and verify the tracker is enabled again.
6. Run the tracker and settings tests for delayed writes, failed rollback, notification isolation and rapid edits. Use synthetic fixtures for failure checks.

## Distribution

The registered bundle identifier is `com.mneves.weather-suncreen-app`. Preserve its spelling. Check App Store Connect for existing builds, verify the archive signature and version, and confirm the current support and privacy links are public. A Git tag does not upload a build. TestFlight processing, App Review submission and public availability each require separate confirmation.
