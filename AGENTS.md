# AGENTS.md

[Version 1.2.3 tracker behavior, iOS build and verification](docs/ios-release.md)

Single source of truth for agents working in **Weather Sunscreen App** (v1.2.3). `CLAUDE.md` imports this file (`@AGENTS.md`). Detailed SDK 54 feature breakdowns, full directory tree, code patterns, UI/UX guidelines, common pitfalls, and external links live in [`docs/agents/reference.md`](docs/agents/reference.md).

## Overview & Stack

React Native mobile app built with **Expo SDK 54**, **React Native 0.81.4** (New Architecture / Fabric enabled, `"newArchEnabled": true`), **React 19.1.0**, and **Expo Router v6** (`experiments.typedRoutes: true`) for weather, UV index monitoring, and personalized sunscreen recommendations across iOS 26+, Android API 36, and Web.

- **Navigation (`app/`):** Root `_layout.tsx`, `(tabs)/_layout.tsx` (`NativeTabs` on iOS 26+ / legacy `Tabs`), tabs `(home)/`, `(messages)/` (placeholder, scope TBD), `(styles)/` (settings/personalization/Material 3), `(dev)/glass-gallery.tsx`, `modal.tsx`, `+not-found.tsx`.
- **Source (`src/`):** `components/` (`ui/`, `glass/`, `icons/`), `context/` (`WeatherContext`, `MessagesContext`), `services/`, `types/`, `theme/` (`src/theme/theme.tsx` single source of truth via `useTheme()`, persisted to `@WeatherSunscreen:themeMode`, tokens in `src/theme/tokens.ts`), `i18n/`, `utils/`.
- **Singletons:** `WeatherService` and `LoggerService` are direct exports; `AIService`, `AlertRuleEngine`, `MessageService`, `NotificationService`, `TranslationService`, and `DiagnosticsSink` still use `getInstance()`.

## Mandatory Reference Docs (`docs/REF_DOC/`)

**ALWAYS consult `docs/REF_DOC/` (1096+ local markdown files) before implementing features or answering questions** on these technologies; prioritize local docs over external links:

- `docs/REF_DOC/docs_apple/` — iOS 26 / iPadOS 26 / macOS 26 (`liquid-glass.md`, `adopting-liquid-glass.md`, `apple_documentation_swiftui/`, `apple_design_human-interface-guidelines/`, `swift-concurrency.md`, `modern-swift.md`, `SWIFT-IOS-ADDITIONAL-DOCS.md`, `swift-testing-playbook.md`).
- `docs/REF_DOC/docs_ai-sdk_dev/` — Vercel AI SDK (`docs/ai-sdk-core/`, `docs/ai-sdk-ui/`, `cookbook/guides/gpt-5.md`, `gemini-2-5.md`, `multi-modal-chatbot.md`).
- `docs/REF_DOC/docs_expo_dev/` — Expo SDK 54 (`core-concepts.md`, `build/`, `eas/`, `develop/`, `eas-update/`, `eas-insights/`, `deploy/`, `distribution/`).
- `docs/REF_DOC/docs_reactnative_getting-started/` — React Native (`docs/`: Fabric, TurboModules, JSI, Metro, native bridging, performance).

## Commands & Testing

```bash
# Development (Expo Go lacks custom native modules — use Dev Builds for WeatherKit & Liquid Glass)
bun start                     # or npm start
bun run ios                   # iOS dev build (auto-selects simulator; --simulator "iPhone 16" / --device "iPhone de Marcus")
bun run android               # Android dev build (requires Java 17)
bun run web                   # Web dev server

# Build & Release
bun run ios:release           # Local iOS release build (Xcode 16+, iOS 26 sim)
npx eas build --platform ios --profile development
npx eas build --platform android --profile production

# Checks & Tests
npx tsc --noEmit
npm test                      # or bun test (Jest ~29.7.0 + RNTL)
npm test -- --watch           # Watch mode
npm test -- --coverage        # Coverage report
npm test -- LiquidGlassWrapper
npm test -- WeatherService
```

