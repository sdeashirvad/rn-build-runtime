# rn-build-runtime

A local-first React Native Android build runtime. Developers run `npx rn-build-runtime build` from an Expo project root to generate APK/AAB files inside a Docker container — no Android Studio required.

## Architecture

- **CLI** (`cli/`) — TypeScript, Commander.js. Entry point for `npx rn-build-runtime build`
- **Server** (`server/`) — Express.js, serves the dashboard and SSE log stream on port 4321
- **Dashboard** (`dashboard/`) — React + Vite, connects via SSE for live logs. Dev server on port 5000 for Replit preview
- **Docker** (`docker/Dockerfile`) — Ubuntu 22.04 + OpenJDK 17 + Android SDK 34 + Gradle 8.6 + Node.js 20
- **Scripts** (`scripts/build-android.sh`) — Bash build script executed inside the container
- **Runtimes** (`runtimes/android.ts`) — Android runtime configuration

## Workflow

- **Dashboard (Replit preview):** Vite dev server on port 5000, proxies `/events` and `/api` to port 4321
- **Server:** Express on port 4321, serves SSE stream and API

## Build

```bash
npm install
npm run build         # builds CLI + server + dashboard
```

## User preferences

- Clean, modular code with no over-engineering
- TypeScript strict mode
- Minimal, functional UI
