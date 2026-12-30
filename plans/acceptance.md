# Verifying the 1.4 candidate

The [before-state](verification.md) has 19 counterexamples. Marcus approved the implementation after seeing those traces. The original observations describe commit `896b3c8`. Use [tests.json](../tests.json) for the current checks and the limitations of each comparison.

## What would falsify the corrections

| Observation | Expected result | Evidence that would invalidate it |
| --- | --- | --- |
| Change location to B while A is pending, then return A last | B stays visible and its forecast is the one rendered | A response or a label-only update causes another request for B, or A becomes visible |
| Request weather from three consumers for the same place | One in-flight request and one immutable shared tree | Multiple calls, mutation through a reader or a result for the wrong coordinates |
| Return a valid zero UV, then a null reading | Zero has a category. Null has no personalized recommendation | Null becomes a numerical reading or combines with the next full hour |
| Return adjacent dates with conflicting observations at noon | Group observations by the provider's day and hour | Yesterday's sample changes today's humidity or temperature |
| Omit the current day's low or the entire row while tomorrow is rainy | Preserve valid fields and the next day in the preview | Tomorrow's low, daylight or rain appears in today's guidance |
| Pause at a cache age of five minutes, hold the next request and tap Apply | No change to the saved timer. A fresh reading of zero enables Apply | A cache hit renews the old reading or a late tap changes the deadline |
| Save, clear, fail Undo, then retry | The failed Undo keeps the option available. A successful retry restores the exact saved deadline and swimming mode | Undo changes the timestamp, disappears after a failed write or cancels a different alert |
| Fail either settings or timer storage, then retry | Leave the alarm intact. Recover its deadline and saved skin profile | A default profile supplies a recommendation or either error causes cancellation |
| Lose connectivity before restart | Persisted timer remains accessible and clearable | Expiry is reset, hidden or presented as a safe exposure duration |
| Reapply while a save is pending | A successful save precedes the scheduled alert | Duplicate scheduled IDs, unrelated cancellation or a failed write made visible |
| Reopen a page without cached scripts | Visible, interactive content and a measured first paint | An HTTP 200 response with no bootstrap asset, invisible links or missing text |
| Return delayed data after a navigation | Stable controls with the right units in both locales | A press target moves unexpectedly or a primary value retains the old unit |

The 720-case reminder grid crosses UV 0, 2, 3, 5, 6, 7, 8, 10, 11 and 12 with six humidity values, six cloud-cover values and both swimming modes. The observed range fell to 30–120 minutes, with a maximum of 40 in swimming mode. All 720 saved deadlines round-tripped. These checks test prompt policy. They cannot establish sunscreen efficacy.

## What each state machine represents

[The runner](../scripts/check-models.mjs) compares the distinct state count and checker exit codes for each specification. It also extracts two TypeScript function bodies by syntax tree. The baseline traces remain in [verification.md](verification.md). Retaining the predicate names makes the revisions comparable, but the app has removed the old message service and entrance animation.

