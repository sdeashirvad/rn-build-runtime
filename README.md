# rn-build-runtime

**Local-first React Native Android build runtime — generate APK/AAB files without Android Studio.**

```bash
npx rn-build-runtime build
```

---

## The Problem

Setting up Android builds locally is painful:

- Android Studio is a **4+ GB download**
- Android SDK, NDK, Build Tools, and Gradle all require separate installation and configuration
- Environment variables (`ANDROID_HOME`, `JAVA_HOME`) must be set correctly
- Java version mismatches break builds silently
- Different machines produce different builds

Most developers either give up and pay for cloud builds, or spend hours debugging `sdk.dir` issues in `local.properties`.

**rn-build-runtime abstracts all of that.**

---

## How It Works

You only need:

- **Node.js** — to run the CLI
- **Docker Desktop** — to run the reproducible build environment

Everything else — Android SDK, OpenJDK 17, Gradle, NDK — runs inside a Docker container that is pulled/built automatically.

```
User
 ↓
npx rn-build-runtime build
 ↓
Node.js CLI  ────────────────────────────  Environment validation
 ↓                                          ✓ Docker detected
Local Express Server                        ✓ Docker daemon running
 ↓                                          ✓ Expo app detected
React Dashboard (http://localhost:4321)
 ↓
Docker Runtime
 ↓
Android Build Environment
 (Ubuntu 22.04 + OpenJDK 17 + Android SDK 34 + Gradle 8.6)
 ↓
APK / AAB Artifact → ./dist/
```

---

## Features

| Feature | Description |
|---------|-------------|
| **Dockerized builds** | Reproducible Android builds — same output on every machine |
| **No Android Studio** | Android SDK, NDK, Gradle run inside Docker |
| **Live dashboard** | Real-time build progress at `http://localhost:4321` |
| **Live log streaming** | Logs streamed via Server-Sent Events to terminal and browser |
| **APK + AAB support** | Build debug/release APKs or AABs |
| **Expo managed workflow** | First-class support for `expo prebuild` |
| **Zero configuration** | Detects your Expo app automatically |

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Developer Machine                     │
│                                                          │
│  npx rn-build-runtime build                             │
│          │                                               │
│          ▼                                               │
│  ┌───────────────┐    ┌──────────────────────────────┐  │
│  │  Node.js CLI  │───▶│  Environment Validator       │  │
│  │  (Commander)  │    │  • Docker installed?          │  │
│  └───────┬───────┘    │  • Docker daemon running?    │  │
│          │            │  • Expo app detected?         │  │
│          ▼            └──────────────────────────────┘  │
│  ┌───────────────┐                                       │
│  │ Express Server│◀── SSE log stream                    │
│  │  port 4321    │                                       │
│  └───────┬───────┘                                       │
│          │                                               │
│          ▼                                               │
│  ┌───────────────┐                                       │
│  │ React Dashboard│  http://localhost:4321               │
│  │ • Build status │                                      │
│  │ • Live logs    │                                      │
│  │ • Artifact path│                                      │
│  └───────────────┘                                       │
│                                                          │
│  ┌─────────────────────────────────────────────────┐    │
│  │              Docker Runtime                      │    │
│  │                                                  │    │
│  │  Ubuntu 22.04                                    │    │
│  │  ├── OpenJDK 17                                  │    │
│  │  ├── Android SDK 34                              │    │
│  │  ├── NDK 25.2                                    │    │
│  │  ├── Gradle 8.6                                  │    │
│  │  ├── Node.js 20                                  │    │
│  │  └── build-android.sh                            │    │
│  │                                                  │    │
│  │  Mount: /workspace ← your Expo project          │    │
│  │  Mount: /dist      → APK/AAB output              │    │
│  └─────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────┘
```

---

## Prerequisites

| Requirement | Version | Notes |
|-------------|---------|-------|
| Node.js | ≥ 18 | Required to run the CLI |
| Docker Desktop | latest | [docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop/) |
| Expo project | managed workflow | `npx create-expo-app` |

**No Android Studio required.**

---

## Local Development Setup

### 1. Clone the repository

```bash
git clone https://github.com/yourname/rn-build-runtime
cd rn-build-runtime
```

### 2. Install dependencies

```bash
# Root (CLI + server)
npm install

# Dashboard
cd dashboard && npm install && cd ..
```

### 3. Build

```bash
# Build CLI + server (TypeScript → JavaScript)
npm run build:server

