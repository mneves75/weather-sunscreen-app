# Weather Sunscreen engineering reference

Start with [AGENTS.md](../../AGENTS.md). The local Expo SDK 54 material is historical. Check the installed SDK 58 package types when a signature differs.

## State ownership

| Owner | Responsibilities | Key invariant |
| --- | --- | --- |
| `src/hooks/useLocation.ts` | Restore a place, check foreground permission, acquire once, observe movement and pause on background | Reject obsolete fixes. Remove late subscriptions. A 150 m threshold suppresses duplicate stationary requests. |
| `src/context/WeatherContext.tsx` | Refresh on entry, resume, manual request or expiry | Reusing a response preserves its original timestamp. A pending request cannot extend the five-minute UV or one-hour conditions window. |
| `src/services/WeatherService.ts` | Coalesce requests by key, cancel a displaced flight, retain one immutable snapshot | A failed refresh invalidates live UV. Timer taps and queued alerts check age against the current clock. |
| `src/services/OpenMeteoMapper.ts` | Match the observation's local date and hour before classification | Join today by date, preserve independently available fields and select future dates separately. Missing UV differs from measured zero. |
| `src/context/SettingsContext.tsx` | Restore, validate, queue edits, persist and publish | A failed read blocks writes and personalized SPF until retry. A failed write preserves the saved preference. |
| `src/context/MessagesContext.tsx` | Restore, evaluate enabled rules, reconcile badges and serialize edits | Preserve rule identity, language, cooldown and unread counts. Bound the inbox to 500 messages. |
| `src/context/SunscreenContext.tsx` | Restore the absolute deadline, retry failed reads, reconcile armed and due states | While either saved record is unread, leave scheduled reminders untouched. Reconcile only the owned ID and recognized legacy notifications. |

The [model inventory](../../plans/verification.md) explains the original violations. Revised models live in [verification](../../verification). The checker extracts numeric classification and scheduling logic from TypeScript. Other transition systems are executable specifications. Verify their correspondence to real providers and devices when changing behavior.

## Interface

Use the layout and route groups under [app](../../app). The visible tabs are Home, Messages and Settings. Home links to UV, weather and forecast. Message detail accepts a local ID. The information modal links to the weather source, policy and sun guidance. Keep route names stable for deep links.

- Keep saved timers visible offline. Require live UV to apply or reapply. A valid zero is sufficient. Store one session-only Undo snapshot and consume it only on a successful change. Retire the 1.2.3 reminder ID and exact older notification copies. Keep unrelated alerts intact.
- Expo 58 generates a scene delegate that starts React Native and forwards incoming URLs. Do not inject the separate SDK 54 delegate. Check both launch paths in [iOS acceptance](../ios-release.md).
- Use theme tokens, `StyleSheet.create`, 48 dp press targets and tabular numbers for changing data. Verify translated and enlarged text. Preserve reduced motion and transparency settings.
- Use public per-icon exports. Keep images at known dimensions. Compare mobile and desktop production renders under throttling.
- Follow the [Expo static rendering contract](https://docs.expo.dev/router/web/static-rendering/) in the HTML shell. Every cold page needs its bootstrap scripts, CSS and metadata.

## Determinism and privacy

Time, coordinates, category boundaries, units, data retention, reminders and permissions require reproducible decisions. The seven alerts and settings labels are finite localized strings. A model would add network latency and another recipient of location or health-related data. No current user flow needs generated text. Drafting free-form support copy outside the runtime could benefit from human-reviewed model assistance.

Never embed provider secrets or print coordinates in diagnostics. The optional diagnostics buffer stays in memory. Compare the [privacy notice](../../assets/app_store/common/privacy-policy.md) against actual traffic and permission use before each release.

## Verification

See [HOWTO.md](../../HOWTO.md) for binary acceptance, [progress.md](../../progress.md) for measured limits and [tests.json](../../tests.json) for machine-readable status. Preserve original observations alongside the exact revision and test inputs. A known failure must still fail when introduced deliberately.