- Use Maestro for device E2E flows. Service tests must cover cache immutability, API fallback, and error handling; add tests for new storage paths if adopting `expo-sqlite` `localStorage`.
- Mocks live in Jest setup for `AsyncStorage`, `expo-router`, `expo-location`, and `expo-secure-store`.

## Critical Rules & Baselines

- **Tooling pins:** Node `20.19.4+`, Xcode `16.1+` (`26` recommended for iOS 26), Java `17` (`JAVA_HOME`, e.g. `/opt/homebrew/opt/openjdk@17` — no repo script sets it automatically for raw builds), Gradle `8.10.2`. **Pin Jest to `~29.7.0`** (not `^30.x`) for `jest-expo@54.0.12`.
- **CNG & native builds:** `ios/` and `android/` are generated and gitignored — keep build settings (`bundleIdentifier`, entitlements, deployment targets) in `app.json` or config plugins. Take advantage of precompiled React Native XCFrameworks on iOS and avoid `use_frameworks!` in Podfile. On EASClient/WeatherSunscreen pod dependency cycles, run `bun install && cd ios && pod install`.
- **React Compiler & memoization:** React Compiler is **not enabled** (`app.json` sets no `experiments.reactCompiler`). Keep existing `useMemo` / `useCallback` and `React.memo` on list items until it is enabled.
- **TypeScript & paths:** Strict mode (`"strict": true`); use `@/*` alias to project root (`tsconfig.json`) and Expo Router typed routes.
- **Expo SDK 54 APIs:** Use the default `expo-file-system` (`File`, `Directory`; `/legacy` is deprecated and removed in SDK 55). `expo-sqlite` provides a `localStorage` shim + `loadExtensionAsync|Sync` + bundled `sqlite-vec`. Use `expo-app-integrity` for DeviceCheck/App Attest/Play Integrity. Consider `experiments.autolinkingModuleResolution` in `app.json`.
- **WeatherKit & Location:** iOS 16+ WeatherKit requires Apple Developer portal capability; missing capability must fall back cleanly to service-based weather and safe mock data with zero user-facing errors. Test location granted, denied, and offline across iOS (`Info.plist`), Android (`AndroidManifest.xml`), and Web geolocation.
- **Liquid Glass (`expo-glass-effect`):** Available only on iOS 26+; always gate on `isLiquidGlassAvailable()` and `AccessibilityInfo.isReduceTransparencyEnabled()` with `BlurView`/solid + Material Design 3 fallbacks on iOS < 26, Android, and Web. `isInteractive` is set-once (remount with `key` to toggle). Limit static screens to 5–10 glass effects, wrap related surfaces in `GlassContainer`, and disable glass during heavy scrolling/animations. `.icon` bundles go in `app.json > ios.icon`.
- **Native Tabs (`expo-router/unstable-native-tabs`):** Explicitly declare each `NativeTabs.Trigger` (`Label`, `Icon`, `Badge`) in `app/(tabs)/_layout.tsx`; use `DynamicColorIOS`, `minimizeBehavior="onScrollDown"`, and `disableTransparentOnScrollEdge` as needed. Android supports max 5 tabs, drawable-only icons (`VectorIcon` + `@expo/vector-icons`), and no nested native tabs (use nested `Stack` inside each tab); use SF Symbols on iOS.
- **Swift 6 & Apple UI:** Enable `-strict-concurrency=complete` / `.enableUpcomingFeature("StrictConcurrency")`, isolate UI with `@MainActor`, verify `Sendable`, document any `@preconcurrency` escapes. Prefer SwiftUI (`NSGlassEffectView` for macOS-only), guarding cross-platform SwiftUI with availability checks.
- **UI, Performance & Accessibility:** Always use `StyleSheet.create` (no inline style objects), `@shopify/flash-list` for lists with 10+ items, strip `console.log` in production builds, validate perf with `--no-dev --minify` or Release builds. Set `accessibilityLabel`, `accessibilityRole`, `accessibilityState`, ≥48dp touch targets, and 4.5:1 / 3:1 contrast.
- **Versioning & Diagnostics:** No version-sync script exists — manually bump `version` in `package.json` and `app.json` to match `CHANGELOG.md` ([Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/)). Production diagnostics buffer warn/error logs only when `global.__PROD_DIAGNOSTICS__ = true` (no env var read).
