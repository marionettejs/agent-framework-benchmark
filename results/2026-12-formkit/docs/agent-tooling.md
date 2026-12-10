# Agent tooling for the three FormKit arms

Use the lockfile, not a search result, to identify the versions actually being studied. This file describes the tool baseline for a synthetic benchmark. Do not include benchmark identifiers, implementation code, or any credentials in remote documentation queries.

## Setup and equal treatment

1. Install the locked dependencies using the repository setup instructions. Run `node docs/check-agent-docs.mjs` to verify versions and the local evidence. Use the benchmark-local `.agents/skills/formkit-benchmark-docs/SKILL.md` in any agent. If the runner does not discover project skills automatically, include that file explicitly in its task instructions; check that it appears before starting a timed trial.
2. Start each trial from the same generic task brief with only that arm's lookup recipe below. Allow **two framework/adapter lookups and one common-core lookup** per trial, at most 4,000 characters of useful excerpts per lookup. Apply the same policy to local files and MCP; package-manifest checks and the setup smoke probe are outside the trial. Avoid sequential spillover between trials. Record tool/source, resolved version, and fallback reason. If offering broader optional access, give every arm the same option and report it separately. If a tool is down, use the exact package fallback rather than charging an arm for an outage.
3. The official docs are for idiomatic usage; the installed artifacts decide what APIs exist. Do not add dependencies, update versions, introduce framework adapters from another arm, or silently substitute main-branch examples for exact release evidence. Prefer testing through the visible form and its submit behavior.

## Lookup recipes

| Arm | Source and smoke query | Exact fallback |
| --- | --- | --- |
| Vue | Context7 `/vuejs/core`, request **3.5.46**; query Vue lifecycle ownership and unmount. For FormKit use `@formkit/vue` **2.10.0**. | Inspect Vue's exact release source (`packages/runtime-core/src/apiLifecycle.ts`) or installed `@vue/runtime-core` declarations. Inspect the installed Vue adapter declarations for the form component and plugin API. |
| React | Context7 `/react/react`, request **19.3.1**; query `createRoot` using the browser entry. For FormKit use `@formkit/react` **2.10.0**. | Inspect React DOM 19.3.1's package README for `createRoot`, and its release source for `root.unmount`. Inspect the installed React adapter declarations for `FormKitProvider` and the form component. |
| Marionette | [Official docs MCP](https://marionettejs.com/docs/mcp/): read `marionette://catalog`, compare version **5.2.0** and source revision to the installed manifest, then look up `Region.show` and the view's destruction contract. Use the upstream skill in `node_modules/marionette/skills/marionette/SKILL.md` when present (and the checked-in benchmark skill for parity). | Use the same installed Markdown using the upstream skill's `scripts/docs.mjs` lookup helper or read the owned API files directly. Read `@mnjs/html` **1.0.0** and `@mnjs/formkit` **0.2.0** at their installed package entry points. Keep rendering in Marionette Views/CollectionViews and lifecycle ownership in Regions; use `@mnjs/html` for templates, not manual DOM patching. |
| Shared FormKit | Context7 `/formkit/formkit`, request **2.10.0**; query `FormKitNode.input` and `FormKitNode.settled`. Same core budget for all arms. | Inspect `@formkit/core` **2.10.0** declarations for the committed value and settlement contract. Confirm adapter behavior separately; the shared core does not imply identical submit behavior. |

The hosted Context7 connector and CLI MCP configuration are separate. A hosted connector lookup does not mean an MCP server is configured in a benchmark runner. Do not modify global client settings to run this study. Teams may connect the public read-only Marionette endpoint via project-scoped settings if supported, or use the package skill offline.

## Tool receipts

Run the offline smoke check with `node docs/check-agent-docs.mjs`. It checks the lockfile against the installed versions, reads one useful reference per arm, and runs Marionette's upstream docs helper itself. The verified release evidence:

- Vue runtime-core **3.5.46** declares `onMounted` and `onUnmounted`; **2.10.0** Vue adapter declarations expose the form component and configuration.
- React DOM **19.3.1** documents the client root; **2.10.0** React adapter declarations include `FormKitProvider` for handing configuration to descendants.
- Marionette's **5.2.0** bundled skill resolves the installed Region guide at revision `1b694b5420391f4800f00cb032981262d0b3b2a0`: showing a view takes ownership of it and renders it if needed. The HTML **1.0.0** README documents `HtmlDomApi`; the adapter **0.2.0** README identifies the Marionette **5.2.0** and FormKit **2.10.0** target.
- Shared FormKit Core **2.10.0** declares `FormKitNode` and the settlement contract.

Online connector checks (not needed to reproduce the offline baseline):

- **Vue:** Context7 accepted the 3.5.46 request but served **3.5.44**. That clarifies usage only. Use the exact local declaration or [v3.5.46 life cycle source](https://github.com/vuejs/core/blob/v3.5.46/packages/runtime-core/src/apiLifecycle.ts) for release-specific evidence.
- **React:** Context7 returned the React DOM README under **v19.3.1** and checked the mount path: `createRoot` is imported from `react-dom/client` and the returned root renders into that host container.
- **Marionette:** The [official MCP guide](https://marionettejs.com/docs/mcp/) advertised the live 5.2.0 docs snapshot at revision `1b694b5420391f4800f00cb032981262d0b3b2a0`. The desktop CLI had `marionette-docs` enabled. Its live catalog returned 87 docs and matched the installed manifest's exact revision and content SHA-256. `search_sections` and `get_sections` returned the complete `docs/api/region.md#showview-options` contract (2,374 characters, with no omissions). Cloud CLI had no servers configured and a direct Cloud request timed out; the bundled package skill's lookup passed offline.
- **FormKit:** Context7 accepted the 2.10.0 request but served **master/current**. It described the distinction between node value settlement and async validation; verify the exact core and adapter APIs from the installed artifacts. The desktop's installed `formkit` skill was also available and read. It gives task-oriented React and Vue guidance; it is not evidence for 2.10.0. Keep current-skill excerpts within the same lookup budget and confirm compatibility locally. The offline baseline does not depend on it or run its installer.
- No global configuration or personal skills were changed. Separate standalone Vue/React skills were not installed; each arm receives its own version-scoped lookup recipe via the benchmark-local skill.
