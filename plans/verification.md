# Counterexamples before implementation

Source `896b3c8` · 29 December 2026 · [machine-readable checks](../tests.json)

**Scope.** TLA-ts 0.0.24 checked two extracted TypeScript calculations and 22 predicates over 13 small, hand-written TLA+ models. Everystate 0.4.14 checked the same 22 predicates. The checkers agreed on 17 failing traces and five bounded passes. Each TypeScript calculation had one failing domain and one passing control. This gives 19 counterexamples to stated properties. They do not represent 19 independent bugs. The two provenance rules are product proposals. The rest include modeled races, input mismatches and schedule-dependent risks.

**What this establishes.** Several single-step failures encode the source behavior directly. For instance, the Units model sets the label to 20. The checker compares this to 68. Independent observations of the real code establish whether that premise is plausible. Similarly, successful caching after all successes and successful scheduling after two completed operations follow from the guards. Those checks are sanity controls. None proves eventual completion, a successful native call or permission to send an alert.

The first model run counted 15 failures and six bounded passes. A review found a guard in the Watch model that the hook does not have. Allowing two pending starts invalidated the original overlap result. Checking whether an unrelated notification survives identified the other missing failure. Both were replayed through actual React code with controlled adapters. The second TypeScript check formalized the previously measured timer issue.

Each operation between two arrows is atomic in its model. Stuttering is allowed so a completed scenario can remain unchanged. No fairness assumption, liveness proof, deadlock guarantee, general theorem, native scheduler or production frequency is implied. The sample domains are explicit below. Counts on failure stop at the first counterexample for that property. These models describe the baseline and will continue to fail until real transitions and their models are revised together.

## Replay

