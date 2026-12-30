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

Run heavy jobs under the host test lock. The deployment minimum is 16.4. For a physical build select the paired device, enable automatic signing and omit the simulator signing override. Verify the installed version and running process. A returned launch PID alone does not demonstrate a successful startup.

## Hosted iOS verification

The [build job](../scripts/build-ios-simulator.sh) compiles one unsigned arm64 simulator app. Each [acceptance job](../scripts/ios-simulator-check.sh) checks the artifact digest through the workflow, then verifies the platform, executable, embedded JavaScript bundle, app identifier, version and build number before installation. The archived app is a simulator binary and cannot go to TestFlight.

Both jobs start on fresh simulators. Each has a 12-minute limit and reports independently.

- [Clean install](../.maestro/reminder.yaml) starts with no saved timer. A missing UV reading must disable Apply. The job saves a screenshot, stops the app and confirms no timer was written.
- [Upgrade](../.maestro/upgrade.yaml) writes a legacy location and a current-format timer into the app container. An existing manifest fails setup. With permission denied, Maestro checks the saved location, Clear, Undo, restart and two deep links. Byte equality applies to this fixture.

Only accept a run if both jobs pass against the same build. Neither depends on the other's data or launch order.

The first Settings link can open the app directly or show the [iOS confirmation dialog](https://docs.maestro.dev/reference/commands-available/openlink). The upgrade flow must see either the exact Open button or the Appearance heading. If the prompt appears, the test taps the enabled button and verifies that the prompt disappears. Both paths must reach Appearance. The warm Weather link must then show Details and remove Appearance.

On failure, inspect the last completed step and the matching `ios-reminder-failure` or `ios-upgrade-failure` artifact. CI keeps available Maestro screenshots for one day. It excludes raw command logs. A completed tap alone cannot establish which screen opened.

## Verify on an isolated simulator

1. Start with denied permission and empty storage. Verify that Apply stays disabled. Grant location access with simulated coordinates and open Home. Tap near the edge of Apply Sunscreen. Confirm a single timer appears.
2. Turn on Reduce Motion, tap Undo and restart the app. The tracker should still offer Apply Sunscreen.
3. In Settings, select Fahrenheit and confirm Reset Settings. Verify Celsius returns and the alert disappears.
4. Terminate the app and open `weathersunscreenapp:///settings`. Verify Appearance opens directly. With the app running, open `weathersunscreenapp:///weather` and check the temperature accessibility label includes the translated condition.
5. Simulate a failed UV request without a cache. Check that retry replaces the reading and new timer actions are unavailable. Return a current zero reading and verify the tracker is enabled again.
6. Run the tracker and settings tests for delayed writes, failed rollback, notification isolation and rapid edits. Use synthetic fixtures for failure checks.

## Signed update on a device

Record the original version, application time, expected deadline, swimming mode and reminder preference without recording the user’s location. Update in place. Never uninstall the old app or put simulator fixtures on a physical device.

For data saved by 1.0 or 1.2.3, compare application time and swimming mode after restore. Expect the earlier of the saved deadline and the new limit measured from application, 120 minutes normally or 40 minutes in swimming mode. The obsolete alert flag disappears on re-save. An interval that has already elapsed should read as due.

Check alerts separately from the visible timer. With permission and reminders enabled, suspend the app and observe actual delivery at the expected time. A scheduled request alone is insufficient. With the in-app switch off, expect no replacement alert. Do not remove unrelated notifications.

## Distribution

The registered bundle identifier is `com.mneves.weather-suncreen-app`. Preserve its spelling. Check App Store Connect for existing builds, verify the archive signature and version, and confirm the current support and privacy links are public. A Git tag does not upload a build. TestFlight processing, App Review submission and public availability each require separate confirmation.
