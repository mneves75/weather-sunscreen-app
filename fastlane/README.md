# Store screenshots

The [Fastfile](Fastfile) defines screenshot lanes. It has no build, upload or release lane. See the [release checklist](../HOWTO.md).

- The iOS screenshot lane currently prints manual instructions. Success there does not produce screenshots. Use a Release simulator or device and verify the captured images in both supported languages.
- The Android lane uses Screengrab for `com.mneves.weather_sunscreen_app` and requires an instrumentation test APK. It can clear existing screenshots and app data. Use only a disposable test device and an empty output directory.
- The [Maestro flow](../.maestro/reminder.yaml) checks denied location and reminder restoration. It does not produce a localized store image set.

Ruby dependencies are tracked in the [Gemfile](../Gemfile) and its lockfile. Run `bundle check` before using the lanes. Never infer publication from a successful screenshot command.