Use [TLA-ts](https://tla-ts.com/llms.txt) and [Everystate](https://github.com/mattzcarey/everystate). For a TLA+ section, save its block as `Name.tla` and a companion file as `Property.cfg`. Replace the last line with **one** property from the table at a time. Running all at once can hide later failures.

```text
INIT Init
NEXT Next
INVARIANT LatestOnIdle
```

```sh
npx --yes tla@0.0.24 Refresh.tla -config LatestOnIdle.cfg -noTE
everystate -workers 1 -Xmx512m -config LatestOnIdle.cfg -json Refresh.tla
```

Exit 12 means a safety counterexample. Exit 0 means the bounded search completed. A parser or evaluation error is inconclusive. The first attempt to import the entire utility file exited 75 with zero states. The classifier below uses the exact body extracted from the TypeScript syntax tree and replaces only the exported declaration and return type alias. The first Fetch model needed parentheses around both conditional values. Both corrected checks completed. The integer-only control is separate from the failing domain.

### Compare traces with the application

The configured npm minimum release age excluded 0.0.36 at the time of this run. Version 0.0.24 rejected the [documented `--trace` option](https://tla-ts.com/docs/cli.md). Everystate performed the finite trace checks. See [replay protocol](replay.md) for the original inputs. The mapped observations are preserved under `checks.formal.conformance.cases` in [tests.json](../tests.json).

From this directory, save the corresponding model and config as above. Use the following for the duplicate UV case. `Behavior.cfg` contains only the initial predicate and next action. Use the same commands for the other case names and models.

```sh
printf 'INIT Init\nNEXT Next\n' > Behavior.cfg
node -p "JSON.stringify(require('../tests.json').checks.formal.conformance.cases.uvFlight.observations)" > trace.json
everystate conform -config Behavior.cfg -trace trace.json -behavior -json Fetch.tla
everystate conform -config SingleUvFlight.cfg -trace trace.json -behavior -json Fetch.tla
```

The two browser UV requests overlapped. Their resource times imply 0 → 1 → 2 → 1 → 0 pending calls. This is an allowed behavior (exit 0) and violates the single-flight rule (12). Replacing it with 0 → 1 → 3 must fail to match at all (20). Across 23 replays there were 17 accepted behaviors that violated the selected rule, five accepted controls and the one rejected impossible sequence. Partial observations constrain only the named fields. Action labels and hidden steps are reconstructed from the source and the controlled event order. The GPS model in particular uses the requested position as a proxy for the published reading because the fixture responses have the same values. Conformance checks consistency with that interpretation.

## UV classification

Save the following as `UVDomain.tla.ts` and run `npx --yes tla@0.0.24 UVDomain.tla.ts -noTE`. The extracted body is from `src/utils/uv.ts:28–34`. The forecast uses the separate copy at `src/services/OpenMeteoMapper.ts:90–96`, and `src/services/WeatherService.ts:284–290` has a third. The three bodies matched after whitespace normalization. The actual mapper was also replayed separately. The trace is initial 0 → observe 21 tenths → extreme. For the control, use the 13 multiples of ten from 0 to 120 in the input union. That search completed with 13 distinct states. The property is deliberately narrower than a complete risk scale. A second replay of the forecast mapper over every tenth from 0 through 12 produced 31 disagreements with its rounded display, in 2.1–2.9, 5.1–5.9, 7.1–7.9 and 10.1–10.4. See `src/utils/uv.ts:28` and `src/services/OpenMeteoMapper.ts:90,364–365`.

```ts
function calculateUVLevel(uvIndex: number): string {
  if (uvIndex >= 0 && uvIndex <= 2) return 'low';
  if (uvIndex >= 3 && uvIndex <= 5) return 'moderate';
  if (uvIndex >= 6 && uvIndex <= 7) return 'high';
  if (uvIndex >= 8 && uvIndex <= 10) return 'very-high';
  return 'extreme';
}
let tenths = 0;
export const observe = (value: 0 | 20 | 21 | 25 | 29 | 30 | 50 | 51 | 59 | 60 | 70 | 71 | 79 | 80 | 100 | 110 | 120) => { tenths = value; };
export const noExtremeBelowTen = () => tenths >= 100 || calculateUVLevel(tenths / 10) !== "extreme";
```

## Reapplication interval

Save the block as `Deadline.tla.ts`. It extracts the numeric portion of `src/services/SunscreenTrackerService.ts:36–94`. Inputs are scalars, the class constant is inlined as 120, and logging, reasoning strings and result packaging are omitted. The assumed upper bound follows [FDA consumer guidance](https://www.fda.gov/drugs/nonprescription-over-counter-drugs-consumer-information/sunscreen-how-help-protect-your-skin-sun). The application still needs to respect product instructions and earlier reapplication. A passing numerical bound is insufficient to validate the recommendation.

Run `npx --yes tla@0.0.24 Deadline.tla.ts -noTE`. The first counterexample is initial 120 → apply(0, 0, 0, false) → 180 minutes, exit 12. Restricting UV to 8, 10, 11 and 12 completes with six distinct states and exit 0. The actual service returned 120 results over the bound in 720 calls. The full grid and maxima are in [tests.json](../tests.json).

```ts
function minutes(uvIndex: number, humidity: number, cloudCover: number, isSwimming: boolean): number {
  let baseTime = 120;
  let uvAdjustment = 0;
  let humidityAdjustment = 0;
  let cloudAdjustment = 0;
  let swimmingAdjustment = 0;

  if (uvIndex >= 11) {
    uvAdjustment = -75;
  } else if (uvIndex >= 8) {
    uvAdjustment = -60;
  } else if (uvIndex >= 6) {
    uvAdjustment = -30;
  } else if (uvIndex >= 3) {
    uvAdjustment = 0;
  } else {
    uvAdjustment = 60;
  }

  if (humidity > 80) {
    humidityAdjustment = -30;
  } else if (humidity > 60) {
    humidityAdjustment = -15;
  }

  if (cloudCover > 75) {
    cloudAdjustment = 30;
  } else if (cloudCover > 50) {
    cloudAdjustment = 15;
  }

  if (isSwimming) {
    swimmingAdjustment = -60;
  }

  const totalMinutes = Math.max(
    30,
    baseTime + uvAdjustment + humidityAdjustment + cloudAdjustment + swimmingAdjustment
  );
  return Math.round(totalMinutes);
}
let due = 120;
export const apply = (uv: 0 | 2 | 3 | 5 | 6 | 7 | 8 | 10 | 11 | 12, rh: 0 | 60 | 61 | 80 | 81 | 100, cloud: 0 | 50 | 51 | 75 | 76 | 100, swim: boolean) => { due = minutes(uv, rh, cloud, swim); };
export const withinTwoHours = () => due <= 120;
```

## Refresh

`src/context/WeatherContext.tsx:60–103,172–244`

The location changes to B during the request for A. Its refresh timer expires while A is busy. A wins and there is no pending work. Chrome stored B but sent all four requests for A. When B arrived after A settled, Chrome fetched B.

| Predicate | Distinct states seen | Result or shortest trace from Init |
| --- | ---: | --- |
| `LatestOnIdle` | 10 | StartRefresh → MoveToB → SkipWhileBusy → FinishRefresh |
| `ValidPlace` | 11 | Pass within bounds |

```tla
---- MODULE Refresh ----
EXTENDS Naturals
\* WeatherContext lines 60-103, 172-244. One A request, one move to B, one 100 ms timer per location. Completion combines weather, UV, forecast.
VARIABLES place, pending, busy, shown
Init == place = 1 /\ pending = TRUE /\ busy = 0 /\ shown = 0
StartRefresh == /\ pending /\ busy = 0
    /\ busy' = place
    /\ pending' = FALSE
    /\ UNCHANGED <<place, shown>>
MoveToB == /\ place = 1
    /\ place' = 2
    /\ pending' = TRUE
    /\ UNCHANGED <<busy, shown>>
SkipWhileBusy == /\ pending /\ busy # 0
    /\ pending' = FALSE
    /\ UNCHANGED <<place, busy, shown>>
FinishRefresh == /\ busy # 0
    /\ shown' = busy
    /\ busy' = 0
    /\ UNCHANGED <<place, pending>>
Next == StartRefresh \/ MoveToB \/ SkipWhileBusy \/ FinishRefresh \/ UNCHANGED <<place, pending, busy, shown>>
LatestOnIdle == (busy = 0 /\ ~pending) => shown = place
ValidPlace == place \in 1..2 /\ busy \in 0..2 /\ shown \in 0..2
====
```

## Fetch

`src/services/WeatherService.ts:89–101,137–158 and src/context/WeatherContext.tsx:182–186`

Current weather returns while the standalone UV request is pending. The fresh cache is still empty, so the service starts another UV request. Chrome sent four calls on Home. Two had identical UV URLs. The alternative order can use a warm cache.

| Predicate | Distinct states seen | Result or shortest trace from Init |
| --- | ---: | --- |
| `SingleUvFlight` | 3 | RefreshAll → CurrentCompletes |
| `SuccessfulEventuallyCached` | 7 | Pass within bounds |

```tla
---- MODULE Fetch ----
EXTENDS Naturals
\* Cold refreshAll starts current and UV, WeatherService asks for UV after current. One coordinate, success only. Forecast independent.
VARIABLES cold, currentPending, uvPending, cached, requests
Init == cold = TRUE /\ currentPending = FALSE /\ uvPending = 0 /\ cached = FALSE /\ requests = 0
RefreshAll == /\ cold
    /\ cold' = FALSE
    /\ currentPending' = TRUE
    /\ uvPending' = 1
    /\ requests' = 1
    /\ UNCHANGED <<cached>>
CurrentCompletes == /\ currentPending
    /\ currentPending' = FALSE
    /\ requests' = (IF cached THEN requests ELSE requests + 1)
    /\ uvPending' = (IF cached THEN uvPending ELSE uvPending + 1)
    /\ UNCHANGED <<cold, cached>>
UvCompletes == /\ uvPending > 0
    /\ uvPending' = uvPending - 1
    /\ cached' = TRUE
    /\ UNCHANGED <<cold, currentPending, requests>>
Next == RefreshAll \/ CurrentCompletes \/ UvCompletes \/ UNCHANGED <<cold, currentPending, uvPending, cached, requests>>
SingleUvFlight == uvPending <= 1
SuccessfulEventuallyCached == (~cold /\ uvPending = 0) => cached
====
```

## Watch

`src/hooks/useLocation.ts:505–582`

The screen unmounts before the asynchronous subscription returns its handle. There is no handle for cleanup to remove. The hook checks for an existing handle only. With a simulated delayed adapter, unmount before resolution left one of one subscriptions unremoved. Starting the exposed operation again before resolution left one of two unremoved even after unmount. Normal single starts removed one of one. This shows a permitted schedule for one hook instance. The direct Chrome UV visit with permission granted recorded one subscription. No real-device overlap frequency was measured.

| Predicate | Distinct states seen | Result or shortest trace from Init |
| --- | ---: | --- |
| `NoOrphan` | 11 | BeginWatch → Unmount → ResolveWatch |
| `NoOverlap` | 15 | BeginWatch → BeginWatch → ResolveWatch → ResolveWatch |

```tla
---- MODULE Watch ----
EXTENDS Naturals
\* useLocation 505-582. At most two starts. The ref is set only upon resolution.
\* The single retained handle can remove only the last resolved subscription.
VARIABLES mounted, waiting, live, starts
Init == mounted = TRUE /\ waiting = 0 /\ live = 0 /\ starts = 0
BeginWatch == /\ mounted /\ live = 0 /\ starts < 2
    /\ waiting' = waiting + 1
    /\ starts' = starts + 1
    /\ UNCHANGED <<mounted, live>>
Unmount == /\ mounted
    /\ mounted' = FALSE
    /\ live' = (IF live > 0 THEN live - 1 ELSE 0)
    /\ UNCHANGED <<waiting, starts>>
ResolveWatch == /\ waiting > 0
    /\ waiting' = waiting - 1
    /\ live' = live + 1
    /\ UNCHANGED <<mounted, starts>>
RejectWatch == /\ waiting > 0
    /\ waiting' = waiting - 1
    /\ UNCHANGED <<mounted, live, starts>>
Next == BeginWatch \/ Unmount \/ ResolveWatch \/ RejectWatch \/ UNCHANGED <<mounted, waiting, live, starts>>
NoOrphan == ~mounted => live = 0
NoOverlap == live <= 1
====
```

## Timer

`src/services/OpenMeteoClient.ts:50–95`

A failed connection leaves an abort timer outstanding. A successful header response clears the timer before the body has finished. The real client with controlled fetch and timers retained a 10,000 ms timeout alongside its 1,000 ms retry delay after rejection. A response waiting for its JSON body had no timer. Resolving the body returned the supplied 19°C. Recoverable failures may be retried up to three times after the first attempt. A body stall is not bounded by the 10 s header timeout.

| Predicate | Distinct states seen | Result or shortest trace from Init |
| --- | ---: | --- |
| `NoSettledTimer` | 4 | Begin → ConnectionFails |
| `DeadlineCoversBody` | 3 | Begin → Headers |

```tla
---- MODULE Timer ----
EXTENDS Naturals
\* OpenMeteoClient makeRequest, one attempt. Headers may be delivered before the body. A rejected fetch bypasses clearTimeout.
VARIABLES step, timer
Init == step = 0 /\ timer = FALSE
Begin == /\ step = 0
    /\ step' = 1
    /\ timer' = TRUE
Headers == /\ step = 1
    /\ step' = 2
    /\ timer' = FALSE
Payload == /\ step = 2
    /\ step' = 3
    /\ UNCHANGED <<timer>>
ConnectionFails == /\ step = 1
    /\ step' = 4
    /\ UNCHANGED <<timer>>
TimeoutFires == /\ timer
    /\ timer' = FALSE
    /\ step' = 4
Next == Begin \/ Headers \/ Payload \/ ConnectionFails \/ TimeoutFires \/ UNCHANGED <<step, timer>>
NoSettledTimer == step = 4 => ~timer
DeadlineCoversBody == step = 2 => timer
====
```

## Reminder

`src/context/SunscreenContext.tsx:144–182,204–254`

The state effect and the post-save path can both finish cancelling before either new reminder has been enqueued. Each then adds one. The model counts requests accepted without OS deduplication. A provider replay with delayed storage and a controlled notification adapter left two identical deadlines in the interleaved case and one in the sequential case. An unrelated schedule disappeared in both. Verify actual pending identifiers on device.

| Predicate | Distinct states seen | Result or shortest trace from Init |
| --- | ---: | --- |
| `OneReminder` | 12 | Apply → EffectCancels → SaveThenCancel → ScheduleFromEffect → ScheduleAfterSave |
| `OtherUnaffected` | 3 | Apply → EffectCancels |
| `CompletionSchedules` | 13 | Pass within bounds |

```tla
---- MODULE Reminder ----
EXTENDS Naturals
\* SunscreenContext 144-182, 204-254. Single application. Effect and post-persist continuation each cancel then enqueue. No OS deduplication assumed.
VARIABLES applied, effect, write, alerts, other
Init == applied = FALSE /\ effect = 0 /\ write = 0 /\ alerts = 0 /\ other = TRUE
Apply == /\ ~applied
    /\ applied' = TRUE
    /\ effect' = 1
    /\ write' = 1
    /\ UNCHANGED <<alerts, other>>
EffectCancels == /\ effect = 1
    /\ effect' = 2
    /\ alerts' = 0
    /\ other' = FALSE
    /\ UNCHANGED <<applied, write>>
SaveThenCancel == /\ write = 1
    /\ write' = 2
    /\ alerts' = 0
    /\ other' = FALSE
    /\ UNCHANGED <<applied, effect>>
ScheduleFromEffect == /\ effect = 2
    /\ effect' = 3
    /\ alerts' = alerts + 1
    /\ UNCHANGED <<other>>
    /\ UNCHANGED <<applied, write>>
ScheduleAfterSave == /\ write = 2
    /\ write' = 3
    /\ alerts' = alerts + 1
    /\ UNCHANGED <<other>>
    /\ UNCHANGED <<applied, effect>>
Next == Apply \/ EffectCancels \/ SaveThenCancel \/ ScheduleFromEffect \/ ScheduleAfterSave \/ UNCHANGED <<applied, effect, write, alerts, other>>
OtherUnaffected == other
OneReminder == alerts <= 1
CompletionSchedules == (effect = 3 /\ write = 3) => alerts >= 1
====
```

## Presentation

`app/(tabs)/index.tsx:65–67,200–230,353–496 and src/theme/animations.ts:189–210`

The forecast finishes after the entrance effect. The next render allocates fresh opacity values at zero. The dependencies of the entrance effects stay unchanged. The UV and forecast targets had effective opacity zero before clicks at both widths. Page text alone still reported the content.

| Predicate | Distinct states seen | Result or shortest trace from Init |
| --- | ---: | --- |
| `VisibleAfterEntrance` | 5 | WeatherAndUv → Enter → ForecastOnly |

```tla
---- MODULE Presentation ----
EXTENDS Naturals
\* HomeScreen 65-67, 200-230, 353-496. Forecast update creates new opacity values without changing animation dependencies. Reduce Motion held constant.
VARIABLES loaded, shown, forecast, animationDone
Init == loaded = FALSE /\ shown = FALSE /\ forecast = FALSE /\ animationDone = FALSE
WeatherAndUv == /\ ~loaded
    /\ loaded' = TRUE
    /\ UNCHANGED <<shown, forecast, animationDone>>
Enter == /\ loaded /\ ~animationDone
    /\ shown' = TRUE
    /\ animationDone' = TRUE
    /\ UNCHANGED <<loaded, forecast>>
ForecastOnly == /\ loaded /\ ~forecast
    /\ forecast' = TRUE
    /\ shown' = FALSE
    /\ UNCHANGED <<loaded, animationDone>>
Next == WeatherAndUv \/ Enter \/ ForecastOnly \/ UNCHANGED <<loaded, shown, forecast, animationDone>>
VisibleAfterEntrance == (loaded /\ animationDone) => shown
====
```

## Preferences

`src/context/SettingsContext.tsx:76–95`

The updater runs after the local save check. The UI changes but no write is requested. Conditional on React scheduling. The measured Fahrenheit click did persist in Chrome. The React 19.1 test renderer showed Fahrenheit and Portuguese after edits but made zero storage writes, both with grouped and separate updates. Resetting preferences through the same storage adapter wrote the defaults. The results depend on the renderer and schedule.

| Predicate | Distinct states seen | Result or shortest trace from Init |
| --- | ---: | --- |
| `AppliedMeansSaved` | 4 | DeferUpdater → ReactCommits |

```tla
---- MODULE Preferences ----
EXTENDS Naturals
\* SettingsContext 76-95. React may run updater after dispatch has returned. Model one UI action. Storage succeeds if actually invoked.
VARIABLES edited, queued, saved, screen
Init == edited = FALSE /\ queued = FALSE /\ saved = FALSE /\ screen = FALSE
Eager == /\ ~edited
    /\ edited' = TRUE
    /\ screen' = TRUE
    /\ saved' = TRUE
    /\ UNCHANGED <<queued>>
DeferUpdater == /\ ~edited
    /\ edited' = TRUE
    /\ queued' = TRUE
    /\ UNCHANGED <<saved, screen>>
ReactCommits == /\ queued
    /\ queued' = FALSE
    /\ screen' = TRUE
    /\ UNCHANGED <<edited, saved>>
Next == Eager \/ DeferUpdater \/ ReactCommits \/ UNCHANGED <<edited, queued, saved, screen>>
AppliedMeansSaved == (edited /\ ~queued) => screen = saved
====
```

## Alerts

`src/context/WeatherContext.tsx:246–259 and src/services/AlertRuleEngine.ts:117–143,197–204,453–496`

With an available forecast of 80% rain and weather containing UV 11, the rule context lacks UV and sets rain probability to zero. A provider replay loaded forecast, UV and weather in that order. The engine received weather alone, produced no UV value and returned rain probability zero. Passing UV explicitly returned 11. The model encodes an absent UV input as zero for the threshold check. It assumes both inputs have arrived before evaluation, enabled defaults and no cooldown. It makes no claim about OS delivery.

| Predicate | Distinct states seen | Result or shortest trace from Init |
| --- | ---: | --- |
| `UvAvailableToRules` | 5 | ReceiveForecast → ReceiveWeather → EvaluateWeather |
| `RainAvailableToRules` | 5 | ReceiveForecast → ReceiveWeather → EvaluateWeather |

```tla
---- MODULE Alerts ----
EXTENDS Naturals
\* WeatherContext 246-259, AlertRuleEngine 117-143,197-204,453-496. Enabled alerts, no cooldown. Inspect the input to the predicates, not OS delivery.
VARIABLES available, forecast, reported, ran, ruleUv, ruleRain
Init == available = FALSE /\ forecast = 0 /\ reported = 0 /\ ran = FALSE /\ ruleUv = 0 /\ ruleRain = 0
ReceiveForecast == /\ forecast = 0
    /\ forecast' = 80
    /\ UNCHANGED <<available, reported, ran, ruleUv, ruleRain>>
ReceiveWeather == /\ ~available
    /\ available' = TRUE
    /\ reported' = 11
    /\ UNCHANGED <<forecast, ran, ruleUv, ruleRain>>
EvaluateWeather == /\ available /\ ~ran /\ forecast = 80
    /\ ran' = TRUE
    /\ ruleUv' = 0
    /\ ruleRain' = 0
    /\ UNCHANGED <<available, forecast, reported>>
Next == ReceiveForecast \/ ReceiveWeather \/ EvaluateWeather \/ UNCHANGED <<available, forecast, reported, ran, ruleUv, ruleRain>>
UvAvailableToRules == (ran /\ reported >= 8) => ruleUv = reported
RainAvailableToRules == (ran /\ forecast >= 70) => ruleRain = forecast
====
```

## Sources

`src/services/WeatherService.ts:137–174,420–454, src/services/OpenMeteoMapper.ts:139–193 and src/hooks/useUVIndex.ts:27–39`

An offline response without cache becomes UV 6. An absent current row becomes UV 0. Each object can enter the same personalization path as observed data. Real service and hook replays gave the same SPF 30 and four recommendations for synthetic and measured UV 6. An empty series and a genuine zero both produced SPF 20 and one recommendation for the medium skin preference. Requiring provenance before personalization is a proposed product safeguard. The repo requires offline fallback. Preserve an explicitly labeled fallback.

| Predicate | Distinct states seen | Result or shortest trace from Init |
| --- | ---: | --- |
| `NoSyntheticAdvice` | 6 | OfflineFallback → Personalize |
| `MissingIsNotAReading` | 7 | MissingRow → Personalize |

```tla
---- MODULE Sources ----
EXTENDS Naturals
\* WeatherService 137-174,420-454, OpenMeteoMapper 139-193, useUVIndex 27-39. No cache, one reading. Current-hour row absent, valid or unreachable.
VARIABLES kind, value, offered
Init == kind = 0 /\ value = 0 /\ offered = FALSE
Observed == /\ kind = 0
    /\ kind' = 1
    /\ value' = 6
    /\ UNCHANGED <<offered>>
OfflineFallback == /\ kind = 0
    /\ kind' = 2
    /\ value' = 6
    /\ UNCHANGED <<offered>>
MissingRow == /\ kind = 0
    /\ kind' = 3
    /\ value' = 0
    /\ UNCHANGED <<offered>>
Personalize == /\ kind # 0 /\ ~offered
    /\ offered' = TRUE
    /\ UNCHANGED <<kind, value>>
Next == Observed \/ OfflineFallback \/ MissingRow \/ Personalize \/ UNCHANGED <<kind, value, offered>>
NoSyntheticAdvice == offered => kind # 2
MissingIsNotAReading == offered => kind # 3
====
```

## Startup

`src/context/MessagesContext.tsx:78–147`

The critical message service must succeed before initial data loading starts. Both checks pass in this reduced model. It abstracts timeout and critical service rejection into one failure. It does not prove eventual startup.

| Predicate | Distinct states seen | Result or shortest trace from Init |
| --- | ---: | --- |
| `CoreBeforeData` | 6 | Pass within bounds |
| `FailureNotReady` | 6 | Pass within bounds |

```tla
---- MODULE Startup ----
EXTENDS Naturals
\* MessagesContext 78-147. All settled abstracted as core success or failure. Empty, ready, error. No liveness assumption on native bridge.
VARIABLES stage, coreReady, dataStarted
Init == stage = 0 /\ coreReady = FALSE /\ dataStarted = FALSE
BeginInit == /\ stage = 0
    /\ stage' = 1
    /\ UNCHANGED <<coreReady, dataStarted>>
CriticalFailed == /\ stage = 1
    /\ stage' = 4
    /\ UNCHANGED <<coreReady, dataStarted>>
CriticalReady == /\ stage = 1
    /\ stage' = 2
    /\ coreReady' = TRUE
    /\ UNCHANGED <<dataStarted>>
StartLoading == /\ stage = 2
    /\ stage' = 3
    /\ dataStarted' = TRUE
    /\ UNCHANGED <<coreReady>>
FinishLoading == /\ stage = 3
    /\ stage' = 5
    /\ UNCHANGED <<coreReady, dataStarted>>
Next == BeginInit \/ CriticalFailed \/ CriticalReady \/ StartLoading \/ FinishLoading \/ UNCHANGED <<stage, coreReady, dataStarted>>
CoreBeforeData == dataStarted => coreReady
FailureNotReady == stage = 4 => ~dataStarted
====
```

## FixOrder

`src/hooks/useLocation.ts:162–204,535–549`

The address lookup for B completes before A. A resolves last and is applied over B. Distinct from the weather-request race. With delayed geocoder promises and two significant positions, the hook committed and stored B then A. The control resolving the promises in order committed and stored A then B.

| Predicate | Distinct states seen | Result or shortest trace from Init |
| --- | ---: | --- |
| `LatestFixWins` | 8 | WatchA → WatchB → GeocodedB → GeocodedA |

```tla
---- MODULE FixOrder ----
EXTENDS Naturals
\* useLocation 162-204, 535-549. Two significant positions, neither has details. Geocoding finishes independently. No UI actions afterward.
VARIABLES newest, a, b, chosen
Init == newest = 0 /\ a = FALSE /\ b = FALSE /\ chosen = 0
WatchA == /\ newest = 0
    /\ newest' = 1
    /\ a' = TRUE
    /\ UNCHANGED <<b, chosen>>
WatchB == /\ newest = 1
    /\ newest' = 2
    /\ b' = TRUE
    /\ UNCHANGED <<a, chosen>>
GeocodedA == /\ a
    /\ a' = FALSE
    /\ chosen' = 1
    /\ UNCHANGED <<newest, b>>
GeocodedB == /\ b
    /\ b' = FALSE
    /\ chosen' = 2
    /\ UNCHANGED <<newest, a>>
Next == WatchA \/ WatchB \/ GeocodedA \/ GeocodedB \/ UNCHANGED <<newest, a, b, chosen>>
LatestFixWins == (~a /\ ~b) => chosen = newest
====
```

## Units

`app/(tabs)/index.tsx:363–375, app/(tabs)/(home)/weather.tsx:306–310 and src/components/weather/TemperatureDisplay.tsx:89–110`

A reading of 20 °C keeps the raw number when the preference switches to °F. The expected value is 68 °F. Chrome persisted Fahrenheit and showed converted forecasts while the main text retained 20°.

| Predicate | Distinct states seen | Result or shortest trace from Init |
| --- | ---: | --- |
| `ConvertedLabel` | 2 | ChooseFahrenheit |

```tla
---- MODULE Units ----
EXTENDS Naturals
\* HomeScreen and WeatherDetailScreen pass raw current.temperature plus preference to TemperatureDisplay. 20 C, one user toggle. Model a successful settings update.
VARIABLES fahrenheit, label
Init == fahrenheit = FALSE /\ label = 20
ChooseFahrenheit == /\ ~fahrenheit
    /\ fahrenheit' = TRUE
    /\ label' = 20
ChooseCelsius == /\ fahrenheit
    /\ fahrenheit' = FALSE
    /\ label' = 20
Next == ChooseFahrenheit \/ ChooseCelsius \/ UNCHANGED <<fahrenheit, label>>
ConvertedLabel == fahrenheit => label = 68
====
```

## AutoLocate

`src/hooks/useLocation.ts:385–397,483–487,585–598`

Permission is granted, acquisition fails, no saved or last-known position exists and the loading flag clears. The automatic effect becomes eligible immediately. In Chrome, five synthetic failures 70 ms apart prompted a sixth attempt within 362 ms. The fixture withheld the sixth response to bound the experiment.

| Predicate | Distinct states seen | Result or shortest trace from Init |
| --- | ---: | --- |
| `NoImmediateReentry` | 5 | Request → GpsFails → Request |

```tla
---- MODULE AutoLocate ----
EXTENDS Naturals
\* useLocation 385-397, 483-487, 585-598. Granted, no previous fix. Separate renders for await and finally, no user retry/change of permissions. Two attempts suffice.
VARIABLES asking, attempts, fixed, failed
Init == asking = FALSE /\ attempts = 0 /\ fixed = FALSE /\ failed = FALSE
Request == /\ ~asking /\ ~fixed /\ attempts < 2
    /\ asking' = TRUE
    /\ attempts' = attempts + 1
    /\ UNCHANGED <<fixed, failed>>
GpsFails == /\ asking
    /\ asking' = FALSE
    /\ failed' = TRUE
    /\ UNCHANGED <<attempts, fixed>>
GpsWorks == /\ asking
    /\ asking' = FALSE
    /\ fixed' = TRUE
    /\ UNCHANGED <<attempts, failed>>
Next == Request \/ GpsFails \/ GpsWorks \/ UNCHANGED <<asking, attempts, fixed, failed>>
NoImmediateReentry == failed => attempts <= 1
====
```
