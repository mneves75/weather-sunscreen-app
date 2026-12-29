# Weather Sunscreen 1.4 review follow-up

The independent requirements review used the range `896b3c8..de269af`. It preceded the changes below. This record separates the original observations from subsequent engineering checks. The initial review did not approve the later code or a release.

## Findings with a user-visible consequence

| Finding | Correction and evidence |
| --- | --- |
| Notification opt-in could be hard to find | The tracker links directly to Settings on supported devices. No notification permission is requested until the user opts in. |
| At expiry the foreground tick could cancel its own scheduled notification | Keep the deadline independent of the displayed countdown. The foreground provider test and the [expiry control](../../plans/acceptance.md) cover the transition. Delivery needs OS evidence. |
| Offline startup hid the saved timer | Keep the tracker available on Home and UV with location denied or the network unavailable. A general reminder can run with a null UV reading. |
| Saved location followed by the first stationary fix could duplicate the request | Keep the previous location within 150 m. Defer alert evaluation while acquiring the actual fix. The provider harness replays both a stationary return and a newer location. |
| Incomplete provider data could discard a valid temperature | Keep valid current data when optional measurements are missing. Withhold reading-specific guidance without a live UV value. |
| Header localization, hydration and forecast selection disagreed | Restore preferences before showing localized screens, use the detail title key and start the hourly strip at the observation hour. |
| Risk of altering the reminder interval and personal advice | Retain earlier humidity prompts. Limit the interval to 120 minutes, or 40 for swimming. The recommendation floor of SPF 30 follows the [AAD guidance](https://www.aad.org/public/everyday-care/sun-protection/shade-clothing-sunscreen/how-to-select-sunscreen). No time interval predicts safe exposure. |
| Incomplete coverage for notification replacement and inbox state | Replay edits during initialization, read counts, idempotent rules, stale data and scoped cancellation. On upgrade match only known legacy reminder text. |
| Filters retained hidden selections, invalid inbox storage blocked loading and badges could persist | Reset selection on filter changes, validate saved records and clear the badge when notifications are disabled. Preserve malformed data on read. |
| Development gallery and native feedback | Production gallery links return to Home. Native feedback follows a successful timer save. The new Messages tab exposes the inbox, severity filters and unread count. |
| Changed Android identity | The build uses `com.mneves.weather_sunscreen_app`. Existing Play listing ownership has not been established. Do not submit this package as an update without that evidence. |

## Boundaries

The new teal visual system and direct Messages tab are product changes. Weather alerts and reapplication notifications use separate opt-ins. This changes the experience of users whose prior profile contains disabled reminders. The app can run without the network or an AI service for its local functions.

The [measurement log](../../tests.json) is the source for exact revisions, failures and reruns. A successful app bundle or bounded model result alone cannot establish that the released device build installs, delivers alerts or matches the App Store privacy statement.
