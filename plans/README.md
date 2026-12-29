# Implementation order for Weather Sunscreen

Prepared at `896b3c8` on 29 December 2026. Marcus approved implementation after seeing the [traces](verification.md). Read the [candidate checks and negative controls](acceptance.md) and [status record](../tests.json) alongside the historical plans.

These four plans prioritize observable failures. Compare the saved location, recorded requests, exact values returned by the mapper, drawn controls and pending notification list. A faster response is useful only when they agree.

| Order | Scope and verification | Status | Effort | Prerequisite |
| --- | --- | --- | --- | --- |
| 1 | [Restore a reproducible baseline and map regressions](001-baseline.md) | Baseline recorded | Medium | Approval received |
| 2 | [Correct readings and reminders](002-readings.md) | Implementation and property checks | Medium | Reproducible install and failing replays |
| 3 | [Make the newest position win and cut transfer](003-refresh.md) | Implementation and matched wire checks | Medium | Data contract in step 2 |
| 4 | [Restore visible, stable screens and verify release](004-interface.md) | Browser and device acceptance | Large | Reliable state transitions and fixtures |

For each change, fetch origin and check the relevant paths with `git diff 896b3c8..HEAD -- <paths>`. Reconcile any drift before reusing the line numbers. Use conventional commits on the working branch and submit a reviewable change for each verified unit. Keep the performance inputs and the failure controls fixed. Record the measured result, including rejections. The [hillclimb workflow](https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/playbooks/hillclimb.md) requires a green regression check before accepting a change.

## Findings in the baseline

Priority here reflects user impact and confidence. Implementation order above also accounts for dependencies. Effort and change risk are engineering estimates. Each item predates this work.

| Finding and source | Impact | Change risk | Confidence and disproof |
| --- | --- | --- | --- |
| Reminders over 120 minutes in `src/services/SunscreenTrackerService.ts:28–99` | Advice can delay reapplication | Medium, existing timers | Direct calculation. Recheck all 720 combinations and compare actual scheduled times. |
| Rounded UV and false zeroes in `src/services/OpenMeteoMapper.ts:119–124,364–365` | Wrong risk or observation | Medium, display and alerts | Direct replay. Check decimal boundaries and genuine zero separately. |
| Data arriving after entrance in `app/(tabs)/index.tsx:65–67,200–231` | Invisible controls accept taps | Low, animation lifetime | Chrome replay. Hold data fixed and reverse arrival order. |
| Lost update in `src/context/WeatherContext.tsx:173–199` | Forecast can refer to the previous location | High, concurrent requests | Chrome replay. Both arrival orders must end at B. |
| Duplicate UV in `src/services/WeatherService.ts:89–101,137–158` | Extra transfer and battery use is plausible. Energy is unmeasured. | Medium, cache and partial failures | Identical URLs on Home. Compare request count and complete mapped output. |
| Competing reminders in `src/context/SunscreenContext.tsx:144–182,204–254` | Duplicate reminder possible and unrelated schedules removed | High, OS interaction | Two schedules in a provider replay. Verify pending identifiers after a delayed write on device. |
| Clean install and type failures in `package-lock.json` and [compiler output](../tests.json) | New installations and CI fail | High, JS and native dependencies | Command exits 1 and 2. Recheck on a clean runner with pinned tools. |

## State and ownership map

Each row names a behavior to own. Only the subset with concrete model blocks has been model checked. The remaining invariants are review and verification targets.

| Owner in current source | States and events | Required invariant |
| --- | --- | --- |
| `app/_layout.tsx`, `src/theme/AppProviders.tsx` | Start → fonts pending → navigation ready or error boundary → retry | Essential content remains usable when an optional font or module fails. |
| `src/i18n/index.ts`, `src/theme/theme.tsx`, `SettingsContext` | Defaults → restoring → ready → edit → persist or recover | A late read cannot undo a later edit. Locale, units and displayed values agree after restart. Static rendering does not access browser storage. |
| `useLocation` | Unknown permission → granted or denied → restoring, acquiring or unavailable → fix → watching → cleanup | One active watcher, no late token leak, bounded retries, no older geocode overtaking the newest position. |
| `WeatherContext` | No location → refresh queued → in flight → ready, partial, stale or unavailable → refresh | Only the newest request can publish a snapshot or trigger rules. Coordinates and timezone belong to that snapshot. |
| `OpenMeteoClient`, `WeatherService` | Empty, fresh or expired cache → request → headers → body → success, retry, abort or fallback | Single flight per key. One finite deadline includes the body. A stale fallback belongs to the same position and exposes its age. |
| `OpenMeteoMapper`, `useForecast`, `useDaylight`, `useUVIndex` | Raw data → validate → group by local date → classify → format | Missing, zero and synthetic values remain distinct. Every label corresponds to its displayed value and civil day. |
| `SunscreenContext`, `SunscreenTracker` | Restore → idle → applying → active → due → reapply or clear | Persist the deadline. Resume from wall time. One reminder owns its identifier. Clearing it leaves unrelated schedules intact. |
| `NotificationService` | Permission unknown → denied or granted → register, listen, schedule, receive or cancel → dispose | Permission controls effects. Release listeners and reconcile schedules on reload. Push auto-registration is disabled by default. |
| `AlertRuleEngine` | Load defaults or stored rules → eligible → evaluate → triggered → cooldown → eligible | Evaluate matched data once with consent. No synthetic observations or missing-field alerts. |
| `MessageService`, `MessagesContext` | Cold → initializing → ready or error → foreground refresh → mutation → saved or failed | Wait for core initialization. Unread count, badge, filtered results and stored messages agree. The default insertion cap is 500. |
| Message list and details | Browse → filter, select or open → mark, confirm, cancel or return | Selection refers only to live IDs. Opening a notification does not silently discard the destination. |
| Home, Weather, UV, Forecast, Settings | Mount → loading, empty, failure or ready → navigate, refresh or return | Hook order is stable. Late responses leave completed entrances visible. Direct links recover independently. |
| Glass, motion and reusable controls | Capable, reduced transparency, reduced motion, inactive, animating or settled | A disabled animation reaches its final visible value. List recycling, backgrounding or unmount leaves no retained animation work. |
| `AIService`, `TranslationService` | Disabled or configured → local translation, cached result or opt-in generation → response or fallback | No unrequested inference. No invented data in calculations. Cap any cache if this integration becomes reachable. |
| Logger, diagnostics and profiling | Disabled → opted in → record → evict oldest or clear | Production diagnostics retain up to 100 warn/error entries only when enabled. Avoid logging sensitive location and message content. |
| Marketing page | Script and image load → reveal → follow anchor or external link | Core content is visible even if the icon CDN fails. Verify store destinations and all legal documents. |

