# Browser harness

Run from the repo root after `npm ci && npm run build`; set `CHROMIUM_PATH` to the
pinned Chromium headless-shell binary. The runner always requests Chromium's
sandbox and never retries a sample. No product data, host app, iframe, latency
simulation, or remote transport is involved.

    CHROMIUM_PATH=/path/to/chrome-headless-shell node browser/run.mjs --qualify
    CHROMIUM_PATH=/path/to/chrome-headless-shell node browser/run.mjs --sizes=3,30 --sessions=12 --cpu=1 --out=evidence/native.ndjson

Qualification runs one sample per arm and size and deliberately corrupts three
conditions (order, visible validation feedback, focus) to verify that the
oracle rejects each. Only measure after all arms qualify. Each measurement
sample is a new browser process/context using the same immutable local HTML and
CSS. Loads are rotated across sessions, and all six arm orders occur at each
size once per six sessions. Twelve sessions across two sizes are 72 samples per
CPU profile. Run profiles separately (for example, native vs. CDP 4×).
Use a new output file for every invocation; the runner won't overwrite one.

Calls wait on measured event boundaries, not fixed delays. Browser marks start
at preloaded-bundle app open or native Playwright input/click capture and end
at the first successful actor/DOM/focus observation. The observer timestamps
the start of that successful check (excluding the row scan's time); DOM
observations are not measurements of paint. Polling retrieves completed marks
but does not set them. Save-and-restore is an oracle only: it dispatches input
and Save in one browser task to catch stale snapshots rather than relying on
round-trip timing. Do not compare its internal timestamp as a user latency.

The NDJSON contains an inputs header and one success/error row for every
attempted arm/size/session. Compare warm open, Measurements readiness,
edit-to-actor, required-empty-to-visible, validation recovery, add/remove
with focus, and native Submit-to-verified-submission separately. Don't roll
them into a total score or substitute qualification timings for measurements.
