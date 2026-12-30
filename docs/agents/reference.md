# Agent Reference — Weather Sunscreen App

[Version 1.2.3 tracker behavior, iOS build and verification](../ios-release.md)

Comprehensive reference documentation, architecture tree, SDK 54 details, UI/UX patterns, pitfalls, and external links consolidated from `CLAUDE.md` and `AGENTS.md` (zero knowledge loss).

## Local & External Documentation Map

### Local `docs/REF_DOC/` (Primary Source — 1096+ Files)

Quick search commands:
```bash
grep -r "performance" docs/REF_DOC/docs_apple/liquid-glass.md
grep -r "context" docs/REF_DOC/docs_ai-sdk_dev/cookbook/guides/gpt-5.md
grep -r "runtimeVersion" docs/REF_DOC/docs_expo_dev/eas-update/
find docs/REF_DOC -name "*.md" -type f | wc -l
```

Workflow before coding:
1. Identify the stack surface (iOS 26 API, AI SDK, Expo module, React Native).
2. Search the matching `docs/REF_DOC/` subtree.
3. Verify current API availability and breaking changes for SDK 54 / iOS 26.
4. Implement following official patterns across both iOS and Android, checking Apple privacy manifests, entitlements, capabilities, and performance guides.

### External Documentation (Secondary Reference Only)

- **Expo SDK 54:** https://docs.expo.dev/versions/v54.0.0/
- **Expo Router v6:** https://docs.expo.dev/router/introduction/
- **Expo Router Native Tabs:** https://docs.expo.dev/router/advanced/native-tabs/
- **expo-glass-effect:** https://docs.expo.dev/versions/v54.0.0/sdk/glass-effect/
- **React Native New Architecture:** https://reactnative.dev/docs/the-new-architecture/landing-page
- **Performance Best Practices:** https://expo.dev/blog/best-practices-for-reducing-lag-in-expo-apps
- **Precompiled React Native:** https://expo.dev/blog/precompiled-react-native-for-ios
- **Material Design 3:** https://m3.material.io/
- **Vercel AI SDK:** https://sdk.vercel.ai/docs

## Full Project Structure

```
weather-sunscreen-app/
├── app/                      # Expo Router v6 routes (index.tsx = default, _layout.tsx = nested, (folder) = group)
│   ├── _layout.tsx           # Root layout (fonts, splash, theme provider)
│   ├── (tabs)/               # Main tabbed navigation
│   │   ├── _layout.tsx       # NativeTabs (iOS 26+) / legacy Tabs switch
│   │   ├── (home)/           # Dashboard, Weather, UV Index, Forecast
│   │   ├── (messages)/       # Placeholder for future messaging (scope TBD)
│   │   └── (styles)/         # Settings, personalization, Material 3 toggles
│   ├── (dev)/                # Development screens (glass-gallery.tsx)
│   ├── modal.tsx             # Modal route
│   └── +not-found.tsx        # 404 page
├── src/
│   ├── components/           # ui/, glass/, icons/
│   ├── context/              # WeatherContext.tsx, MessagesContext.tsx
│   ├── services/             # WeatherService.ts, MessageService.ts, AIService.ts, AlertRuleEngine.ts, LoggerService.ts, NotificationService.ts, TranslationService.ts, DiagnosticsSink.ts
│   ├── types/                # TypeScript definitions
│   ├── theme/                # theme.tsx, tokens.ts, AppProviders.tsx
│   ├── i18n/                 # Internationalization (i18next)
│   └── utils/                # Utility functions
├── assets/                   # Images, fonts, icons
├── docs/REF_DOC/             # docs_ai-sdk_dev, docs_apple, docs_expo_dev, docs_reactnative_getting-started
├── .cursor/rules/            # Cursor AI rules (20 total)
├── app.json                  # Expo configuration
├── package.json              # Dependencies and scripts
└── tsconfig.json             # TypeScript config with strict mode
```

## Architecture & Code Patterns

### Service & Context Patterns
- **Services:** Direct ES module singleton exports for `WeatherService` and `LoggerService` (`export const weatherService = new WeatherService()` with private constructor); legacy `getInstance()` still used by `AIService`, `AlertRuleEngine`, `MessageService`, `NotificationService`, `TranslationService`, and `DiagnosticsSink`.
- **Context:** Global state consumed via `useWeather()`, `useMessages()`, and `useTheme()` (`{ themeMode, toggleTheme, colors, highContrast, ... }`, supporting light/dark/high-contrast modes and `DynamicColorIOS` on iOS 26+).
- **TypeScript:** Strict mode (`"strict": true`), prefer type inference with explicit types on public APIs.

### Component Style Pattern
Always use `StyleSheet.create` with theme integration rather than inline style objects in render:
```typescript
export function Card({ children, style }: CardProps) {
  const { colors } = useColors();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface }, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: 20, marginVertical: 8 },
});
```

