# StitchPerfect Frontend Monorepo

This repository consolidates the two StitchPerfect frontend applications into a
single Git repository while keeping them **fully independent**. It was created by
importing the two original repositories with `git subtree`, preserving their
complete commit histories.

> These are **two separate React/Vite applications**, not one merged app. They are
> not combined, share no runtime code today, and are built and deployed separately.

## Layout

```text
stitchperfect-frontend/
├── apps/
│   ├── admin/           # Admin console  (imported from nds-frontend-admin)
│   └── measurements/    # Measurements app (imported from nds-frontend-measurements)
├── shared/              # Reserved for future shared code (currently empty)
├── package.json         # Thin root: convenience scripts only (no deps, no workspaces)
├── .gitignore
└── README.md
```

| App | Path | Vite | Dev port | Build output |
|-----|------|------|----------|--------------|
| Admin | `apps/admin` | 5.x | 3000 | `apps/admin/dist` |
| Measurements | `apps/measurements` | 6.x | 5173 | `apps/measurements/dist` |

Each app keeps its own `package.json`, `package-lock.json`, Vite config,
TypeScript config, source, public assets, routing, and build scripts. There is
**no dependency hoisting** — each app has its own `node_modules`.

## Install (per app, independently)

```bash
npm --prefix apps/admin ci
npm --prefix apps/measurements ci
# or both:
npm run install:all
```

## Build (independently; separate outputs)

```bash
npm run build:admin          # -> apps/admin/dist
npm run build:measurements   # -> apps/measurements/dist
npm run build:all            # both
```

Run a single app directly from its folder:

```bash
cd apps/admin && npm run dev          # http://localhost:3000
cd apps/measurements && npm run dev   # http://localhost:5173
```

## Environment configuration

Real `.env` files are **not** committed. Each app reads Vite env vars at build
time. Copy the example into the app's real env file(s) and fill in values:

```bash
cp apps/admin/.env.example        apps/admin/.env.production
cp apps/measurements/.env.example apps/measurements/.env.production
```

Required variable names:

- **Admin** (`apps/admin`): `VITE_API_BASE_URL`, `VITE_MEASUREMENT_APP_URL`
- **Measurements** (`apps/measurements`): `VITE_API_BASE_URL`

The original per-app env files remain in the original repositories and must be
recreated here locally before building for a real environment (they are not
tracked in Git).

## Status

Local consolidation only. Dependencies have **not** been installed and the apps
have **not** been built or deployed from this monorepo yet. Deployment is a
separate, later, explicitly-approved step.
