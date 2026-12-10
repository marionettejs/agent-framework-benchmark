# Reproducing the published aggregates

The two native NDJSON files are unchanged from the scored runs. The two final qualification files are unchanged as well and are not scored. On the Mac, incidental shell session metadata and the local Chrome path were removed from the start/end notes; the timing data, browser version, and executable hashes are unchanged. The results README reports the original load averages. The Linux notes include host load. A pre-score synchronous teardown check initially rejected the React run; moving the common teardown witness to the next microtask matched the adapter’s cleanup boundary. The final 18 qualifications and all 144 scored workflows passed. No scored sample was replaced.

The frozen manifest checks the inputs as measured, including built assets. The measured setup README is preserved as `docs/frozen-readme.md` (the top-level README now presents the results). No bundled dependencies are redistributed. Rebuild before checking the manifest:

```sh
npm ci && npm run build
sed 's|  README.md$|  docs/frozen-readme.md|' evidence/frozen.sha256 | sha256sum -c -
node summarize.mjs evidence/cloud-native.ndjson
node summarize.mjs evidence/mac-native.ndjson
```

On macOS, replace `sha256sum -c -` with `shasum -a 256 -c`.
