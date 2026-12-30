# Make location and network work proportional to one refresh

Planned at `896b3c8` on 29 December 2026. Depends on the reading contract. Scope includes `src/hooks/useLocation.ts`, `src/context/WeatherContext.tsx`, `src/services/OpenMeteoClient.ts`, `WeatherService.ts` and their Home and UV callers. Preserve the five-minute cache, last-known location, denial handling and ten returned days during measurement.

## Use the failure order as the design constraint

1. Own one watcher above the screens. Assign a generation before awaiting geocoding or a native token. Discard obsolete address lookups and immediately remove tokens resolving after disposal. Stop automatic retries when no position is available. Let a deliberate retry or a permission change restart acquisition.
2. Replace the global busy guard at `WeatherContext.tsx:173` with a single active refresh per request key. A newer position supersedes the older generation. Abort stale work where possible and reject stale commits even when cancellation fails. Do not let an old completion clear the new loading state.
3. Keep separate initial, refreshing, unavailable and stale display states. Ensure a manual refresh uses the resolved position. Coalesce current, forecast and UV consumers. A combined failure has a wider impact than an individual failed endpoint, so validate partial fields and preserve same-position cache fallback independently.
4. Bound the entire response through body consumption. Clear timers in all terminal paths, respect cancellation during retry delays, and distinguish temporary failures from permanent errors. The current loop permits four attempts with waits of 1, 2 and 4 seconds. A header-only timeout leaves a body stall unbounded.

**Reproduction.** Chrome used synthetic permission and position callbacks. Position A arrived after 60 ms. A watcher emitted B at 340 ms while responses were pending. Chrome persisted B and sent all four requests for A. Moving B to 1,910 ms triggered both locations correctly. An independent no-fix run failed five requests after 70 ms each and observed six attempts in 362 ms. Replay both orders, delay subscription creation past unmount, and simulate a response body that never completes.

## Measure bytes without changing the delivered forecast

Use a public demonstration point at −23.55, −46.63 and a held-out point at 52.52, 13.41. The live probe used HTTP/1.1, gzip, JSON accept, the app user-agent and one GET per resource. Count curl `size_request + size_header + size_download` per call. This excludes connection setup, DNS and TLS. Use the fields at `OpenMeteoClient.ts:104–179`.

| Same workload | Median bytes, three primary runs | Held-out bytes, one run |
| --- | ---: | ---: |
| Current, forecast and two UV calls observed in Chrome | 7,359 | 6,925 |
| Reuse the duplicate UV call | 6,489 | 6,087 |
| One request with all original fields | 4,844 | 4,486 |
| One request retaining only consumed hourly fields | 3,393 | 3,112 |

For the combined request, add the original `current` parameter to the forecast URL. Preserve every daily field and use `hourly=temperature_2m,relative_humidity_2m,uv_index`, `timezone=auto` and `forecast_days=10`. Validate the expected time series before dereferencing any field. Pass only day one's UV rows to the current-day calculation so tomorrow cannot supply today's peak.

Three primary runs alternated order and the fourth used the held-out point. All four matched the current, daily, required hourly and first-day UV inputs. The mapper outputs matched with a synchronized clock. Increasing the first day's high by ten broke equality in all four controls. The smaller query saved 53.9% against four requests and 47.7% against three. This is experimental evidence for the API only. Large startup payloads and native traffic require separate end-to-end measurements.

The median elapsed time per reduced request was 937 ms in the three primary trials. The full combined request took 933 ms. These sequential curl samples cannot establish an app latency gain because the current app starts calls in parallel. Measure time to the correct visible result separately.

Repeat the [Refresh, Fetch, Timer and Watch scenarios](verification.md) and measure successful and failed cold, warm and manual refreshes. In `src/context/WeatherContext.tsx:173`, `if (isRefreshingAllRef.current)` leads to an early return. Drive both orders from a provider-level regression using delayed completions like the mock in `src/services/__tests__/WeatherService.test.ts`. Run `agent-test-lock --lane jest -- npm test -- WeatherContext WeatherService` and require both suites to execute with B last in each order. Reject a change that saves bytes by hiding days, breaking observed zeroes, dropping the last request or weakening offline recovery. Keep UI styling and store configuration out of this change.
