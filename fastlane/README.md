# Store automation

The [Fastfile](Fastfile) defines screenshot lanes. Follow [the capture guide](../HOWTO_SCREENSHOTS.md) and run `bundle check` with the frozen [Gemfile](../Gemfile) before using them.

- The iOS lane checks the expected title on the selected simulator and saves one original PNG. Provide a screen name, the simulator UDID and the language of the current app.
- The Android lane requires a separate test APK with screenshot instrumentation for `com.mneves.weather_sunscreen_app`. It has no instruction to clear package data or previous screenshots.
- The combined lane requires both setups. The Maestro flows cover [missing readings](../.maestro/reminder.yaml) and [restoration, Undo and deep links](../.maestro/upgrade.yaml).

These lanes have no upload or store submission step. Use the [release checklist](../HOWTO.md).
