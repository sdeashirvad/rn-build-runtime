# Local Development Guide

## Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Node.js | ≥ 18 | CLI + server runtime |
| npm | ≥ 9 | Package management |
| Docker Desktop | latest | Android build environment |

## Setup

### 1. Clone and install dependencies

```bash
git clone https://github.com/yourname/rn-build-runtime
cd rn-build-runtime

# Install root dependencies (CLI + server)
npm install

# Install dashboard dependencies
cd dashboard && npm install && cd ..
```

### 2. Build the project

```bash
# Build TypeScript (CLI + server)
npm run build:server

# Build dashboard (React + Vite)
npm run build:dashboard

# Build everything
npm run build
```

### 3. Link for local testing

```bash
npm link
```

This makes `rn-build-runtime` available globally on your machine.

Test it:

```bash
cd /path/to/your/expo/app
rn-build-runtime build
```

## Development Workflow

### Watch mode (server + CLI)

```bash
npx tsup --watch cli/src/index.ts server/src/index.ts runtimes/android.ts --format cjs --out-dir dist
```

### Dashboard dev server

```bash
cd dashboard
npm run dev
# Vite dev server at http://localhost:5173
# Proxies /events and /api to http://localhost:4321
```

### Run server standalone

```bash
PORT=4321 node dist/server/index.js
```

## Building the Docker Image

```bash
docker build -t rn-build-runtime:android ./docker
```

Test the image directly:

```bash
docker run --rm \
  -v /path/to/expo/app:/workspace \
  -v /path/to/output:/dist \
  -e BUILD_TYPE=apk \
  rn-build-runtime:android
```

## Project Structure

```
rn-build-runtime/
├── cli/src/
│   ├── index.ts              # CLI entry point
│   ├── commands/build.ts     # build command
│   └── lib/
│       ├── validator.ts      # environment checks
│       ├── docker-runner.ts  # Docker orchestration
│       ├── log-bus.ts        # event bus for logs
│       └── server-manager.ts # dashboard server lifecycle
├── server/src/
│   ├── index.ts              # Express server
│   ├── sse.ts                # Server-Sent Events handler
│   └── routes.ts             # API routes
├── dashboard/src/
│   ├── App.tsx               # Root component
│   └── components/
│       ├── BuildStatus.tsx   # Phase + artifact display
│       ├── LogStream.tsx     # Live log feed
│       └── RuntimeInfo.tsx   # Runtime metadata
├── docker/
│   └── Dockerfile            # Android build image
├── scripts/
│   └── build-android.sh      # Build script (runs in container)
└── runtimes/
    └── android.ts            # Runtime configuration
```

## Useful Commands

```bash
# Type check only
npm run typecheck

# Rebuild Docker image after Dockerfile changes
docker build --no-cache -t rn-build-runtime:android ./docker

# View running containers
docker ps

# Stop a stuck build container
docker stop $(docker ps -q --filter name=rn-build-)

# Inspect build logs from a container
docker logs <container-id>
```
