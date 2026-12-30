# Store screenshots

## Apple devices

Use a dedicated simulator, a Release build and a synthetic location. Keep personal data out of screenshots. The commands below stay local. They neither upload binaries nor submit an app for review.

1. Use Xcode to create an appropriate simulator or run `xcrun simctl list devices available` to select one. Set `SIMULATOR_ID` to its UDID. For a custom simulator set, point `AXE_DEVICE_SET_PATH` at that set and install the Release app there before capture.
2. For the default device set run `scripts/take-screenshots.sh` after [installing the app dependencies](HOWTO.md). It uses the configured Expo scheme and the selected simulator. For an already running Release build skip this step.
3. Open the desired screen, return to the top and dismiss any dialog. Use AXe with `describe-ui` and custom device set support. The capture check was exercised with AXe 2.4.1.
4. Run `npm run screenshots -- home` on an iPhone or `npm run screenshots:ipad -- home` on an iPad. Omit the screen for an interactive list. For Portuguese, select Português in the app and prefix the command with `STORE_LOCALE=pt-BR`.
5. Inspect each original PNG in the new time-stamped folder under `.scratch/store`. Check heading, units, imagery, consent state and cropping. Compare the rendered images with [Apple's current specification](https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications/) before retaining approved copies.

| Argument | Expected content |
| --- | --- |
| `home` | Today with an identified place and observation |
| `uv` | UV Index and sunscreen guidance |
| `forecast` | Ten-day forecast |
| `settings` | Appearance, language and units |
| `messages` | Messages with synthetic alerts |
| `details` | Current weather details |

[The capture command](scripts/capture-store.mjs) verifies device family, foreground app and a visible localized heading. Choosing Settings while viewing UV must fail. The system can still overlay a notification between validation and capture, so visually inspect every retained file. Keep the original proportions. Old examples in the repository predate the current UI.

With the [locked Ruby dependencies](Gemfile.lock), `bundle exec fastlane ios screenshots screen:uv` runs the same capture. Add `ipad:true` for an iPad. For a reproducible reminder walkthrough see the [acceptance evidence](plans/acceptance.md).

## Android

Use the Release APK and a dedicated emulator with a synthetic location. Exercise denied location and offline states as well as ordinary use. Follow [the Android listing guide](assets/app_store/android/google-play-metadata.md). The Screengrab lane requires separate screenshot instrumentation. An assembled APK and a successful iOS capture cannot establish that the Android store set is ready.
