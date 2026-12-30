# Make clean installs and regression checks trustworthy

Planned at `896b3c8` on 29 December 2026. Start after approval. Keep the application behavior stable through this step. Scope includes `package.json`, `package-lock.json`, Expo configuration, type errors in [tests.json](../tests.json), and CI. The repository has no tracked CI workflow or lint command. The remote hardening branch diverges at `68c8069` and contains four commits. Inspect its diffs as prior work, including settings persistence and dates. Port only verified changes. Its settings closure can still lose two edits made before a render.

In `package.json:74–82`, `"@types/jest": "^30.0.0"` sits alongside `"jest": "~29.7.0"` and `"jest-expo": "^54.0.12"`. Preserve the current preset constraint while fixing the lock. Keep service changes and release versioning out of this step. If an SDK migration changes the native contract, isolate it for a new native build before proceeding.

Start with the [local Expo upgrade guide](../docs/REF_DOC/docs_expo_dev/workflow/upgrading-expo-sdk-walkthrough.md). Reconcile SDK-specific instructions against the current release notes before each major change.

## Reproduction and checks

1. First reproduce the lock failure on a clean checkout with `npm ci --ignore-scripts --no-audit --no-fund`. npm 11.21.3 reported missing webpack peers and a browserslist mismatch. For baseline measurement only, the addition of `--legacy-peer-deps` installed 1,249 packages in 11.31 s. Resolve the graph before adopting CI. Regenerate a reviewed lock from intentional dependency choices, then require ordinary `npm ci` to succeed.
2. Compare `npm outdated --json` with `npx expo install --check`. The first reported 54 outdated direct packages out of 57. The second reported 28 SDK compatibility mismatches. Bring Expo 54 into alignment before moving through supported SDK majors individually, applying [Expo's migration sequence](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/) and checking native changes at each step. The registry and documentation differed on the latest major during this run. Verify the published supported set on the date of installation. Keep Jest 29.7 on the current Jest Expo preset. Match its type definitions. Re-check the preset before a Jest major change.
3. Run `agent-test-lock --lane typecheck -- npx tsc --noEmit`. Baseline exit 2 names 27 diagnostics in 14 files, including nullable gradients, view and touch props, FlashList options, animation settings, theme tokens, a timer, AI SDK call settings and test fixtures. Require zero without widening types or suppressing checks.
4. Run `agent-test-lock --lane jest -- npm test -- --ci --maxWorkers=2`. Require positive discovery, no new failures or skips and coverage of every retained behavior. The six suites currently discover 59 tests. `components/__tests__/StyledText-test.js` is outside the discovery pattern. It does not count as passed. Check that a known failed assertion turns CI red.
5. Compare cold and warm installs, TypeScript and Jest on the same runner. Cache package downloads keyed by lock and environment. The warm trial ran serial, two workers, two workers, serial, serial, two workers. Medians were 1,219 ms and 1,099 ms. The first cold npm invocation took 5.14 s wall time. Mixing those denominators would misstate the change. No remote CI time was available.

## Historical regression map

The reachable history contains 119 commits including 22 non-merge subjects starting with `fix`. Release notes also contain fixes. This is an inventory of regression targets, not a claim of exhaustive property coverage. Some rows describe obsolete tooling or documentation.

| Evidence | Behavior to preserve or verify | Verification boundary and cccc cognitive score |
| --- | --- | --- |
| `b242602`, `c918c91`, changelog 3.0.2 | Cache location enrichment leaves earlier results untouched. Expired data cannot cross coordinates. Clearing a cache covers all three products. | `WeatherService.getWeatherData` 12, `getForecast` 11, `getUVIndex` 6 |
| `5544731`, `4904d94`, `87a6190`, `dbc4a9a` | Condition identifiers translate in both languages, long strings remain visible, missing fields stay distinct from zero. | `HomeScreen` 31, `transformCurrentWeather` 13 |
| `d9e0d34`, `238e07c`, `dbc4a9a` | Restoring location and revisiting UV eventually show the newest forecast without duplicate refreshes. | `UVIndexScreen` 31, GPS acquisition 52 |
| `58974ab`, `0ba7ab6`, `d843831` | Reapply and clear keep the stored deadline, language, contrast and pending reminder consistent. | `SunscreenTracker` 25, scheduling flow 6, calculation 10 |
| `f310a57`, `7f3f76f`, `b8f18f4` | Startup with optional native modules absent remains navigable with accessible fallback controls. | Device flow through Home and Settings, plus `GlassView` 10 |
| `f40b35e`, `41fe165`, `908f935` | No initialization deadlock. Failed core startup is distinguishable. Counts agree after mutations. | Message list workflow 17, `getStats` 7, `markAllAsRead` 8 |
| `29f9282`, `eaa3757`, changelog 3.0.2 | Invalid weather input and disabled diagnostics cannot corrupt output. | `getWeatherAdvisory` 6, `getWindDescription` 6, production export and runtime checks |
| `ffc184d`, `b3f9937`, `d3dfcef`, `b78653d`, `f5c32f8`, `153fe03`, `a230fa7` | Builds, dependencies, assets and screenshot dimensions require executable checks on the relevant toolchain. | Build and artifact verification. Avoid reintroducing tests for deleted native services. |
| `040492e`, `60eec21` | Funding and documentation links are repository metadata. | Link and asset checks only |

Run `cccc --no-cache --min 0 --exclude '**/__tests__/**' app src components` again before writing any property. Version 1.8.0 analyzed 134 of 134 expected files, with 862 functions, zero parse errors and 79 scores over five. The TypeScript syntax tree also identified six functions at or below five with regex literals. See `checks.complexity.regexExceptions` in [tests.json](../tests.json) for all six. Re-evaluate after each refactor. Skip functions at or below five unless they contain regular expressions. Use fixed seeds and record the failing shrunk input. Retain a deterministic regression case if the generated property might miss it.

In `src/services/__tests__/WeatherService.test.ts:26–71`, follow the existing cache check `expect(firstResult.location).toEqual(firstLocation)`. The service daylight test only checks that fields exist. The hourly UV test only requires a nonempty array and positive time. Mock fallback can satisfy both. Replace those checks with discriminating fixture values and a failing provider control. Restore time spies after each case. Apply the pruning skill after implementation, retaining a before/after list and proof that the surviving test still fails on the original defect.
