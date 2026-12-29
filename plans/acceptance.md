# Verifying the 1.4 candidate

The [before-state](verification.md) has 19 counterexamples. Marcus approved the implementation after seeing those traces. The original observations describe commit `896b3c8`. Use [tests.json](../tests.json) for the current checks and the limitations of each comparison.

## What would falsify the corrections

| Observation | Expected result | Evidence that would invalidate it |
| --- | --- | --- |
| Change location to B while A is pending, then return A last | B stays visible and its forecast is the one rendered | A response or a label-only update causes another request for B, or A becomes visible |
| Request weather from three consumers for the same place | One in-flight request and one immutable shared tree | Multiple calls, mutation through a reader or a result for the wrong coordinates |
| Return a valid zero UV, then a null reading | Zero has a category. Null has no personalized recommendation | Null becomes a numerical reading or combines with the next full hour |
| Return adjacent dates with conflicting observations at noon | Group observations by the provider's day and hour | Yesterday's sample changes today's humidity or temperature |
| Lose connectivity before restart | Persisted timer remains accessible and clearable | Expiry is reset, hidden or presented as a safe exposure duration |
| Reapply while a save is pending | A successful save precedes the scheduled alert | Duplicate scheduled IDs, unrelated cancellation or a failed write made visible |
| Reopen a page without cached scripts | Visible, interactive content and a measured first paint | An HTTP 200 response with no bootstrap asset, invisible links or missing text |
| Return delayed data after a navigation | Stable controls with the right units in both locales | A press target moves unexpectedly or a primary value retains the old unit |

The 720-case reminder grid crosses UV 0, 2, 3, 5, 6, 7, 8, 10, 11 and 12 with six humidity values, six cloud-cover values and both swimming modes. The observed range fell to 30–120 minutes, with a maximum of 40 in swimming mode. All 720 saved deadlines round-tripped. These checks test prompt policy. They cannot establish sunscreen efficacy.

## Expiry negative control

In a disposable copy of [Reminder.tla](../verification/Reminder.tla), change the assignment in `Expire` from `fired' = TRUE` to `fired' = FALSE`. Use the same three invariants as the model runner. The mutation discards the alert at expiry without marking it fired.

1. Start with permission granted, no clear request and zero alerts.
2. Apply and persist the first timer. Apply and persist a replacement.
3. Cancel the owned ID and finish scheduling the first request.
4. Cancel the owned ID and finish scheduling the replacement.
5. Expire the alert. The mutated model now has zero alerts pending and none fired.

TLA-ts and Everystate each exited 12 on `CompletionSchedules` at state 10 after generating 119 states and finding 53 distinct states. This is a deliberately seeded failure. The independent React provider test advances all 120 foreground ticks and verifies that no cancellation is issued by the expiry tick. Actual OS delivery still requires a device check.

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
