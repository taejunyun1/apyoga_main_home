# Task 2 report — Worker, React, and D1 development foundation

## Delivered

- Created an equivalent Vite React TypeScript scaffold manually, preserving the pre-existing `docs/` directory.
- Added Tailwind/PostCSS configuration and a minimal Korean-language application entry point.
- Added the Worker environment contract, D1 `DB` binding, `ASSETS` static-asset binding, and `/api/*` Worker-first routing.
- Added the required secret-name contract test and a local Worker configuration smoke check.
- Added the requested `dev`, `build`, `test`, and `deploy` scripts (plus `contract:smoke`).

## Verification

- `npm run test -- --run tests/contract.test.ts` — passed (1 test).
- `npm run build` — passed; generated `dist/`.
- `npm run contract:smoke` — passed.
- The contract test was first run before `src/worker/env.ts` was implemented and failed with the expected missing-module error.

## D1 and secret handling

No Cloudflare resources were created and no secret values were added. `wrangler.toml` uses the syntactically valid all-zero UUID `00000000-0000-0000-0000-000000000000` as an explicit local placeholder for `database_id`, which keeps the configuration usable for the local frontend build and configuration checks. Before the first deployment, create the database with `wrangler d1 create ap-yoga-space` and replace that placeholder with the returned database ID.

## Scope confirmation

Only files in this isolated worktree were changed. The existing `docs/` content was not modified, and no files under `APyoga_app` or any production resource were touched.

## Review fix — Node 20 toolchain and provisioned D1 UUID (2026-07-26)

### Changes

- Declared Node.js `>=20.0.0` in `package.json` and documented Node 20 LTS as the development baseline in `README.md`.
- Pinned `wrangler` to `4.38.0`, whose package metadata supports Node `>=18.0.0`, instead of resolving the current Node-22-only Wrangler release.
- Pinned the Vite baseline to `vite@6.3.5`, whose package metadata supports `^18.0.0 || ^20.0.0 || >=22.0.0`; also pinned its compatible `@vitejs/plugin-react@4.4.1` and `vitest@2.1.9` companions. Existing `dev`, `build`, `test`, `deploy`, and `contract:smoke` scripts are unchanged.
- Updated `scripts/contract-smoke.mjs` to require a UUID-shaped `database_id`, rather than the all-zero placeholder literal. The checked-in placeholder remains valid for local setup, and a real ID returned by D1 provisioning is now accepted.

### Verification

Command: `npm install`

Output:

```text
added 72 packages, removed 16 packages, changed 31 packages, and audited 223 packages in 7s
45 packages are looking for funding
10 vulnerabilities (3 moderate, 6 high, 1 critical)
```

Command: `npm ls wrangler vite @vitejs/plugin-react vitest --depth=0`

Output:

```text
ap-yoga-space@0.0.0
├── @vitejs/plugin-react@4.4.1
├── vite@6.3.5
├── vitest@2.1.9
└── wrangler@4.38.0
```

Command: temporarily set `database_id` to `123e4567-e89b-12d3-a456-426614174000`, then `npm run contract:smoke`

Output:

```text
> ap-yoga-space@0.0.0 contract:smoke
> node scripts/contract-smoke.mjs

Worker configuration contract is present.
```

Command: `npm test -- --run`

Output:

```text
RUN  v2.1.9
✓ tests/contract.test.ts (1 test)
Test Files  1 passed (1)
Tests  1 passed (1)
```

Command: `npm run build`

Output:

```text
> ap-yoga-space@0.0.0 build
> tsc -b && vite build

vite v6.3.5 building for production...
✓ 29 modules transformed.
✓ built in 583ms
```

Command: `npm run contract:smoke` (after restoring the local all-zero placeholder)

Output:

```text
> ap-yoga-space@0.0.0 contract:smoke
> node scripts/contract-smoke.mjs

Worker configuration contract is present.
```

Command: `npx wrangler --version`

Output:

```text
4.38.0
```

No secrets, existing APyoga resources, D1 databases, or domains were created, changed, or deployed. The `npm install` audit reports pre-existing/transitive dependency advisories; no `npm audit fix` was run because that would expand this narrowly scoped review fix.
