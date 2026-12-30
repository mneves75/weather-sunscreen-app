# Weather Sunscreen operations

## Local development

Start with [Quick start](QUICKSTART.md). The Expo configuration and package version must agree. The iOS store identifier is `com.mneves.weather-suncreen-app`. The spelling matches the public listing. A Java package cannot contain hyphens. The Android configuration uses the historical identifier `com.mneves.weather_sunscreen_app`. Verify Play ownership and signing before any Play submission.

Use the installed Expo CLI. Keep generated iOS and Android projects out of Git. First generate them with `npx expo prebuild --no-install`, then run `pod install --project-directory=ios` for local iOS builds. SDK 58 in this checkout generates a minimum iOS deployment target of 16.4. Confirm the audience impact when updating the store.

## Preflight

```sh
./init.sh install
npx expo install --check
./init.sh check
./init.sh browser
npm run check:models
npm run measure:wire
```

The browser replay requires local Chrome. Use TLA-ts 0.0.36 and everystate 0.4.14 for comparison with the recorded checks. Set `TLA_BIN` if the CLI is outside PATH. The model runner rejects missing predicates, tool failures, vacuous state counts and disagreements between checkers. See [model scope](plans/verification.md).

## CI profiles

To isolate recovery after a production web export, run `node scripts/browser-replay.mjs dist .scratch/browser recovery`. Both widths exercise a delayed foreground refresh, a missing local day, a flat saved location and independent failures when reading the timer and preferences. The replay holds a response until a reminder has been saved, checks the interval and waits for the refreshed reading. The `all` profile includes these cases.

For a longer local retention check after exporting the web app, run `node scripts/browser-replay.mjs dist .scratch/retention retention`. It verifies 200 Settings and Home round trips at each width. Compare the JavaScript heap after forced collection, document nodes and event listeners at cycles 20 and 200. The harness rejects a tap that fails to reach its destination.

For each width, `navigationAttempts` counts local requests announced by Chrome after the initial page settled. `navigationRequests` counts requests actually received by the loopback server during the same interval. Both maps are cumulative. Compare the first trip, when the Settings code loads, with subsequent trips. The weather fixture is intercepted separately. Request-header estimates can include canceled requests.

The default [workflow](.github/workflows/verify.yml) checks the frozen npm install, strict types, Jest, the production web export and 17 Chrome visits. For a same-repository PR, add `[measure-web]` to the PR description before the next push for all exported paths, the product page, delayed responses, offline cases, language and unit changes and two 20-cycle memory runs. The synthetic browser report and screenshots expire after three days in Actions.

Run `node scripts/browser-replay.mjs dist .scratch/browser flows` for the interactions at both widths. The replay fails on a shift during load or a change to a reported rectangle after a press, even for events marked as recent input. It keeps the raw text events with unchanged rectangles in `report.json`. After Clear and Undo, `timerGeometry` records the visible title, Clear and Reapply on Home in both languages. Each English rectangle must match its Portuguese counterpart.

Add `[measure-native]` before a push to enable the native jobs. Android assembles an ARM64 release APK. The [iOS build](scripts/build-ios-simulator.sh) packages the unsigned Release simulator app as a tar file to preserve executable permissions. Two [acceptance jobs](scripts/ios-simulator-check.sh) verify the same artifact on separate runners. Each runs one Maestro flow on a fresh simulator. These jobs need no store credentials. Remove both markers after the measurement run.

Check both `ios-acceptance (reminder)` and `ios-acceptance (upgrade)`. Compare the downloaded digests with the uploaded artifact and inspect each final storage assertion. A failed job can reuse the one-day archive if the app is unchanged. If either job times out, check its last completed step before considering a retry.

## Device acceptance

1. Build and open a Release binary with clean app storage. Check first launch in light and dark mode, large text, reduced motion and denied location. Without live UV, Apply and Reapply must stay disabled. Restore, clear and undo a saved reminder offline.
2. Use a simulated location. Verify the correct local day and time, metric and imperial values, a single refresh and missing UV without a fabricated zero. Move to a second location while the first response is pending.
3. Enable reminders on the device. Apply, reapply, background and return, then clear. Inspect scheduled alerts and exercise an expired timer. Verify permission denial and unrelated notifications.
4. Turn off connectivity, restart, inspect the remaining time and reconnect. Check that language, readings and alert counts update without stale data replacing a newer request.
5. Compare App Store privacy declarations, policy and support links with the actual shipped service. Verify localized copy, screenshots, signing, the next build number and release notes. Check the final revision and independent review before merging, tagging or submitting.
6. Upgrade a device that already has a place and a running reminder. Deny access and check the saved-place label and **Open Settings**. Suspend for at least five minutes. Return with a slow connection and tap Apply before the forecast completes. Check that the previous timer and unrelated notifications remain intact. A valid zero enables Apply again.

The hosted [upgrade flow](.maestro/upgrade.yaml) exercises legacy storage on a disposable simulator. Its [runner](scripts/ios-simulator-check.sh) seeds a flat location and a one-hour timer before the first launch. It clears and undoes the saved timer, compares the stored record across launches and checks cold and warm links. See [iOS acceptance](docs/ios-release.md). A real update from the App Store also exercises signing, data migration on installation and background delivery on hardware.

For a GPS-only emulator, check the OS provider's last location before interpreting a failed forecast. The console can accept a synthetic fix that never reaches a provider. For screenshot automation, parse accessibility JSON before comparing text, including units containing a slash. Require the expected foreground app and heading.

## Release and recovery

The App Store record is [6753883444](https://apps.apple.com/br/app/weather-sunscreen/id6753883444). Verify the current storefront version, the latest uploaded build and App Store Connect readiness before choosing the next number. A simulator build or an uploaded build does not establish a live release. Verify the released version through the store. If a build has a regression, stop an available phased release and submit a corrected build with a higher number. Preserve stored preferences and timers.

The standalone marketing page is in [website-weather](website-weather/index.html). The app uses no repository-managed Cloudflare Worker or staging database. Do not operate unrelated cloud resources.
