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

## Device acceptance

1. Build and open a Release binary with clean app storage. Check first launch in light and dark mode, large text, reduced motion and denied location. The user must still be able to start, restore and clear a reminder.
2. Use a simulated location. Verify the correct local day and time, metric and imperial values, a single refresh and missing UV without a fabricated zero. Move to a second location while the first response is pending.
3. Enable reminders on the device. Apply, reapply, background and return, then clear. Inspect scheduled alerts and exercise an expired timer. Verify permission denial and unrelated notifications.
4. Turn off connectivity, restart, inspect the remaining time and reconnect. Check that language, readings and alert counts update without stale data replacing a newer request.
5. Compare App Store privacy declarations, policy and support links with the actual shipped service. Verify localized copy, screenshots, signing, the next build number and release notes. Check the final revision and independent review before merging, tagging or submitting.

## Release and recovery

The App Store record is [6753883444](https://apps.apple.com/br/app/weather-sunscreen/id6753883444). Verify the current storefront version, the latest uploaded build and App Store Connect readiness before choosing the next number. A simulator build or an uploaded build does not establish a live release. Verify the released version through the store. If a build has a regression, stop an available phased release and submit a corrected build with a higher number. Preserve stored preferences and timers.

The standalone marketing page is in [website-weather](website-weather/index.html). The app uses no repository-managed Cloudflare Worker or staging database. Do not operate unrelated cloud resources.
