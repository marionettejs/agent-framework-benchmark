---
name: formkit-benchmark-docs
description: Find version-matched Vue, React, Marionette, and FormKit documentation while implementing, reviewing, or reproducing this three-arm synthetic FormKit benchmark.
---

Read `docs/agent-tooling.md` from the repository root. Follow only the row for the assigned framework, plus the common FormKit row. Run `node docs/check-agent-docs.mjs` as a setup check before timed work. Do not consume setup or other-arm guidance in a timed run. Use the same lookup budget as other arms, keep lookups version-pinned, and log the actual version or fallback. Use the official Marionette package skill if working on that arm and present; do not substitute a general Backbone or old Marionette guide. Only report what you read and what the benchmark verifies.