| Model | Transitions exercised | Evidence outside the model |
| --- | --- | --- |
| [AutoLocate](../verification/AutoLocate.tla) | Idle → one request → fix or failure. A failure ends this attempt | [Position hook](../src/hooks/useLocation.ts) also handles manual retry, timeout and foreground changes |
| [Watch](../verification/Watch.tla) | Begin up to two native starts, supersede, pause, resolve in either order, reject or unmount | An obsolete handle must be removed when it arrives. Check accepted listeners separately from pending native work |
| [FixOrder](../verification/FixOrder.tla) | Receive fixes A and B. Resolve their place names in either order | A revision in the position hook prevents a late label from overwriting B |
| [Refresh](../verification/Refresh.tla) | Begin A, change place, begin B, ignore obsolete completion | [Weather provider](../src/context/WeatherContext.tsx) also checks request identity |
| [Fetch](../verification/Fetch.tla) | Cold request → join → shared immutable result | [Weather service](../src/services/WeatherService.ts) tests check cancellation and stale age with actual promises |
| [Expiry](../verification/Expiry.tla) | Suspend with a live snapshot → tap before or during refresh | [Provider tests](../src/services/__tests__/WeatherService.test.ts) hold the request at five and sixty minutes of age |
| [Undo](../verification/Undo.tla) | Stage a change, reject or confirm the write, undo or restart | The [tracker tests](../src/components/weather/__tests__/SunscreenTracker.test.tsx) use actual storage records and delayed writes. The model has two possible deadlines, an empty record and one session-only Undo slot |
| [LocalDay](../verification/LocalDay.tla) | Select a complete, partial or absent daily row while tomorrow is present | The provider test crosses UTC midnight at offset +14. Chrome checks the preview and persisted alert rules |
| [Restoration](../verification/Restoration.tla) | Either read fails → retry one or both records → reconcile | [Integration tests](../src/context/__tests__/state.test.tsx) check cancellation calls, restored deadline and the SPF shown after retry |
| [Timer](../verification/Timer.tla) | HTTP start → headers → body or failure. Both phases can time out | [HTTP client](../src/services/OpenMeteoClient.ts) must clean up the timer and abort listener on each attempt |
| [Sources](../verification/Sources.tla) | Observed, stale or missing → personalized advice only for an observation | [UV hook](../src/hooks/useUVIndex.ts) and missing-data browser run distinguish zero from an absent value |
| [Startup](../verification/Startup.tla) | Settings, inbox and weather can arrive independently. Consent and live weather queue evaluation. A failed inbox read must recover before evaluation | [Inbox](../src/context/MessagesContext.tsx) serializes edits. This check concerns alert evaluation. It imposes no startup delay on weather requests |
| [Alerts](../verification/Alerts.tla) | Observe UV and precipitation → evaluate available fields | [Rules](../src/services/AlertRuleEngine.ts) also depend on opt-ins, cooldown, language and retained messages |
| [Preferences](../verification/Preferences.tla) | Edit → queued → persisted and visible, or rejected | [Settings](../src/context/SettingsContext.tsx) serializes multiple edits. Theme storage follows a separate path |
| [Units](../verification/Units.tla) | Switch from 20 °C to 68 °F and back | [Unit formatting](../src/hooks/useWeatherUnits.ts) and browser checks cover additional labels and locales |
| [Presentation](../verification/Presentation.tla) | Restore settings before or after the observation. A later forecast preserves the visible card | The browser checks visible content, actual target rectangles and frame timing |
| [Reminder](../verification/Reminder.tla) | Apply → persist → cancel owned alarm → schedule, replace or clear → expire | [Timer](../src/context/SunscreenContext.tsx) and [native notifications](../src/services/NotificationService.ts) also handle permission changes, failures and upgrades |

These are finite safety checks. A queued operation may still take arbitrarily long. Real OS scheduling, persistence across crashes, every navigation path and every interleaving of independent models remain outside the proof. The extracted calculations check the displayed UV category for tenths from 0 to 12, and interval bounds for 120 input combinations. Cloud cover expands the separate timer replay to 720 cases.

## Evidence after integrating 1.2.3

All three [jobs on `ded4582`](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52656337236) passed. The [Chrome trace](integration-browser.json) records all 83 visits, 124 actions and 12 memory samples. Compare the same paths at the same width with the settled rows of [the original sweep](layout-shifts.json). The weather responses are fixtures. The runners differ and the two retention sessions ran without throttling.

