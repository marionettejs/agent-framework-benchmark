# Full FormKit integration results

144/144 scored browser workflows and 18/18 final browser qualifications passed. The two profiles are reported separately. The question is how the three documented FormKit integrations behave in one matched, fictional fixture, not which framework is generally faster. There is no iframe, network wait, or artificial transport delay in form actions. This is not a comparison of customer projects.

## Cloud Linux

INTEL(R) XEON(R) PLATINUM 8573C; linux 6.18.64; Node v24.22.3, Playwright 1.65.1. Exact browser info is in the raw evidence.

### 3 rows: median / descriptive p75 (ms)

| Endpoint | Vue | Marionette | React |
|---|---:|---:|---:|
| Preloaded bundle → first usable input | 58.1 / 67.5 | 41.0 / 50.5 | 43.9 / 65.2 |
| Measurements → all seeded rows usable | 23.9 / 26.7 | 19.6 / 22.6 | 18.9 / 23.3 |
| Input → committed value | 20.7 / 21.0 | 21.6 / 22.3 | 20.9 / 21.0 |
| Clear reading → live required feedback | 24.2 / 25.0 | 23.3 / 24.6 | 24.4 / 25.8 |
| Correct reading → feedback clears | 23.0 / 24.3 | 22.0 / 22.6 | 24.3 / 25.3 |
| Add → inserted row with focus | 7.3 / 9.3 | 6.9 / 8.4 | 6.2 / 7.9 |
| Remove settled row → surviving focus | 3.3 / 4.1 | 2.8 / 3.3 | 3.2 / 3.8 |
| Submit → exact payload | 2.2 / 3.5 | 1.8 / 2.3 | 2.7 / 3.4 |

### 30 rows: median / descriptive p75 (ms)

| Endpoint | Vue | Marionette | React |
|---|---:|---:|---:|
| Preloaded bundle → first usable input | 40.8 / 54.0 | 45.6 / 50.6 | 44.6 / 51.8 |
| Measurements → all seeded rows usable | 98.5 / 110.2 | 103.3 / 112.8 | 95.2 / 113.5 |
| Input → committed value | 20.7 / 20.9 | 21.9 / 22.8 | 21.0 / 21.5 |
| Clear reading → live required feedback | 28.1 / 30.4 | 23.9 / 24.7 | 31.9 / 34.2 |
| Correct reading → feedback clears | 26.0 / 27.1 | 21.2 / 21.9 | 35.4 / 39.3 |
| Add → inserted row with focus | 8.4 / 11.8 | 5.1 / 6.9 | 24.5 / 35.5 |
| Remove settled row → surviving focus | 7.1 / 8.0 | 2.6 / 3.8 | 10.6 / 13.3 |
| Submit → exact payload | 2.0 / 2.9 | 2.8 / 4.4 | 3.4 / 4.2 |

30-row paired differences (median and pointwise order-statistic interval (at least 95% nominal coverage), ms):

| Endpoint | Marionette − Vue | React − Vue | React − Marionette |
|---|---:|---:|---:|
| Preloaded bundle → first usable input | -1.3 (-7.3, +10.2) | -4.2 (-14.4, +12.9) | -1.1 (-11.4, +12.2) |
| Measurements → all seeded rows usable | +13.6 (-13.2, +28.1) | +2.4 (-38.4, +14.7) | -4.9 (-24.4, +15.2) |
| Input → committed value | +1.2 (+0.7, +2.3) | +0.2 (-0.0, +1.9) | -0.8 (-1.7, -0.4) |
| Clear reading → live required feedback | -4.5 (-7.4, -2.5) | +5.2 (+2.5, +7.4) | +8.7 (+5.9, +11.0) |
| Correct reading → feedback clears | -4.2 (-6.0, -3.4) | +10.2 (+4.7, +12.4) | +12.0 (+7.5, +18.4) |
| Add → inserted row with focus | -2.2 (-9.1, -1.7) | +15.1 (+11.8, +24.8) | +18.4 (+14.3, +30.9) |
| Remove settled row → surviving focus | -4.2 (-5.9, -2.4) | +4.0 (+1.3, +7.1) | +7.4 (+4.9, +12.4) |
| Submit → exact payload | +0.5 (-0.7, +3.1) | +1.0 (+0.4, +2.1) | +0.4 (-0.3, +1.6) |

## Apple Silicon Mac

Apple M2 Pro; darwin 25.2.0; Node v24.22.3, Playwright 1.65.1. Exact browser info is in the raw evidence.

### 3 rows: median / descriptive p75 (ms)

| Endpoint | Vue | Marionette | React |
|---|---:|---:|---:|
| Preloaded bundle → first usable input | 18.4 / 19.0 | 15.6 / 16.2 | 16.9 / 17.5 |
| Measurements → all seeded rows usable | 8.1 / 8.5 | 7.4 / 7.7 | 8.8 / 9.0 |
| Input → committed value | 21.9 / 22.0 | 22.2 / 22.5 | 22.0 / 22.2 |
| Clear reading → live required feedback | 23.1 / 23.4 | 23.4 / 23.6 | 23.4 / 23.6 |
| Correct reading → feedback clears | 22.8 / 23.0 | 22.3 / 22.5 | 23.5 / 23.6 |
| Add → inserted row with focus | 3.0 / 3.1 | 2.7 / 2.8 | 2.9 / 3.0 |
| Remove settled row → surviving focus | 1.4 / 1.6 | 1.2 / 1.4 | 1.6 / 1.7 |
| Submit → exact payload | 1.1 / 1.2 | 1.0 / 1.3 | 1.5 / 1.6 |

