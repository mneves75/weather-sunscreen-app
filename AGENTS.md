# AGENTS.md

Weather Sunscreen 1.4.0. `CLAUDE.md` imports this project contract. Read [the architecture reference](docs/agents/reference.md) and [operator guide](HOWTO.md) for state ownership, checks and release details.

## Overview and stack

Expo SDK 58, React Native 0.88.2, React 19.3, Expo Router 58 and strict TypeScript. Home, Messages and Settings use iOS 26+ native tabs and standard tabs elsewhere. Route groups live under `app/`. Providers own settings, location, weather, messages and timers. Theme tokens live in `src/theme`. The app uses Open-Meteo and local translations without a runtime LLM or WeatherKit dependency.

## Mandatory Reference Docs (`docs/REF_DOC/`)

**ALWAYS consult `docs/REF_DOC/` (1096+ local markdown files) before implementing features or answering questions** on these technologies; prioritize local docs over external links:

- `docs/REF_DOC/docs_apple/` — iOS 26 / iPadOS 26 / macOS 26 (`liquid-glass.md`, `adopting-liquid-glass.md`, `apple_documentation_swiftui/`, `apple_design_human-interface-guidelines/`, `swift-concurrency.md`, `modern-swift.md`, `SWIFT-IOS-ADDITIONAL-DOCS.md`, `swift-testing-playbook.md`).
- `docs/REF_DOC/docs_ai-sdk_dev/` — Vercel AI SDK (`docs/ai-sdk-core/`, `docs/ai-sdk-ui/`, `cookbook/guides/gpt-5.md`, `gemini-2-5.md`, `multi-modal-chatbot.md`).
- `docs/REF_DOC/docs_expo_dev/` — Expo SDK 54 (`core-concepts.md`, `build/`, `eas/`, `develop/`, `eas-update/`, `eas-insights/`, `deploy/`, `distribution/`).
- `docs/REF_DOC/docs_reactnative_getting-started/` — React Native (`docs/`: Fabric, TurboModules, JSI, Metro, native bridging, performance).

The Expo reference predates SDK 58. Check installed typings and [current Expo docs](https://docs.expo.dev/) for changed APIs.

## Commands and testing

```sh
./init.sh install
npm start
npm run ios
npm run android
npm run web
./init.sh check
npm test -- WeatherService
npm run test:coverage
./init.sh browser
npm run measure:wire
npm run check:models
node scripts/browser-replay.mjs dist .scratch/browser recovery
```

Use npm, Node 26 in CI, Jest 30.5.2 with jest-expo 58, and a supported JDK. Use `npx expo install --check` before changing native dependencies. Generated Xcode and Gradle projects stay ignored. Change identifiers, usage descriptions and entitlements in `app.json` or config plugins. Avoid `use_frameworks!` and prefer prebuilt React Native frameworks.

- **Correctness.** Keep strict TypeScript, the `@/*` project alias and typed routes. Exercise location granted, undetermined, denied, late and unavailable. Check cache immutability, network failure, partial payloads, storage recovery, notification reconciliation and stale responses. Never turn mock or stale UV data into live advice. Include device acceptance with Maestro where available.
- **Time and restoration.** A new application requires a live UV reading, including a real zero. Recheck freshness at the tap. Match daily rows against the observation's local date. Keep existing deadlines accessible offline. Reconcile reminders only after both reads succeed. Failed writes must leave Undo available. See [iOS acceptance](docs/ios-release.md).
- **Hosted iOS checks.** Keep the Release build and simulator acceptance separate. Verify the same workflow's archived app, both Maestro flows and the saved timer comparison before reporting a pass. Keep simulator fixtures off physical devices.
- **Performance.** Keep memoization on expensive lists and stable callback references. Check compiler settings before removing memoization. Inspect production bundles for unused module families. Keep the document assets in `app/+html.tsx` and check the actual page after every SDK change.
- **Liquid Glass (`expo-glass-effect`):** Available only on iOS 26+; always gate on `isLiquidGlassAvailable()` and `AccessibilityInfo.isReduceTransparencyEnabled()` with `BlurView`/solid + Material Design 3 fallbacks on iOS < 26, Android, and Web. `isInteractive` is set-once (remount with `key` to toggle). Limit static screens to 5–10 glass effects, wrap related surfaces in `GlassContainer`, and disable glass during heavy scrolling/animations. `.icon` bundles go in `app.json > ios.icon`.
- **Native Tabs (`expo-router/native-tabs`):** Explicitly declare each `NativeTabs.Trigger` (`Label`, `Icon`, `Badge`) in `app/(tabs)/_layout.tsx`; use `DynamicColorIOS`, `minimizeBehavior="onScrollDown"`, and `disableTransparentOnScrollEdge` as needed. Use nested Stacks in each tab and SF Symbols for native iOS tabs. Import Lucide icons by public subpath to keep the full catalog out of application bundles.
- **Swift 6 & Apple UI:** Enable `-strict-concurrency=complete` / `.enableUpcomingFeature("StrictConcurrency")`, isolate UI with `@MainActor`, verify `Sendable`, document any `@preconcurrency` escapes. Prefer SwiftUI (`NSGlassEffectView` for macOS-only), guarding cross-platform SwiftUI with availability checks.
- **UI, Performance & Accessibility:** Always use `StyleSheet.create` (no inline style objects), `@shopify/flash-list` for lists with 10+ items, strip `console.log` in production builds, validate perf with `--no-dev --minify` or Release builds. Set `accessibilityLabel`, `accessibilityRole`, `accessibilityState`, ≥48dp touch targets, and 4.5:1 / 3:1 contrast.
- **Versioning & Diagnostics:** No version-sync script exists — manually bump `version` in `package.json` and `app.json` to match `CHANGELOG.md` ([Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/)). Production diagnostics buffer warn/error logs only when `global.__PROD_DIAGNOSTICS__ = true` (no env var read).