### AI Integration (Vercel AI SDK)
- Powers AI sunscreen recommendations, smart notification content, weather insights chatbot, and condition-based activity suggestions (`npx expo install ai @ai-sdk/anthropic`).
- GPT-5 and Gemini differ in context windows, pricing, and streaming/tool-calling behaviors — verify against `docs/REF_DOC/docs_ai-sdk_dev/`.

## Platform, SDK 54 & UI Modernization Details

### Apple UI & Liquid Glass Notes
- **SwiftUI / AppKit:** Use `.glassEffect()` and `GlassEffectContainer` in Swift extensions/widgets/tooling (`docs/REF_DOC/docs_apple/liquid-glass.md`); use `NSGlassEffectView` for macOS-specific UI. Toolkit cards, badges, and hover effects use state-driven tint updates.
- **Toolbars:** `.toolbar(id:)` for customizable groups, `ToolbarSpacer(.flexible)`, `.searchToolbarBehavior(.minimize)`, `DefaultToolbarItem(kind: .search, placement: .bottomBar)`.
- **Native Tabs search & scroll:** Separate search tab (`role="search"`), tab bar search input (`headerSearchBarOptions`), `minimizeBehavior="onScrollDown"`, `disableTransparentOnScrollEdge` when `FlatList` edge detection causes unwanted transparency.
- **Liquid Glass performance:** Subtle `tintColor` only, merge related surfaces via `GlassContainer` `spacing`, limit 5–10 glass effects on static screens, disable during heavy animations/scrolling.

### Material Design 3 (Android Parity) & Accessibility
- Theme-based Material You colors, elevated cards, filled buttons, outlined text fields, container transforms, and shared element transitions. Toggle Material 3 experiments in Settings (dev builds only).
- **Android SDK 54 updates:** Target API 36 (Android 16), edge-to-edge always enabled (use `react-native-safe-area-context`), `android.predictiveBackGestureEnabled` (disabled here), `androidNavigationBar.enforceContrast`. Custom Java implementation supports Android API 29+.
- **Accessibility:** `accessibilityLabel` on all interactive elements, `accessibilityRole` (`button`, `link`, `header`, etc.), `accessibilityState` (`disabled`, `selected`, `checked`), ≥48dp touch targets, ≥4.5:1 text contrast (≥3:1 large text/UI), test with VoiceOver (iOS) and TalkBack (Android).

### SDK 54, Performance & Deprecations
- **Precompiled React Native (iOS):** 120s → 10s core build speed via XCFrameworks (incompatible with `use_frameworks!`). Capture before/after build timings when toggling precompiled RN.
- **React Native 0.81 & React 19.1:** `use` hook, enhanced refs, owner stacks, unhandled promise rejections logged as errors, first-party JSC removed (community JSC if needed).
- **Expo updates & DX:** `setUpdateRequestHeadersOverride()`, `downloadProgress` in `useUpdates()`, `reloadScreenOptions`; `expo/blob` (beta); `"buildCacheProvider": "eas"`; transitive autolinking; import stack traces; `experimentalImportSupport` on by default; `lightningcss` autoprefixing; TypeScript 5.9.2 recommended.
- **Performance:** `@shopify/flash-list` in Home/Forecast (10+ items), `React.memo` on forecast line items, shared mock data modules to minimize re-renders, test perf with `npx expo start --no-dev --minify` or Release builds.
- **Deprecations & breaking changes (SDK 54 → 55):** `expo-av` removed in SDK 55 (use `expo-audio`/`expo-video`); `SafeAreaView` deprecated (`react-native-safe-area-context`); `notification` config deprecated (`expo-notifications` plugin); `expo-file-system/legacy` removed in SDK 55; Reanimated v4 requires New Architecture + `react-native-worklets`; Metro internals `metro/src/..` → `metro/private/..`; `locales` config supports iOS + Android.

## Common Pitfalls & Quality Bar

1. **Expo Updates dependency cycle** (`EASClient` / `WeatherSunscreen`): run `bun install && cd ios && pod install` to apply the automated patch.
2. **WeatherKit capability:** must be enabled on Apple Developer portal for bundle ID; fallback handles absence gracefully without native features.
3. **Custom native modules:** require Development/Production builds (`bun run ios/android`), never Expo Go.
4. **Java 17:** required for Android builds; scripts auto-configure `JAVA_HOME` where scripted, or export `/opt/homebrew/opt/openjdk@17` manually.
5. **Simulator auto-select:** `scripts/ensure-simulator.js` auto-boots a valid simulator; override with `--simulator` or `--device`.
6. **Quality & changelog:** follow [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/), update `CHANGELOG.md` before committing significant changes, and maintain John Carmack-grade rigor and attention to detail.