### 30 rows: median / descriptive p75 (ms)

| Endpoint | Vue | Marionette | React |
|---|---:|---:|---:|
| Preloaded bundle → first usable input | 18.4 / 18.7 | 15.1 / 15.4 | 17.0 / 17.1 |
| Measurements → all seeded rows usable | 34.5 / 34.9 | 28.2 / 28.7 | 29.5 / 30.6 |
| Input → committed value | 21.7 / 21.8 | 21.8 / 22.1 | 21.6 / 22.0 |
| Clear reading → live required feedback | 24.6 / 24.7 | 22.8 / 23.0 | 26.4 / 26.6 |
| Correct reading → feedback clears | 24.4 / 24.5 | 22.0 / 22.5 | 26.5 / 27.2 |
| Add → inserted row with focus | 4.5 / 4.6 | 2.7 / 2.8 | 7.3 / 7.9 |
| Remove settled row → surviving focus | 3.2 / 3.5 | 1.5 / 1.6 | 4.7 / 4.8 |
| Submit → exact payload | 1.1 / 1.3 | 1.2 / 1.3 | 1.5 / 1.5 |

30-row paired differences (median and pointwise order-statistic interval (at least 95% nominal coverage), ms):

| Endpoint | Marionette − Vue | React − Vue | React − Marionette |
|---|---:|---:|---:|
| Preloaded bundle → first usable input | -3.3 (-3.8, -2.6) | -1.5 (-2.2, -1.1) | +1.7 (+1.1, +2.1) |
| Measurements → all seeded rows usable | -5.6 (-6.5, -5.0) | -4.9 (-5.9, -3.3) | +0.8 (+0.4, +2.7) |
| Input → committed value | +0.3 (-0.1, +0.8) | +0.1 (-0.2, +0.3) | -0.1 (-0.7, +0.1) |
| Clear reading → live required feedback | -1.5 (-2.1, -0.9) | +1.9 (+1.5, +2.3) | +3.7 (+3.0, +4.1) |
| Correct reading → feedback clears | -2.3 (-3.1, -1.9) | +2.2 (+1.4, +2.9) | +5.0 (+3.0, +5.7) |
| Add → inserted row with focus | -1.7 (-1.9, -1.2) | +3.0 (+2.7, +3.4) | +4.7 (+4.3, +5.1) |
| Remove settled row → surviving focus | -1.8 (-2.2, -1.4) | +1.4 (+1.0, +2.1) | +3.2 (+2.9, +3.6) |
| Submit → exact payload | +0.1 (-0.3, +0.3) | +0.3 (+0.0, +0.6) | +0.2 (+0.2, +0.5) |

## Shipped JavaScript, not part of timing

| Stack | Raw bytes | gzip bytes | Brotli bytes |
|---|---:|---:|---:|
| Vue | 174,041 | 60,572 | 54,196 |
| Marionette | 258,682 | 81,711 | 71,428 |
| React | 338,767 | 106,043 | 92,090 |

## Interpretation

- The 30-row Measurements step takes the most time of the measured actions on both hosts. The exact order is not robust across environments. A one-field edit commits around 21 ms in all arms here; this is an end-to-end commit, not a renderer CPU measurement.
- At 30 rows, Marionette had the lowest Add/Remove medians on both profiles. The size of the advantage changed substantially. For example, React minus Marionette on Add was about +18 ms paired on Linux, but its lower bound is below the predeclared 16 ms practical margin, and the Mac effect is smaller. This is an investigation candidate, not broad superiority.
- All 3/30/300 sizes qualified; only 3 and 30 were timed in balanced browser sessions. The initial synchronous teardown witness exposed React’s documented queued disposal. All three pass the same post-microtask registry and DOM check. The final pre-score witness also waits for actual FormKit settlement after Add before measuring Remove. Actual browser qualifications preserve focus and the surviving input identity, pass exact draft/submit behavior, and reject wrong row order, stale visible feedback, and lost focus.
- The Open endpoint is preloaded bundle to the first usable seeded input, not cold navigation, paint, or whole-form readiness. Live required uses local stock rules. Same-turn edit/Save is a correctness stress check; its time is not in these tables. No heap claim is made. Separate headless Core diagnostics include 300 nodes but cannot be subtracted to obtain adapter CPU.
- A pairing unit is one three-stack order block at fixed size on one host. Each cell has 12 blocks. Reported intervals are pointwise, not simultaneous; at n = 12 the nominal coverage is about 96.1% for independent continuous differences. Intervals assume independent blocks within a profile; they do not represent many independent machines. Mac load was not idle. Browser/OS/hardware differ, and reports must not be pooled. Bundle sizes apply only to these exact production entries.

See the [README](README.md), [frozen protocol](PROTOCOL.md), and [tooling receipts](docs/agent-tooling.md) for the exact reference setup.