## Decisions and rejected shortcuts

- Preserve the ten returned days during optimization. The seven-day title and ten-day data disagree. Cutting rows would change the behavior under measurement.
- The measured production scope is 23,952 physical lines across 134 application files. Removing half would mean 11,976 lines. Deleting local references, generated reports or tests would not reduce this denominator. Require consumer and behavior evidence before removal.
- Prefer a few explicit state owners and discriminated unions. A separate state-machine framework for every toggle adds work without addressing the observed races.
- Keep numerical, timing, permission and provenance decisions deterministic. Local language files already cover the finite weather vocabulary. A model could help author free-form translations offline for human review. No observed user flow justifies paying for inference on startup. The source map attributes 248,554 generated bytes to `ai` and `@ai-sdk/*`, excluding Zod. That is neither compressed transfer nor a guaranteed saving.
- A passing export, HTTP 200, and matching text each failed to detect real problems. Require valid data, current position, visible controls, working interactions and clean startup logs.

## Where language models could help

The five generation entry points at `src/services/AIService.ts:94–304` cover recommendations, notification copy, insight, translation and activity suggestions. The service barrel exports the singleton at `src/services/index.ts:5`. `MessageService.ts:20` imports translation without calling it. Searching production consumers found no call to `translateIfNeeded`. The unbounded translation map at `TranslationService.ts:22,81` is a dormant retention risk. The browser run provided no evidence of inference on a user action.

- **Open-ended language.** If editorial demand justifies it, compare drafting localized explanations and activity descriptions offline with maintaining more templates. Hide the source from bilingual reviewers. Count factual changes, missing placeholders, review time and rejected drafts. Reject numerical changes or invented guidance. Ship approved strings locally.
- **Runtime decisions.** Measurements, risk bands, units, location consent, reminders and notification delivery require repeatable behavior offline. No evaluated use case justifies a network round trip. First measure the effect of isolating unused generation imports. Defer any runtime model until a defined task wins a blind comparison against local content on correctness, latency, cost and data minimization.

| Candidate | Recommendation | Evidence needed to reverse it |
| --- | --- | --- |
| Sunscreen recommendation and SPF | Keep explicit, reviewed rules. Retire the unused parallel text recommendation path after verifying consumer coverage. | Documented clinical basis and stable output on all supported inputs. |
| Notification text | Keep eligibility and scheduling local. Compare assisted drafting of new templates offline. | A blind language review finds a gain without changing risk, units or timing. |
| Weather insight | Start with localized summaries of validated readings. Avoid a runtime call on Home. | Real users understand free-form summaries better and no unsupported observation enters the text. |
| Translation | Prefer existing locale resources for existing keys. For genuinely open-ended text, evaluate structured outputs and human-reviewed terminology. | Corpus tests show reliable placeholders and fewer corrections at a tolerable cost. |
| Activity suggestions | This is the strongest candidate for creative generation if introduced as an explicit request. Keep numeric weather limits outside the generated text. | Validate user demand, response time, cost and relevance before a production integration. |

The current initializer at `src/services/AIService.ts:64–76` depends on a [client-readable configuration path](https://docs.expo.dev/guides/environment-variables/) and a pinned model. Keep provider credentials out of the app and verify model availability before any integration. The translation parser at lines 543–565 is coupled to text formatting. Isolate or remove unused paths first. Do not connect a new service in this performance pass.

In five years the provider, SDK and preferred rendering APIs may differ. Retain the input and expected observation for location races, local midnight, offline data, timer limits and late layout changes. Revalidate the health guidance, store identifiers and device behavior before reusing today's thresholds or timings.
