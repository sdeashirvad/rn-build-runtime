---
  name: rn-build-runtime architecture
  description: Key architecture decisions for the rn-build-runtime project
  ---

  ## Import path rule
  Files in `cli/src/commands/` and `cli/src/lib/` need `../../../` prefix to reach root-level modules (parsers/, runtime-resolution/, build-strategies/, signing/, diagnostics/). Only `../` is needed from top-level dirs (runtime-resolution/, build-strategies/, etc.) to reach sibling top-level dirs.

  **Why:** tsup bundles from entry points using relative imports. Directory depth is 3 levels deep (cli/src/commands/), so 3 levels up to reach root.

  ## Build command
  `tsup cli/src/index.ts server/src/index.ts runtimes/android.ts --format cjs --dts --out-dir dist --external open`
  All new modules are bundled in via imports from cli/src/index.ts — no need to add them as separate entry points.

  ## Runtime selection
  Central source of truth: `runtime-resolution/expo-sdk-map.ts` → EXPO_SDK_RUNTIME_MAP array. Any new SDK support goes there first.

  ## Workflow
  Dashboard Vite dev server on port 5000 (Replit preview). Express server on port 4321 (only starts when CLI build is triggered).
  