# Build dashboard (React → static files)
npm run build:dashboard
```

### 4. Link globally for testing

```bash
npm link
```

Now `rn-build-runtime` is available anywhere on your machine.

---

## Local Testing

### Create a test Expo app

```bash
npx create-expo-app my-test-app --template blank-typescript
cd my-test-app
```

### Run the build tool

```bash
# From your Expo project root:
rn-build-runtime build
```

Or with npx directly from source:

```bash
node /path/to/rn-build-runtime/dist/cli/index.js build
```

### Expected output

```
  rn-build-runtime — Android Build Runtime

  Project: /Users/you/my-test-app
  Output:  /Users/you/my-test-app/dist
  Type:    APK

  Validating environment...

  ✓ Docker detected
  ✓ Docker daemon running
  ✓ Expo app detected: my-test-app

  ✓ Dashboard running at http://localhost:4321

  Starting Android APK build...

  [... Gradle build output ...]

  ✓ Build complete!
  Artifact: /Users/you/my-test-app/dist/app-release.apk
```

### Options

```bash
rn-build-runtime build --type aab          # Build AAB instead of APK
rn-build-runtime build -o ./artifacts      # Custom output directory
rn-build-runtime build --no-browser        # Skip auto-opening dashboard
rn-build-runtime build --help              # Show all options
```

---

## npm Local Linking

During development, use `npm link` to test the CLI without publishing:

```bash
# In rn-build-runtime directory:
npm run build
npm link

# In your test Expo project:
rn-build-runtime build

# When done, unlink:
npm unlink -g rn-build-runtime
```

**Workflow:** edit → `npm run build:server` → test → repeat.

For dashboard-only changes:

```bash
cd dashboard
npm run dev   # Vite dev server with HMR at http://localhost:5000
```

---

## Docker Build Instructions

### Build the runtime image

```bash
docker build -t rn-build-runtime:android ./docker
```

This takes **5–10 minutes** on first build (downloading Android SDK components).

### Run the image manually

```bash
docker run --rm \
  -v /absolute/path/to/expo/app:/workspace \
  -v /absolute/path/to/output:/dist \
  -e BUILD_TYPE=apk \
  rn-build-runtime:android
```

### Inspect the image

```bash
# Shell into the image for debugging
docker run --rm -it \
  -v /path/to/expo/app:/workspace \
  rn-build-runtime:android bash

# Check Android SDK components
sdkmanager --list_installed

# Verify Java
java -version

# Verify Gradle
gradle --version
```

### Rebuild after Dockerfile changes

```bash
docker build --no-cache -t rn-build-runtime:android ./docker
```

---

## Publishing — npm Package

### 1. Prepare for publish

Ensure the package builds cleanly:

```bash
npm run build
```

Update `version` in `package.json`:

```json
{ "version": "1.0.1" }
```

### 2. Login to npm

```bash
npm login
```

### 3. Publish

```bash
npm publish --access public
```

### 4. Verify

```bash
npx rn-build-runtime@latest build
```

### Versioning

Follow [Semantic Versioning](https://semver.org/):

| Change | Version bump |
|--------|-------------|
| Bug fix | `1.0.0` → `1.0.1` |
| New feature | `1.0.0` → `1.1.0` |
| Breaking change | `1.0.0` → `2.0.0` |

---

## Publishing — Docker Image

### 1. Login to Docker Hub

```bash
docker login
```

### 2. Tag the image

```bash
docker tag rn-build-runtime:android yourdockerhubuser/rn-build-runtime:android-1.0.0
docker tag rn-build-runtime:android yourdockerhubuser/rn-build-runtime:android-latest
```

### 3. Push

```bash
docker push yourdockerhubuser/rn-build-runtime:android-1.0.0
docker push yourdockerhubuser/rn-build-runtime:android-latest
```

### 4. Update the CLI to pull from Docker Hub

In `cli/src/lib/docker-runner.ts`, change:

```typescript
const IMAGE_NAME = "yourdockerhubuser/rn-build-runtime:android-latest";
```

Now the CLI will pull the image automatically — no local build required.

---

## Future Roadmap

This is **MVP 1** — Android-only, local builds. Future phases:

| Phase | Feature |
|-------|---------|
| MVP 2 | **Runtime auto-detection** — detect Expo SDK version, select matching image |
| MVP 3 | **Gradle build caching** — mount `~/.gradle` cache, drastically reduce rebuild times |
| MVP 4 | **Distributed workers** — parallel builds across multiple containers |
| MVP 5 | **Remote builds** — offload build to a remote server, no local Docker required |
| MVP 6 | **Compatibility matrix** — SDK × Android API × NDK version combinations |
| MVP 7 | **iOS support** — macOS-based remote build agents |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| CLI | Node.js, TypeScript, Commander.js |
| Server | Express.js, Server-Sent Events |
| Dashboard | React 18, Vite |
| Runtime | Docker, Ubuntu 22.04 |
| Build env | OpenJDK 17, Android SDK 34, Gradle 8.6, Node.js 20 |
| Build tool | Expo CLI, `expo prebuild` |

---

## License

MIT
