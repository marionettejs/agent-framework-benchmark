# FormKit Core diagnostic

From the benchmark root, after installing its locked dependencies:

```sh
node diagnostics/formkit-core.mjs --sizes=3,30,300 --warmups=3 --repeats=10
node --test diagnostics/formkit-core.test.mjs
```

This records raw timings for Core node creation/registration, one reading commit,
row add/remove, and destruction. The rows are keyed groups; the tree has no
renderer, validation plugin, transport, DOM, or production fixture. Input uses
the documented synchronous option with the returned promise and root settling
awaited (no debounce timer). CRUD assertions check values, surviving identity,
and registration; destruction is explicit and leaf-first. Failure exits nonzero
and includes the size and phase instead of quietly dropping the trial.

API receipt: inspected the exact published [@formkit/core 2.10.0 npm
tarball](https://registry.npmjs.org/@formkit/core/-/core-2.10.0.tgz),
specifically `dist/index.d.mts` and `dist/index.mjs`. This is a separate
diagnostic; do **not** subtract these numbers from browser timings or interpret
them as a component-level attribution.
