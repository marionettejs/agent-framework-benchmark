# FormKit integration benchmark: Vue, Marionette, and React

**Marionette had the fastest median Add and Remove on the 30-row form on both machines.** Vue shipped the least JavaScript. Ordinary field edits took about 21 ms across all three. This compares three complete FormKit integrations in one reproducible, fictional form, not the frameworks in general.

### Adding and removing rows

Median milliseconds at 30 rows; lower is better.

| Machine and action | Vue | Marionette | React |
|---|---:|---:|---:|
| Linux · Add, with focus on the inserted row | 8.4 | **5.1** | 24.5 |
| Linux · Remove a settled row, preserving focus | 7.1 | **2.6** | 10.6 |
| Mac · Add, with focus on the inserted row | 4.5 | **2.7** | 7.3 |
| Mac · Remove a settled row, preserving focus | 3.2 | **1.5** | 4.7 |

The median *within-block* React–Marionette Add gap was 18.4 ms on Linux (pointwise interval: 14.3–30.9 ms) and 4.7 ms on Mac (4.3–5.1 ms). The direction held on both machines, but the data do not establish a gap above the predeclared 16 ms practical threshold. That threshold is a reference for local actions, not a measurement of dropped frames. Nothing here identifies the cause of the gap.

Production-entry JavaScript was **60,572 bytes gzip** for Vue, **81,711** for Marionette, and **106,043** for React. Preloaded open had no consistent leader at 30 rows, and excluded download and bundle evaluation. [Full results](RESULTS.md) include all eight actions at both sizes, ranges in the machine-readable output, p75, and the paired differences.

### What was compared

One fictional equipment inspection workflow, with shared fixtures, state transitions, CSS, expected draft and submission data, and stock required-field feedback. Vue and React use FormKit’s 2.10.0 framework packages and stable row IDs as keys. Marionette uses the separate `@mnjs/formkit` 0.2.0 adapter and a `CollectionView` with one child per row model. All three use the same FormKit Core 2.10.0, with one Core and no competing renderer in each production build. The exact Vue, React, Marionette, and supporting versions are in the [protocol](PROTOCOL.md) and [lockfile](package-lock.json).

- **144/144** scored workflows passed: two hosts × two sizes (3 and 30 rows) × three integrations × 12 balanced blocks. Each size on each host went through all six stack orders twice. Each sample started a fresh headless process at native CPU speed. The tab was preloaded for Open, but the form had not been mounted earlier in the sample.
- **18/18** final qualification workflows also passed, including 300 rows, which is not a browser timing result. Checks covered visible validation, input and focus retention, exact draft and submit payloads, and teardown. React queues FormKit node deregistration; all three got the same post-microtask teardown check.
- Timings use in-page `performance.now()`: from app open or native event capture to a successful state or DOM observation, **not** observed paint or Playwright round-trip time. No iframe, backend, network wait, or artificial delay was scored; same-turn draft Save was a correctness check only. The [browser harness](browser/README.md) has the endpoints.
- The profiles are separate. Linux used Chrome for Testing Headless Shell 159.0.8154.6 on Xeon Platinum 8573C; Mac used Chrome 158.0.8127.108 on M2 Pro. Mac was not idle; its 1-minute load average went from 6.58 to 10.59 on 12 logical CPUs. Do not attribute the difference between profiles to any one hardware or software change. Intervals are per contrast, not simultaneous; there are 12 blocks per estimate, not 144 independent devices.

### Replay

The raw [Linux](evidence/cloud-native.ndjson) and [Mac](evidence/mac-native.ndjson) records include the per-block results, browser executable checksums, build hashes, and exact pinned inputs. The [protocol](PROTOCOL.md) is the frozen plan. [Agent tooling](docs/agent-tooling.md) records the version-matched docs/MCP/skills used; none are required to replay.

Use Node 24.22.3 and a compatible sandbox-enabled Chromium binary. Use an idle machine and keep results separate per host and browser. The runner will not overwrite existing evidence.

```bash
npm ci
npm run build
npm test
export CHROMIUM_PATH=/absolute/path/to/chrome-headless-shell
npm run qualify -- --sizes=3,30,300 --out=replay/qualification.ndjson
# Continue only if all nine qualifications pass on this host.
npm run browser -- --sessions=12 --sizes=3,30 --cpu=1 --out=replay/native.ndjson
node summarize.mjs replay/native.ndjson
```

To regenerate the published machine-readable summaries without running a browser, run `node summarize.mjs evidence/cloud-native.ndjson` and the same command with `evidence/mac-native.ndjson`. The separate [Core-only diagnostic](diagnostics/README.md) includes 300 nodes but cannot be subtracted from the browser results to estimate adapter CPU.

### License

The benchmark source and documentation in this directory are [MIT licensed](LICENSE). Third-party dependencies are installed separately under their own licenses; built bundles are not included.
