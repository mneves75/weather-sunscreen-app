# Weather Sunscreen performance work

## Both iOS links and the saved timer passed · 30 December 2026

- All five [jobs on `d588ef3`](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52701706789) passed on the first attempt. Both simulator jobs verified the same [Release archive](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52701706789/job/163102442672). Independent inspection confirmed 1.4.0 build 3, iOS 16.4 minimum and the same JavaScript bundle as `b2458e0`.
- [Clean install](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52701706789/job/163111394100) disabled Apply without UV and left storage empty of timers. [Upgrade](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52701706789/job/163111394199) recovered the saved place and timer after denial, Clear, Undo and restart. The Open prompt disappeared, Settings showed Appearance, then Weather showed Details without Appearance. The final reminder matched the original byte for byte.
- [Web and tests](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52701706789/job/163102443070) passed strict types, 69 tests, 83 visits and 124 actions. The [Android ARM64 build](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52701706789/job/163102443121) passed. The [matched comparison](plans/acceptance.md#verification-on-d588ef3) shows 74.50% fewer incoming bytes and 37.62–37.87% less retained browser heap. Median tab changes took 12 ms longer on different runners.
- App Store Connect still lists 1.0 for sale and 1.2.3 in preparation. No 1.4.0 submission exists. App Privacy and listing links, signed upgrade and delivery on hardware, and independent acceptance and security clearance remain open.

## Cold launch into Settings · 30 December 2026

- At `b2458e0`, four of the [five jobs](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52695612671) passed. The separate iOS jobs used the same archive. The clean install left the timer absent. Upgrade passed restoration, Clear, Undo and restart, then [failed at Appearance](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52695612671/job/163090389219) after the Settings link. That run never reached the warm link or byte comparison.
- Both browser widths passed again. The 69 Jest tests took 4.398 s. Across 83 cold visits and 124 actions there were no moving rectangles. The 60 matched visits received 26,637,708 bytes. Median tab dispatch through two frames stayed at 64 ms. Android built a nonempty ARM64 APK.
- The [revised flow](.maestro/upgrade.yaml) distinguishes an iOS confirmation prompt from direct entry, checks dismissal and still requires both destination headings in order. CI preserves only Maestro failure screenshots for one day. The previous run had no screenshot of the failed assertion, so its exact cause remains open.
- Maestro 2.14.0 parsed both flows and rejected a deliberately invalid command. Seven [scripted state cases](plans/acceptance.md#settings-link-on-b2458e0) and eight offline runner checks gave the expected results. Two lock waits ended before the local simulator could start. No app code or time limits changed.

## Separate iOS runners · 30 December 2026

- On `d4a45da`, the [web job](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52687507656/job/163056087591) passed 69 tests in 4.822 s and repeated all 83 visits and 124 interactions. The two language events occurred 10 and 39 ms earlier than on `6fa1ffd`. All ten reported text rectangles and the six direct title and button comparisons matched. Received bytes fell 74.50% across 60 matched visits. The [Android ARM64 build](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52687507656/job/163056087991) passed.
- The [iOS build](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52687507656/job/163056087823) took 18 min 15 s. On the [first acceptance runner](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52687507656/job/163063830349), the archive digest matched, the simulator installed the app, and every clean-install assertion passed. The second flow started 18.3 s before GitHub cancelled the 12-minute job. No upgrade assertion completed. GitHub accepted a rerun of just this job using the same archived app and the original time limits.
- The [rerun](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52687507656/job/163071242405) matched the same digest and again passed the clean-install assertions. The first flow started 446 s after the script step began. GitHub cancelled the job 104.6 s into the upgrade flow, before its first launch completed. The [timings](plans/acceptance.md#reproduction-on-d4a45da) cannot distinguish a slow driver from a slow launch.
- Replaced the serial job with independent clean and upgrade jobs. Each starts one Maestro process, keeps the 12-minute limit and uses the same Release archive. The upgrade fixture is written before first launch and refuses to overwrite an existing manifest. Both jobs must pass. The 29 Maestro commands are unchanged.
- Local workflow checks and eight offline controls passed. The controls detected a one-millisecond deadline change and an unexpected timer on a clean install. Bash 3.2 could get past the runner guard and fail later with the expected exit code for the wrong reason. Both scripts now reject the wrong runner explicitly on Bash 3.2 and 5.3. [Detailed evidence](tests.json) distinguishes these checks from hosted simulator acceptance.

## Timer verification and iOS build · 30 December 2026

- [Chrome on `6fa1ffd`](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52666950113/job/162989044876) passed 83 visits and 124 actions at 390 and 1,440 px. No cold page moved. Chrome recorded two events during translation. All reported rectangles were unchanged. The [direct measurements](plans/timer-browser.json) also show the title, Clear and Reapply in identical positions and sizes before and after. The mobile count of moving rectangles fell from five to two to zero across the three runs.
- For 60 matched visits, incoming bytes fell 74.50% and the total including estimated request headers fell 74.23%. Browser heap after collection fell 37.80% and 37.89%. Median automated tab changes took 64 ms at each width, up from 51 ms on another runner. See [comparison and limits](plans/acceptance.md#timer-verification-on-6fa1ffd). The app and source directories now contain 7,369 physical JS and TS lines excluding tests, down 69.23%.
- Strict types, all 69 tests in ten suites, the production web export and the [Android ARM64 release build](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52666950113/job/162989044967) passed. The [iOS job](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52666950113/job/162989044595) produced its bundle after 31 min 33 s and passed the clean-install flow. GitHub stopped it at 35 min before the upgrade test finished.
- CI now builds and archives once, then runs both simulator flows on a separate runner. Local script and workflow checks passed. A synthetic macOS archive preserved executable permissions. Six malformed variants failed the local checks.
- App Store Connect showed 1.0 live and 1.2.3 in preparation. The 1.4.0 record was absent. The signed device upgrade, reminder delivery, web sign-in for App Privacy, public listing links and independent review remain open. No submission, tag or production change.

## 1.4.0 candidate · 29 December 2026

Marcus approved implementation after reviewing the traces. [PR 4](https://github.com/mneves75/weather-sunscreen-app/pull/4) remains a draft. Production depends on verification.

### Integration with v1.2.3

- The [browser job on `21fcc03`](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52664257945/job/162979861271) correctly failed after 69 tests, 83 visits and 124 actions. The 4 px movement below the title disappeared. Within the header, Limpar occupied 12.5 px more than Clear and the title moved up 13 px. The trace is preserved in [tests.json](tests.json).
- Clear and Limpar now have the same minimum width. Both languages use concise timer titles. The browser replay directly compares all three rectangles on Home across the language change. Strict types, six focused tests and the comparison of 353 translation keys per language passed.

- All three [checks on `ded4582`](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52656337236) passed. A clean install, strict types, 69 tests in ten suites and a web export preceded 83 visits and 124 actions. Android built a nonempty ARM64 release APK. The iOS Release simulator blocked new applications without UV, preserved an older timer byte for byte after Clear, Undo and restart, and opened both deep links.
- On 60 matched visits, received bytes fell 74.50%. Including estimated request headers they fell 74.24%. Post-collection browser heap dropped 37.80% on mobile and 37.88% on desktop. The median automated tab change increased from 51 to 62 ms on different runners. [Raw observations](plans/integration-browser.json) and [comparison limits](plans/acceptance.md) are preserved.
- The app and source directories contained 7,367 physical JS and TS lines excluding tests at `ded4582`, down 69.24% from 23,952. There is no repository-wide reduction or 100× claim.
- No shifts occurred on load or Retry. Inspection of both recent-input events after Undo found five mobile rectangles displaced by 4 px on switching to Portuguese. The [recorded rectangles](plans/integration-browser.json) make that a failing example despite the green job.
- The timer title now reserves two 26 px lines. It can still grow at larger accessibility sizes. The browser check rejects cold shifts and changed rectangles after any action. Replaying the comparison against saved data flagged the five mobile movements at `ded4582` and none at `896fd03`. Local build slots timed out before the new export and combined model run could start.
- Strict types passed. With a cold cache the first tracker test exceeded the five-second limit. All five passed in 4.668 s on the identical command with a warm cache. The timeout and assertions are unchanged.

While the iOS runner was building `896fd03`, [v1.2.3](https://github.com/mneves75/weather-sunscreen-app/tree/ec1b1937334095f01f428d1fb1d21f21f4343e92) landed on main. Its application rules supersede the earlier generic offline timer described below. The [earlier iOS run](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52649889119/job/162932572762) passed both simulator flows, including the byte-for-byte check on a legacy timer. That result predates the integration.

- Resolved 33 conflicting paths. Expo 58 supplies the scene delegate and forwards cold and warm links. The SDK 54 plugin would duplicate the delegate. Retained the app identifier, scheme and the candidate's SDK-compatible lockfile.
- New entries require a current UV reading. A real zero qualifies. A tap after expiry cannot replace an existing timer, even before a foreground render. Saved timers remain accessible offline. Undo lasts until the next successful tracker change or the end of the session.
- Nine of 19 focused checks failed before the integration changes. All 19 passed afterward. The tests cover a slow save, a failed Undo, the 1.2.3 notification ID, a title collision, missing and zero readings, a failed reset and a stale language cache. Strict types, shell checks and translation key comparison passed.
- Both checkers reached 30 states for Expiry and 57 for Undo. Both rejected trusting the last rendered UV after suspension and losing Undo after a failed write. [Acceptance criteria and traces](plans/acceptance.md) describe the checks.
- The public support guide returned HTTP 200. The policy on main now describes 1.2.3, dated 29 December. The Brazilian lookup still returned 1.0. Authenticated store answers, device acceptance and independent release approval remain open.

### Follow-up to the second release review

The reviewer inspected `d4e9aa4`. The same faults were present at `0600628`. Seven new cases failed there, and the existing alert test reproduced an extra rain alert. A separate check exposed an SPF recommendation based on default preferences during a read error.

- `0a2def5` checks age when rendering, applying and evaluating queued alerts. Reusing a four-minute-old snapshot leaves one minute of live guidance. A five-minute-old snapshot no longer affects a new timer. Conditions expire at one hour.
- The local observation date selects today. Missing fields no longer discard a whole row or shift tomorrow into today. Flat saved coordinates work again. Denied native location permission exposes **Open Settings** alongside the saved place.
- The timer waits for confirmed reads of both saved records before replacing the owned notification. A transient failure shows **Retry** and keeps the old deadline intact. Missing preferences pause personalized SPF.
- `0236728` adds browser recovery checks and three bounded models. The [acceptance guide](plans/acceptance.md) identifies the failure that each check is meant to catch.
- The [first browser run](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52647548690/job/162924502912) reached every target but missed a 142 px movement on all four retries. The next run at `cf68f30` kept the forecast still. The stricter gate [rejected that build](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52648842788/job/162928798443) because the time still moved up 12 px and the button text moved right 14.5 px. At `896fd03` the two text rows and icon slot stay aligned through recovery.
- [Final web job](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52649889119/job/162932572550) on `896fd03` passed strict types, 62 tests in seven suites, 83 visits and 122 actions. Chrome recorded zero cold shifts and zero Retry shifts. Two text events remained after the switch to Portuguese. Their recorded rectangles were unchanged. The smallest measured control was 48 CSS pixels. [Every visit, action, memory sample and retry comparison](plans/review-browser.json) is retained.
- Received bytes on the 60 matched visits fell from 104,462,694 to 26,577,346 (74.56%). Including estimated request headers, the reduction was 74.29%. The mobile heap after collection at 20 round trips was 11,360,552 bytes and the desktop heap was 11,654,284. Each width made one weather call. The median mobile tab change took 64 ms from automation dispatch and 32 ms from pointer down. The baseline and current hosted runners differ.
- At `896fd03` the app had 7,271 physical JS and TS lines excluding tests, down 69.64% from 23,952. The follow-up added 67 lines over `ae8908a`. The complexity scan counted 43 functions above five, up from 42. All new provider tests cover paths above five. The two independent failure cases protect different stored records.
- The combined `npm run check:models` exited 0. TLA-ts and Everystate agreed on 27 predicates across 16 models. Each visited ten expiry states, six calendar states and thirteen restoration states. The two extracted calculations passed. Both checkers rejected all seven seeded mistakes with the intended predicate. The calendar mutation previously matched both selector and predicate. `a597fcf` checks membership independently so the mutation changes only the selector.
- The [Android Release build](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52649889119/job/162932572032) executed 825 Gradle tasks in 10 min 23 s and verified a nonempty ARM64 APK. That job did not install the APK on hardware.

The public listing still reported 1.0 on 29 December in Brazil. Its listed website returned NXDOMAIN. App Store Connect redirected the privacy page to login. Physical upgrade and suspension behavior remain unverified. The second review used the implementation model on an earlier revision. The two-round limit was reached without independent acceptance of the fixes.

The release contract checker exited 1. It found no `scripts/release.sh`, `scripts/verify-live.sh` or local pre-commit hook. The repository uses EAS profiles and a verification workflow. GitHub Pages is disabled. No verified TestFlight build or security clearance exists for this candidate. Release and recovery checks remain in [HOWTO](HOWTO.md).

### Earlier local measurements at `ae8908a`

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
