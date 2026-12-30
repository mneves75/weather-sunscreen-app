# Weather Sunscreen

Check the weather and UV index, compare the next ten days and set a sunscreen reminder. The app runs on iOS, Android and the web. It supports English and Brazilian Portuguese, light and dark themes, larger text, high contrast, local alerts and selectable units.

[App Store](https://apps.apple.com/br/app/weather-sunscreen/id6753883444) · [Privacy](assets/app_store/common/privacy-policy.md) · [Support](SUPPORT.md) · [Private reports](SECURITY.md) · [Release history](CHANGELOG.md) · [Measurements](progress.md)

This branch contains the 1.4.0 candidate for iOS 16.4 or later. The [release criteria and device evidence](plans/acceptance.md) distinguish the [iOS simulator checks](docs/ios-release.md) from verification of a signed upgrade on a physical phone.

## Run locally

Use Node 26 with npm. The lockfile pins Expo SDK 58, React Native 0.88.2, React 19.3 and Jest 30. Run commands at the repository root.

```sh
./init.sh install
./init.sh check
./init.sh web
```

The browser asks for location when you select the location action. A saved timer keeps running without a connection. You need a current UV reading to start or replace it. For native development, use Xcode and CocoaPods on macOS or the Android SDK with a supported JDK. Generate native projects with `npx expo prebuild --no-install`. Run `npm run ios` or `npm run android`. Native project files are generated. Change identifiers, entitlements and plugins in [app.json](app.json).

## What the numbers mean

- The [Open-Meteo forecast](https://open-meteo.com/en/docs) supplies a modelled UV value for the location's current hour. A blank value means unavailable. Zero is a valid reading. The daily maximum is a separate forecast.
- The app shares one forecast request across screens. UV guidance stops five minutes after the last successful response, including while the next request is pending. Other conditions can remain visible for up to an hour. The cache stays in memory. The local date at the forecast location determines which day counts as today.
- After a successful application, reapplication or clear, **Undo** restores the previous deadline and swimming mode. It lasts until the next tracker change or restart. Failed writes leave the saved state and Undo intact.
- After an update, check **Settings → Reapplication reminders** and allow iOS notifications. When the switch is off, the timer stays visible and pending reapplication alerts are cancelled. Existing intervals are capped at 120 minutes after application or 40 minutes in swimming mode.
- If a timer or preference read fails, tap **Retry**. The app leaves existing reminders alone until both reads succeed. Retry can recover a temporary error but cannot repair damaged JSON. While settings are unavailable, the app pauses personalized SPF recommendations.
- A reminder is a prompt. It cannot determine safe exposure. Follow your product label and [sun protection guidance](https://www.aad.org/public/everyday-care/sun-protection/shade-clothing-sunscreen/how-to-select-sunscreen). Reapply after swimming, sweating or towel drying. Native notifications require opt-in and device permission. Web reminders stay in the open page.
- The app stores preferences, the last location, alerts and the timer locally. It sends approximate coordinates to Open-Meteo. See the [privacy notice](assets/app_store/common/privacy-policy.md) and [provider terms](https://open-meteo.com/en/terms).

## Verify a change

| Goal | Command |
| --- | --- |
| Restore and validate SDK versions | `./init.sh install` then `npx expo install --check` |
| Strict types and tests | `./init.sh check` |
| Production web build and cold replay in local Chrome | `./init.sh browser` |
| Compare HTTP traffic on fixed public city coordinates | `npm run measure:wire` |
| Compare ten-day processing with the baseline in a full Git checkout | `node scripts/measure-forecast.mjs` |
| Verify the bounded state models | `npm run check:models` with `everystate` and `tla` available |
| Inspect release requirements | [Operator guide](HOWTO.md) |

The browser replay serves a static export on loopback, intercepts forecast calls with fixed fixtures and reports bytes, timing, memory, layout shifts and interaction failures. The wire comparison uses live public responses. Changes between live calls cause a failed equality check. Both experiments have narrower scopes than a deployed device session.

For CI replay profiles and the iOS 16.4 deployment target, see the [operator guide](HOWTO.md). The app's bundle identifier matches the live App Store entry. There is no verified Play listing in this repository.

See [architecture and invariants](docs/agents/reference.md), [baseline and counterexamples](plans/README.md) and [machine-readable results](tests.json).
