# Weather Sunscreen 1.4 review follow-up

The independent requirements review used the range `896b3c8..de269af`. It preceded the changes below. This record separates the original observations from subsequent engineering checks. The initial review did not approve the later code or a release.

## Findings with a user-visible consequence

| Finding | Correction and evidence |
| --- | --- |
| Notification opt-in could be hard to find | The tracker links directly to Settings on supported devices. No notification permission is requested until the user opts in. |
| At expiry the foreground tick could cancel its own scheduled notification | Keep the deadline independent of the displayed countdown. The foreground provider test and the [expiry control](../../plans/acceptance.md) cover the transition. Delivery needs OS evidence. |
| Offline startup hid the saved timer | Keep the tracker available on Home and UV with location denied or the network unavailable. The final integration preserves existing timers and requires a current reading for new entries. |
| Saved location followed by the first stationary fix could duplicate the request | Keep the previous location within 150 m. Defer alert evaluation while acquiring the actual fix. The provider harness replays both a stationary return and a newer location. |
| Incomplete provider data could discard a valid temperature | Keep valid current data when optional measurements are missing. Withhold reading-specific guidance without a live UV value. |
| Header localization, hydration and forecast selection disagreed | Restore preferences before showing localized screens, use the detail title key and start the hourly strip at the observation hour. |
| Risk of altering the reminder interval and personal advice | Retain earlier humidity prompts. Limit the interval to 120 minutes, or 40 for swimming. The recommendation floor of SPF 30 follows the [AAD guidance](https://www.aad.org/public/everyday-care/sun-protection/shade-clothing-sunscreen/how-to-select-sunscreen). No time interval predicts safe exposure. |
| Incomplete coverage for notification replacement and inbox state | Replay edits during initialization, read counts, idempotent rules, stale data and scoped cancellation. On upgrade match only known legacy reminder text. |
| Filters retained hidden selections, invalid inbox storage blocked loading and badges could persist | Reset selection on filter changes, validate saved records and clear the badge when notifications are disabled. Preserve malformed data on read. |
| Development gallery and native feedback | Production gallery links return to Home. Native feedback follows a successful timer save. The new Messages tab exposes the inbox, severity filters and unread count. |
| Changed Android identity | The build uses `com.mneves.weather_sunscreen_app`. Existing Play listing ownership has not been established. Do not submit this package as an update without that evidence. |

## Second review

The second reviewer compared `896b3c8..d4e9aa4` by inspection. The findings were reproduced on the later application at `0600628`, then addressed in `0a2def5`. The reviewer did not examine those fixes. The second run used the implementation model, so it adds no independent cross-model approval of the new revision.

| Reproduction | Expected behavior after the fix |
| --- | --- |
| Resume with an expired reading, delay the network and apply | Keep the existing reminder. The tap checks the clock even before the first foreground render |
| Omit a daily low, then omit the entire local day | Retain independent current fields. Keep the first future day in the preview. Do not raise tomorrow's rain alert |
| Reject either settings or timer reads on restart | Leave scheduled reminders alone until retry succeeds. Preserve the deadline and pause profile-based SPF if settings failed |
| Restore flat coordinates with location denied | Show the saved position and offer system settings on native platforms |

The [acceptance guide](../../plans/acceptance.md) describes how to reproduce these cases. The public website, App Privacy answers and physical-device checks remain separate release gates.

## Boundaries

The new teal visual system and direct Messages tab are product changes. Weather alerts and reapplication notifications use separate opt-ins. This changes the experience of users whose prior profile contains disabled reminders. The app can run without the network or an AI service for its local functions.

The [measurement log](../../tests.json) is the source for exact revisions, failures and reruns. A successful app bundle or bounded model result alone cannot establish that the released device build installs, delivers alerts or matches the App Store privacy statement.
