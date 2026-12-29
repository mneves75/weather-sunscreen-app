# Weather Sunscreen performance work

## 1.4.0 candidate · 29 December 2026

Marcus approved implementation after reviewing the traces. Production depends on verification. The earlier measurements below remain the control. The most recent app source is `ae8908a`. [PR 4](https://github.com/mneves75/weather-sunscreen-app/pull/4) remains a draft.

### Final local measurements

| Measure | Control | Candidate | Limits |
| --- | ---: | ---: | --- |
| Received on 60 matched cold routes and widths | 104,462,694 B | 26,541,152 B | 74.59% less. Including estimated request headers gives 74.31%. The weather fixture and a separate live probe have different scopes |
| Mobile Home largest contentful paint | 7,136 ms | 2,668 ms | One observation each with cache off, 150 ms latency and 200,000 bytes/s down. Old cards could still be invisible |
| Cold shifts in 68 standard visits | 78 | 0 | Zero across all 77 candidate visits. The standard sets changed four aliases per width |
| Browser heap after collection at 20 mobile round trips | 18,846,512 B | 11,299,688 B | 40.04% less. Desktop decreased 40.13%. Native memory has no paired baseline |
| Automated tab click through two frames, median | 51 ms | 65 ms | Slower at both widths. Includes locating and dispatching the click. Starting at pointerdown, the candidate median was 32 ms and p95 was 33 ms |
| Ten-day mapping, median of five 100-call batches | 1,665 µs | 35 µs | 47.56× on a single UTC input with equal shared outputs. No network or UI |
| Warm Jest wall time, up to two workers | 1,099 ms | 556 ms | Three-run medians. An earlier 62-case series measured 2,183 ms. Shared machine load and test coverage changed |
| Production JS and TS in app directories | 23,952 lines | 7,204 lines | 69.92% fewer. Excludes tests, docs and generated files. No repository-wide halving claim |

[Chrome results for every visit and action](plans/candidate-browser.json) include the two shift entries after switching to Portuguese, one per width. Each affected text rectangle was unchanged to the recorded precision. The smallest measured target dimension was 48 px. The run reached all destinations with zero rejected checks. The [acceptance record](plans/acceptance.md) explains each fix and how to falsify it.

In a longer replay, 800 tab changes reached the expected destinations. From round trip 20 to 200, the mobile heap after collection grew from 11.29 to 12.49 MB and the desktop heap grew from 11.26 to 12.78 MB. Snapshots showed the largest positive self-size change in Chrome's code category, about 1.1 MB per width. History length, node count and event listener count stayed at 3, 514 and 289 from sample five onward. These observations cannot establish leak freedom.

The [independent server count](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52631201833/job/162869742580) on `fe01c78` resolved a disagreement in the warm replay. Chrome announced 40 favicon requests per width over 20 Settings and Home round trips. None reached the server. Two Settings scripts arrived on the first trip. No more scripts were requested and the intercepted forecast count stayed at one. Received bytes were unchanged from trip one through trip 20. Header estimates based on announced requests overstate warm traffic here.

The iOS and Android production Hermes exports decreased from 6,968,633 to 3,372,045 bytes and 6,967,180 to 3,476,434 bytes respectively. These are bytecode sizes. Neither is the installed application size. The Release simulator and ARM64 APK builds passed. The production minimum for iOS is 16.4. No physical-device peak memory comparison was available.

### Implementation and evidence


- Expo SDK 58.1.5, React Native 0.88.2 and Jest 30.5.2 pass Expo dependency alignment. Both native directories generated from app configuration. Strict TypeScript passes.
- Replaced four calls with one location-scoped observation. Removed the unreferenced AI and translation clients. No LLM receives a location, reminder, weather observation or skin preference.
- Added scoped notification replacement, a saved-state commit before showing edits, a single GPS owner and a visible recovery path. Unified decimal UV levels. No UV guidance when the value is missing or stale.
- TLA-ts and Everystate agree on all 22 predicates in 13 revised finite models. The final reminder model reached 53 distinct states in each checker. The two calculations extracted from TypeScript cover 121 UV and nine deadline states. Both tools detected [four deliberately seeded violations](plans/acceptance.md) with exit 12.
- A clean install from the npm lockfile restored 1,256 packages in 13.43 s. All direct packages match the selected versions. Twelve have newer releases outside the selected SDK and toolchain combination. See [the exact comparison](tests.json).
- The three Open-Meteo probes cut HTTP request and response data by 53.92–54.91% with no differences in the compared fields. The sample excludes DNS and TLS. Device-wide traffic remains unmeasured.
- The first run caught a stale SVG mock and an invalid timer advancement. The first web export omitted the bootstrap script and produced a blank page. The regression check rejected it. The corrected [hosted run](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52607479345/job/162788895420) passed 62 tests across seven suites and 17 smoke visits.
- At `849fc56` the [browser job](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52613010120/job/162807826760) completed 77 visits and 116 actions. In 60 matched cold loads Chrome received 26,564,744 bytes compared with 104,462,694. A small shift remained where a short skeleton became a UV label. The next revision reserves the full row height. See [the review record](docs/handoffs/2026-12-29-1749-spec-axis-review-findings.md).
- The final cognitive complexity sum is 754 versus 1,642. The maximum fell from 52 to 27. Including nested functions, 42 scored over five versus 79 originally. cccc parsed all 72 production files without errors.
- Seven unused cases and the paths only they invoked were removed after 62 cases passed. All 55 retained tests passed across seven suites. The time-format regression test rejected a deliberate formatting error. The requested 100× runtime, memory and test improvements were not achieved.
- [Hosted Chrome](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52619428938/job/162829846261) on `3073809` also recorded zero cold shifts, 116 actions and two language events. The [Android job](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52619428938/job/162829846132) passed in 569 seconds. There was no baseline repository workflow for a CI speed comparison.
- The earlier iOS runner timed out starting Maestro. Booting the simulator during compilation and allowing time for the driver led to a successful [iOS job](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52619428938/job/162829845682) on `3073809` in 1,881 seconds. With location denied, Maestro checked Apply, 120 minutes after relaunch, Reapply and Clear. The later source was built and checked separately on local simulators.
- The Release simulator restored a saved reminder and displayed the [foreground system notification](plans/ios-reminder.png). Android restored the timer and showed zero, one, one and zero alarms across consent, reapplication and clearing. A recorded GPS test fix produced actual weather and UV. Physical device delivery and background execution remain unverified.
- The App Store still shows [version 1.0](https://apps.apple.com/br/app/weather-sunscreen/id6753883444). The listed privacy host returned NXDOMAIN. The [proposed policy](assets/app_store/common/privacy-policy.md) covers [provider retention](https://open-meteo.com/en/terms). The App Privacy declaration requires authenticated verification. The new SDK requires iOS 16.4.

## Recorded baseline

**29 December 2026 · Baseline 896b3c8 · Evidence recorded before approval**

The weather and UV cards can disappear even after the responses succeed. A moving user can get an older location's data. A reminder can be set for 210 minutes. Hold the release until these cases are resolved. Independent review and replay expanded the initial 16 counterexamples to 19. No app source, dependency declarations, tests, CI, store version or production settings have changed.

| Area | Verified result | Decision |
| --- | --- | --- |
| Origin | Clean worktree matched remote main after fetch and fast-forward check. An unmerged hardening branch has 91 files of changes relative to its common ancestor. | Compare individual fixes against current behavior. Do not silently absorb it. |
| Verification | Two checkers agreed on 17 failing and five passing predicates over 13 hand-written models. Two extracted TypeScript calculations failed separate rules. Both narrower controls passed. | Agreement validates the model search only. The 19 traces overlap and include two proposed product safeguards. |
| Trace replay | Everystate accepted the mapped observations for 17 failing cases and five controls. It rejected an impossible UV sequence. | Action names and missing steps are inferred. Device behavior remains open. |
| Location | The early move saved B but fetched only A. A late move fetched B. Five GPS failures elicited a sixth call in 362 ms. | Make ownership and cancellation explicit. |
| Forecast | Displayed UV 2 could have category extreme. In São Paulo, an afternoon sample of 10 from Dec 28 replaced 25 for Dec 29. | Normalize once and group by civil date. |
| Timer | 120 of 720 boundary combinations exceeded two hours. The maximum was 210 minutes, or 150 while swimming. The provider scheduled two reminders in a controlled replay and removed an unrelated one. | Remove unsupported extensions and scope cancellation. The grid does not estimate user prevalence. |
| Web | The first 68 cold visits yielded 76 shifts. An independent 68 visits through font completion yielded 78. A separate 34 interaction steps yielded eight shifts, six after recent input. | Cold Home CLS was 0.0046 even when its cards were invisible. Check effective opacity along with geometry. |
| Transfer | Home received 1,781,976 CDP bytes in the local fixture. A separate live API experiment reduced the median four-call cost from 7,359 to 3,393 bytes. | The API result is a candidate. The whole application's byte target remains unverified. |
| Memory | After 20 round trips and garbage collection, JS heap was 18,846,512 bytes on mobile width and 18,811,112 on desktop. Node and listener counts held steady after the first trip. | This does not establish a leak or measure native resident memory. |
| Test runner | Six suites and 59 tests passed. Direct warm Jest medians were 1,219 ms serial and 1,099 ms with up to two workers. | A 9.8% reduction in this sample. No CI speed claim. |
| Release | Standard npm install from lock failed, TypeScript reported 27 errors in 14 files and Expo flagged 28 mismatches. The web export logged two storage errors. iOS and Android bundle exports succeeded. | Native builds, device checks, the independent release gate and store submission remain outstanding. |

## Evidence

- [Plan, state ownership and release criteria](plans/README.md)
- [Reproducible formal models and shortest traces](plans/verification.md)
- [Observation methods, replay inputs, shift groups and review corrections](plans/replay.md)
- [Measurements, complexity coverage and exact failing type locations](tests.json)
- [All cold paths, browser metrics, shifts and interaction target sizes](plans/layout-shifts.json)

The first UI pass exposed late data, a long Brazilian city name, negative temperatures, no position and unavailable external icons. See the candidate results above for the fixes and remaining limits.
