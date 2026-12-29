# Weather Sunscreen performance work

## 1.4.0 candidate · 29 December 2026

Marcus approved implementation after reviewing the traces. Production depends on verification. The earlier measurements below remain the control.

- Expo SDK 58.1.5, React Native 0.88.2 and Jest 30.5.2 pass Expo dependency alignment. Both native directories generated from app configuration. Strict TypeScript passes.
- Replaced four calls with one location-scoped observation. Removed the unreferenced AI and translation clients. No LLM receives a location, reminder, weather observation or skin preference.
- Added scoped notification replacement, a saved-state commit before showing edits, a single GPS owner and a visible recovery path. Unified decimal UV levels. No UV guidance when the value is missing or stale.
- TLA-ts and Everystate agree on all 22 predicates in 13 revised finite models. The final reminder model reached 53 distinct states in each checker. The two calculations extracted from TypeScript cover 121 UV and nine deadline states. [The deliberate expiry failure](plans/acceptance.md) still fails in both checkers.
- A clean install from the npm lockfile restored 1,256 packages in 13.43 s. All direct packages match the selected versions. Twelve have newer releases outside the selected SDK and toolchain combination. See [the exact comparison](tests.json).
- The three Open-Meteo probes cut HTTP request and response data by 53.92–54.91% with no differences in the compared fields. The sample excludes DNS and TLS. Device-wide traffic remains unmeasured.
- The first run caught a stale SVG mock and an invalid timer advancement. The first web export omitted the bootstrap script and produced a blank page. The regression check rejected it. The corrected [hosted run](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52607479345/job/162788895420) passed 62 tests across seven suites and 17 smoke visits.
- At `849fc56` the [browser job](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52613010120/job/162807826760) completed 77 visits and 116 actions. In 60 matched cold loads Chrome received 26,564,744 bytes compared with 104,462,694. A small shift remained where a short skeleton became a UV label. The next revision reserves the full row height. See [the review record](docs/handoffs/2026-12-29-1749-spec-axis-review-findings.md).
- At `6181db2` the measured app source contains 7,406 lines in 72 files, down 69.1%. The cognitive complexity sum is 758 versus 1,642, with a maximum of 27 versus 52 and zero parse errors. Tests, third-party docs and generated files are excluded.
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