| Measurement | Original | Integrated |
| --- | ---: | ---: |
| Received bytes on 60 matching visits | 104,462,694 | 26,634,742 (−74.50%) |
| Received bytes plus estimated request headers | 104,736,236 | 26,984,042 (−74.24%) |
| Received bytes on the same seven screens without aliases at both widths | 25,212,084 | 6,402,218 (−74.61%) |
| Forecast requests on 60 visits | 152 | 56 |
| Mobile and desktop Home largest contentful paint | 7,136 and 7,144 ms | 3,008 and 3,036 ms |
| Median automated tab change through two frames | 51 and 51 ms | 62 and 62 ms |
| JavaScript heap after collection at 20 round trips | 18,846,512 and 18,811,112 B | 11,722,856 and 11,684,552 B |

The smallest reduction across all matching pairs was 65.21%. A tab change took a median of 30 ms from pointer down at either width. Dispatch through the second frame took 11 ms longer than the original run. No paired measurement establishes native memory use or a whole-app speedup.

Chrome saw zero shifts on load and zero during the four storage retries. Switching to Portuguese after undoing Clear produced two events. At 1,440 px every reported rectangle stayed fixed. At 390 px five rectangles changed, including Reapply at y=368 → 372. Chrome marks both as [recent input](https://web.dev/articles/cls). A good page-load score would miss this movement.

The 48 px header could fit the English title. With Clear beside it, the Portuguese title needed two 26 px lines. The header now reserves both lines as a minimum and can still grow with larger type. The [browser replay](../scripts/browser-replay.mjs) fails on any cold shift and on a changed rectangle after a press. It retains the full trace even on failure.

The [next run](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52664257945/job/162979861271) kept the countdown, Reapply and forecast in place. The new check still failed. At 390 px, Clear grew from 69.5 to 82 px as Limpar, narrowing the title by 12.5 px. Wrapping moved its top from 169 to 156 px. Both traces are in `implementation.integration.languageSwitch` in [tests.json](../tests.json).

The action now has a 96 px minimum width. Both titles are shorter and still scale with the device text size. As well as checking Chrome's reported sources, the replay compares the visible title and both buttons on Home before and after the language change. This catches a movement even when Chrome attributes the event to other elements.

The [Android job](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52656337236/job/162953588007) verified the ARM64 release APK was nonempty. The [iOS Release simulator](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52656337236/job/162953587725) blocked applying with no current reading. After permission denial, it restored a legacy location, exposed Open Settings, cleared and undid a saved reminder, and relaunched. The persisted reminder matched the original byte for byte. A cold link opened Settings and a warm link opened Weather. A physical upgrade, notification delivery and OS suspension still need [device acceptance](../docs/ios-release.md).

### Timer verification on 6fa1ffd

The [production replay](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52666950113/job/162989044876) covered 34 normal paths at both widths plus 15 edge cases. All 83 visits and 124 actions passed. Chrome recorded zero shifts during load and one event per width during the language switch. All source rectangles matched before and after. The [raw observations](timer-browser.json) include six direct comparisons independent of Chrome's event attribution.

| Viewport | Title in both languages | Clear or Limpar | Reapply |
| --- | --- | --- | --- |
| 390 px | (71, 169) 176 × 26 | (257, 158) 96 × 48 | (37, 368) 316 × 48 |
| 1,440 px | (780, 428) 227 × 26 | (1017, 417) 96 × 48 | (746, 627) 367 × 48 |

Coordinates are the top left in CSS pixels, followed by width and height. The regression at 390 px went from five moving rectangles to two to zero. Neither the event count alone nor the score excluding recent input would have established this.

| Measurement | Original | `6fa1ffd` |
| --- | ---: | ---: |
| Received bytes on 60 matched visits | 104,462,694 | 26,637,814 (−74.50%) |
| Received bytes plus estimated request headers | 104,736,236 | 26,987,114 (−74.23%) |
| Received bytes on 14 visits without aliases | 25,212,084 | 6,402,968 (−74.60%) |
| Forecast requests on 60 visits | 152 | 56 |
| Home largest contentful paint, mobile and desktop | 7,136 and 7,144 ms | 3,144 and 3,188 ms |
| Median automated tab change through two frames | 51 and 51 ms | 64 and 64 ms |
| Collected JavaScript heap at 20 round trips | 18,846,512 and 18,811,112 B | 11,722,588 and 11,684,152 B |

The smallest individual reduction in received bytes was 65.20%. The median from pointer down through two frames was 32 ms at both widths. The 13 ms increase from automation dispatch includes the runner and the browser. This comparison uses fixed weather responses on different runners. It does not establish device memory consumption, live API transfer totals or a 100× speedup.

The [iOS job](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52666950113/job/162989044595) reached the clean-install assertion but exceeded its 35-minute limit before proving restoration. The earlier `ded4582` pass covers its own binary only. Require the [split workflow](../.github/workflows/verify.yml) to pass both flows on the same downloaded archive before accepting the candidate.

### Reproduction on d4a45da

The [first acceptance job](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52687507656/job/163063830349) and [its rerun](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52687507656/job/163071242405) downloaded the same verified iOS archive. Both passed the clean-install assertions. GitHub cancelled both at the 12-minute job limit. Neither logged a completed launch in the upgrade flow. These times are measured between log entries, not estimates of app startup.

| Interval in seconds | First run | Rerun |
| --- | ---: | ---: |
| Script entry to first Maestro flow | 416.24 | 446.21 |
| First flow to last clean-install assertion | 134.43 | 40.36 |
| Last clean-install assertion to upgrade flow | 143.36 | 129.69 |
| Upgrade flow to cancellation | 18.29 | 104.65 |

The [two scenarios](../docs/ios-release.md#hosted-ios-verification) now have independent starting states. Compare both downloaded digests to the same build, then check both Maestro flows and their final storage assertions. The additional runner downloads its own copy of Maestro and the app.

### Settings link on b2458e0

The [clean install](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52695612671/job/163090389109) passed in 8 min 13 s. The [upgrade job](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52695612671/job/163090389219) ran for 11 min 24 s and exited 1. Both verified the digest of the [same archive](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52695612671/job/163082558437). The upgrade job reached a saved place and active timer, cleared it, undid the change, restarted and saw the timer again.

After the second stop, Maestro reported completion of both the Settings URL command and an optional tap on Open. The next assertion could not find Appearance. No screenshot from that failure was uploaded. The log cannot distinguish a missed tap, a slow launch or arrival on a different screen. The warm link and final byte comparison never ran.

The [updated flow](../.maestro/upgrade.yaml) handles direct navigation and the [first-link confirmation](https://docs.maestro.dev/reference/commands-available/openlink) separately. [Maestro can repeat an ignored tap](https://docs.maestro.dev/reference/commands-available/tapon) if the screen stays unchanged. A replay of the parsed commands accepted direct entry, one successful tap and a first tap ignored by a simulated prompt. It rejected a persistent prompt, arrival on Home, failure to leave Settings and simultaneous Settings and Weather headings. The replay tests the script's decisions. Only a simulator can verify how iOS handles the URL.

### Verification on d588ef3

All five [jobs](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52701706789) passed on the first attempt. Both iPhone 17 Pro simulators running iOS 26.5 received the same [Release archive](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52701706789/job/163102442672). The downloaded archive matched the SHA-256 digest in both jobs. Its embedded JavaScript matched the failed run byte for byte. The [clean install](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52701706789/job/163111394100) left no timer. The [upgrade flow](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52701706789/job/163111394199) saw Open, tapped the enabled button, confirmed dismissal and found Appearance. The second link displayed Details and removed Appearance. The saved reminder matched the original bytes after both launches. This run exercised the prompt path. It cannot establish why the previous run failed.

The [browser run](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52701706789/job/163102443070) completed 83 visits and 124 actions with zero failures. There were no cold shifts. All ten rectangles Chrome reported during the two language changes stayed fixed. The measured title, Clear and Reapply boxes in both languages and widths matched the [earlier recording](timer-browser.json).

For bytes, match normal visits to the [settled baseline](layout-shifts.json) by path and width. Exclude the four obsolete group aliases at each width. The seven-screen check uses `/`, `/detail`, `/forecast`, `/modal`, `/settings`, `/uv` and `/weather`. The first value in each pair is for 390 px and the second for 1,440 px.

| Measurement | Original | d588ef3 |
| --- | ---: | ---: |
| Received bytes across 60 matching visits | 104,462,694 | 26,637,816 (−74.50%) |
| Received bytes plus estimated request headers | 104,736,236 | 26,987,116 (−74.23%) |
| Received bytes for seven screens at both widths | 25,212,084 | 6,402,970 (−74.60%) |
| Weather requests across 60 matching visits | 152 | 56 |
| Home largest contentful paint in ms | 7,136 / 7,144 | 3,172 / 3,248 |
| JavaScript heap after collection at 20 round trips in bytes | 18,846,512 / 18,811,112 | 11,757,276 / 11,686,984 |
| Median tab dispatch through two frames in ms | 51 / 51 | 63 / 63 |

The runners differed. Weather responses were synthetic. The unthrottled heap measurement covers browser JavaScript only. The 12 ms increase in median tab time needs a same-host comparison to isolate the cause. The [job IDs and digests](../tests.json) are under `implementation.integration.settingsLink.hosted`.

## Browser evidence after the second review, before integration

The [production web replay](https://github.com/mneves75/weather-sunscreen-app/actions/runs/52649889119/job/162932572550) used revision `896fd03`. In [the event log](review-browser.json), each visit includes the first visible heading and every observed layout shift. Match normal visits to the [baseline](layout-shifts.json) by both path and width. Use the settled sweep for bytes and shifts and the cold sweep for largest contentful paint. The runners differed. Both used synthetic weather and disabled caching. The two retention visits ran without network throttling.

| Check | Baseline | Revised | Interpretation |
| --- | ---: | ---: | --- |
| Received bytes on 60 matched visits | 104,462,694 | 26,577,346 | Down 74.56%. The smallest reduction in any matched pair was 65.28% |
| Received bytes on 14 visits without route aliases or ancillary pages | 25,212,084 | 6,388,458 | Down 74.66% on Home, Weather, UV, Forecast, message detail, Settings and About at both widths |
| Weather requests on 60 matched visits | 152 | 56 | A cold visit can require data even if the earlier screen failed to load its forecast |
| Layout shifts on those visits | 66 | 0 | All 83 current visits recorded zero shifts. The remaining two events came after explicit language changes |
| Home largest contentful paint at 390 / 1,440 px | 7,136 / 7,144 ms | 2,912 / 2,976 ms | One observation per width. Inspect the actual content as an earlier card could remain invisible |
| Median tab change from automation dispatch | 51 / 51 ms | 64 / 63 ms | Higher at both widths. Elapsed time from pointer down to the second frame was 32 ms at both widths on the new runner |
| JavaScript heap after collection at 20 round trips | 18.85 / 18.81 MB | 11.36 / 11.65 MB | Down 39.72% and 38.05%. This excludes native allocations |

To check the recovery fix, compare the four rows for each revision in `retryComparisons`. The forecast moved down 142 px at `0236728`. At `cf68f30` the time moved up 12 px and the action label moved right 14.5 px. Chrome rejected that build. Reusing the text rows and icon space at `896fd03` removed all four events. Each Portuguese language change still produced one text event with identical recorded rectangles. The log preserves both events and their scores.

## Layout changes and their causes

The five passes ran in this order.

1. **Break UI.** Delayed, denied and missing readings, long place names, unavailable icons and negative temperatures exposed empty cards and ambiguous fallbacks. Keep the local timer accessible, identify saved places, show explicit missing readings and render only the icons in use.
2. **Fix layout shifts.** Reserve chart, UV label, detail row and timer space during loading and after Apply or Clear. Use tabular figures for changing values. Keep choice rows stable across translations. These changes address the observed 109 px timer displacement and 334 px displacement near the skin selector.
3. **Mobile native.** Use platform switches, safe areas, accessible navigation and 48 dp controls. Show the saved timer and provide haptic feedback only after persistence succeeds.
4. **Review animations.** Remove the 900 ms JavaScript animation loop. An arriving forecast can no longer reset the entrance state and hide an already loaded card.
5. **Emil design engineering.** Preserve keyboard focus indicators, constrain hover feedback to suitable pointers and respect reduced motion. Keep inactive switches distinguishable from the background.

An additional iPhone run at the Accessibility Large text size exposed a Portuguese label split inside “localização”. The location action moves below the city on narrow screens and at larger font scales. Its width grew from 190 to 366 points. Settings choices each got a 329-point row. Applying the native iOS large-title scaling to page headings kept “Configurações” on one line at that text size. Its height went from 150 to 49 points.

### Where a language model helps

Classifications, unit conversions, retries, eligibility, opt-in, expiry and saved-state ordering have precise rules and measurable failures. Weather alerts use reviewed English and Portuguese strings. Replacing them with generated copy would add a network dependency and could change numbers or imply a safe exposure time. The previous AI and translation clients had no required consumer. Drafting new translations or exploring explanations offline could benefit from a model, with human review before release. Neither needs an app user's coordinates or history.

## How to check that the models catch failures

The runner changes disposable copies of eight specifications, then requires both checkers to exit 12 on the intended predicate. These traces describe the injected mistakes. The [original 19 violations](verification.md) are separate. The normal specifications must pass without the mutations.

| Failed predicate | Shortest observed sequence from the initial state | Effect of the mutation |
| --- | --- | --- |
| `Watch.NoOverlap` | Begin watch 1 → begin watch 2 → resolve 1 → resolve 2 | Accepting the late handle leaves two live subscriptions |
| `Startup.CoreBeforeData` | Restore settings with consent → receive weather → queue evaluation → evaluate | Evaluation occurs while the inbox is still being restored |
| `Presentation.VisibleAfterEntrance` | Restore settings → receive weather → update just the forecast | The observation remains loaded but the card becomes invisible |
| `Reminder.CompletionSchedules` | Apply → persist → apply → persist → cancel own → finish → cancel own → finish → expire | Neither a pending alert nor a delivery remains |
| `Expiry.FreshWhenApplied` | Suspend → tap before the foreground render | The tap trusts the last render and uses an expired reading |
| `LocalDay.SameCalendarDay` | Start without today's row → join | Tomorrow's rain becomes today's |
| `Restoration.PreserveUnknown` | Start with a failed read → reconcile | A valid alarm can be cancelled while its saved state is unknown |
| `Undo.RetryUndo` | Begin application → confirm → begin Undo → reject | A failed write discards the only record that would allow the user to retry Undo |

### Expiry negative control

In a disposable copy of [Reminder.tla](../verification/Reminder.tla), change the assignment in `Expire` from `fired' = TRUE` to `fired' = FALSE`. Use the same three invariants as the model runner. The mutation discards the alert at expiry without marking it fired.

1. Start with permission granted, no clear request and zero alerts.
2. Apply and persist the first timer. Apply and persist a replacement.
3. Cancel the owned ID and finish scheduling the first request.
4. Cancel the owned ID and finish scheduling the replacement.
5. Expire the alert. The mutated model now has zero alerts pending and none fired.

TLA-ts and Everystate each exited 12 on `CompletionSchedules` at state 10 after generating 119 states and finding 53 distinct states. The independent React provider test advances all 120 foreground ticks and verifies that no cancellation is issued by the expiry tick.

### What the operating systems did

The Release app at `7138d6f` restored the reminder after a restart. In a disposable iOS simulator, the test moved both saved timestamps together while the app was stopped, preserving the 120-minute interval and leaving 55 seconds. The restarted app displayed one minute. At expiry the [system banner appeared over the foreground app](ios-reminder.png). The accessibility dump omitted the system overlay, so the screenshot is the evidence. Clear persisted across a cold launch with location permission revoked. This did not exercise physical hardware or delivery while the app is suspended.

On Android the timer survived a restart without a position. The operating system showed zero scheduled alarms before opt-in, one after opt-in, one with a new deadline after reapplying, then zero after Clear. This checks ownership and replacement. Alarm counts do not establish delivery.

### Testing the location provider

With network positioning off, 14 emulator console updates returned success but Android reported no position for any provider. The UI displayed the unavailable state and a working reminder. On the same installed APK, the Android GPS test provider registered a synthetic position. Weather, UV and the neighborhood appeared without an additional device settings prompt. This isolates the missing test input. It does not measure satellite acquisition time or prove that the accuracy change alone fixed a device.

The forecast screen displayed humidity and wind in Portuguese. A raw string search failed on the escaped slash in the accessibility dump. Decoding the JSON and reading the actual labels succeeded. Screenshot checks also rejected the wrong foreground screen and accepted the visible localized heading.

### Test pruning

Before pruning, seven suites passed 62 cases. The private app had no runtime references to either of the following helpers at baseline or in the candidate. Searches covered the app, source, scripts, dynamic names and exports. The utilities were exported through an internal barrel. Neither belongs to a public package.

| Previous case | Reason for removal or change |
| --- | --- |
| `computes sun angle in degrees` | Only the test called `getSunAngle`. The chart uses normalized daylight progress. Removed the unused calculation and case. |
| `getWeatherAdvisory` cases for storms, heat, cold, priority, null and translation keys | These six cases guarded a classifier that no screen or rule engine called. Removed the unused helper, dependent keys and tests. The active alert rules remain covered through the inbox. |
| `formats ISO time to short string` | The expectation repeated the formatting and whitespace regex. A fixed local wall time now expects `5:30am`. Mapping only that test to a disposable formatter with normalization removed produced `5:30 AM` and Jest exited 1. |

All 55 remaining cases passed in seven suites. Existing boundary cases for active daylight, direction and UV utilities remain. No speed comparison can isolate the effect of removing seven cases because the runner load and test composition varied.

## Regression coverage and limits

The baseline history has 119 commits. Filtering subjects for conventional fix tags yields 22. Commit labels alone cannot identify every historical defect. This table distinguishes reproducible behavior from toolchain issues and removed features.

| Historical change | Replay |
| --- | --- |
| `b242602`, `4904d94`, `5544731`, `87a6190` | Existing category and locale key checks, generated weather values, translated alerts, metric and imperial interactions |
| `0ba7ab6` | Save a timer, switch languages, inspect the scheduled content and clear only the owned ID |
| `908f935`, `29f9282`, `7f3f76f`, `f310a57` | Cache immutability, abort and retry, null fields, GPS lifecycle, provider mounting and browser startup. Check platform bridges in a native build |
| `f40b35e`, `41fe165` | Concurrent inbox edits, bounded retention, cooldown and disabled alerts. The former remote AI path was removed |
| `b8f18f4`, `d843831`, `153fe03` | Direct route, header and hit-target checks plus rendered assets and visual review |
| `d3dfcef`, `b3f9937`, `f5c32f8`, `b78653d`, `ffc184d` | Clean install, native generation, actual Metro and native builds. Dependency graphs and build environments require integration checks |
| `040492e`, `60eec21`, `a230fa7` | Funding link, historical README image and screenshot processing. No runtime property coverage claimed |

Calendar cases include year and month boundaries, leap day and dates with DST changes, using an explicit provider offset. A fixed-offset fixture cannot disambiguate a repeated local hour on its own. A finite transition model does not prove the native scheduler, the external provider or the OS. Browser heap measurements cover JavaScript after collection. They do not measure GPU memory, native allocation peaks or battery consumption.
