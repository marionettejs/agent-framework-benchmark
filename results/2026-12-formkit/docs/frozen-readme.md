# FormKit integration benchmark

Private release candidate for a reproducible comparison of FormKit Vue, React, and Marionette integrations. A fictional inspection form is the only fixture. It uses ordinary FormKit controls, stable row keys, live validation, and a shared draft and submission contract.

## Reproduce

Requires the pinned Node version, npm, and a compatible, sandbox-enabled Chromium binary. The reference Linux binary is Chrome for Testing headless shell 159.0.8154.6; for another host use a compatible build and keep its results separate. Do not disable the browser sandbox. No npm registry credentials, MCP, or network services are required **during** the benchmarks.

```bash
npm ci
node docs/check-agent-docs.mjs     # optional offline agent-tooling preflight
npm run build
npm test
export CHROMIUM_PATH=/absolute/path/to/chromium-or-headless-shell
node browser/run.mjs --qualify --sizes=3,30,300 --out=evidence/qualification.ndjson
# Run only if every arm qualified, when the machine is idle.
node browser/run.mjs --sessions=12 --sizes=3,30 --cpu=1 --out=evidence/native.ndjson
node summarize.mjs evidence/native.ndjson
node --test diagnostics/formkit-core.test.mjs
node diagnostics/formkit-core.mjs --warmups=4 --repeats=12 > evidence/core-diagnostic.json
```

The browser runner calls each six-order round six sessions. The 12-session command runs two full rounds, 72 measured workloads per hardware profile. Each sample launches a fresh headless browser. The app bundle already exists in the page when warm mount is timed, but no earlier form mount has warmed its JIT. The fake transport accepts locally with no artificial wait. The race-shaped Save assertion is run for correctness and is excluded from the headline summary. The standalone Core diagnostic is not comparable to DOM timing by subtraction. The run outputs new files and will not overwrite evidence.

See [protocol](PROTOCOL.md) for the freeze, distributions, and exactly what can be concluded. See [agent tooling](docs/agent-tooling.md) for the verified MCP and version-scoped skills/fixtures used in development.

No public release, contact with maintainers, or broad performance claim is implied by this candidate.
