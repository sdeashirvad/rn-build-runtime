# rn-build-runtime

**Local-first React Native Android build runtime — generate APK/AAB files without Android Studio.**

```bash
npx rn-build-runtime build
```

---

## The Problem

Setting up Android builds locally is painful:

- Android Studio is a **4+ GB download**
- Android SDK, NDK, Build Tools, and Gradle require separate configuration
- Environment variables (`ANDROID_HOME`, `JAVA_HOME`) must match exactly
- Java version mismatches break builds silently
- Different machines produce different outputs

Most developers either pay for cloud builds (EAS) or spend hours debugging their local setup.

**rn-build-runtime abstracts all of that.** You provide your Expo project. It does the rest.

---

## How It Works

**Requirements — nothing else:**

- **Node.js** — runs the CLI
- **Docker Desktop** — runs the reproducible build environment

The CLI detects your Expo SDK version, automatically selects the matching JDK / Android SDK / Gradle runtime, launches a local dashboard, and streams build logs in real time.

```
User
 ↓
npx rn-build-runtime build
 ↓
Node.js CLI
 ├── Project Analyzer    → parse app.json, eas.json
 ├── Dependency Resolver → detect packages, compatibility hints
 ├── Runtime Selector    → Expo SDK 52 → JDK 17 / SDK 35 / Gradle 8.6
 └── Build Strategy      → Docker args, env vars, volumes
 ↓
Local Express Server (port 4321)
 └── React Dashboard (SSE log streaming)
 ↓
Docker Runtime
 └── Ubuntu 22.04 + OpenJDK 17 + Android SDK + Gradle + Node.js
     └── expo prebuild → assembleRelease / bundleRelease
 ↓
APK / AAB → ./dist/
```

---

## Features

| Feature | Description |
|---------|-------------|
| **Intelligent runtime resolution** | Automatically selects JDK, Android SDK, Gradle from Expo SDK version |
| **No Android Studio** | Everything runs inside Docker |
| **eas.json profile support** | `--profile production` resolves build type and env vars |
| **Production signing** | `--keystore` flag for signed APK/AAB |
| **Version incrementing** | `--auto-version` increments versionCode automatically |
| **Live dashboard** | Real-time build progress at `http://localhost:4321` |
| **Structured diagnostics** | Actionable error messages with root cause detection |
| **Expo prebuild** | Full managed + prebuild workflow support |
| **APK + AAB** | Both artifact types supported |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Developer Machine                       │
│                                                              │
│  npx rn-build-runtime build --profile production            │
│          │                                                   │
│          ▼                                                   │
│  ┌─────────────────────────────────────────────────────┐    │
│  │                   Node.js CLI                        │    │
│  │                                                      │    │
│  │  parsers/          app.json + eas.json parsing       │    │
│  │  runtime-resolution/  Expo SDK → JDK/SDK/Gradle     │    │
│  │  build-strategies/    Docker arg composition         │    │
│  │  signing/             Local keystore mounting        │    │
│  │  diagnostics/         Structured error analysis      │    │
│  └───────────────────────┬─────────────────────────────┘    │
│                          │                                   │
│          ┌───────────────┼───────────────┐                  │
│          ▼               ▼               ▼                   │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐        │
│  │Express Server│ │ React UI     │ │  Docker CLI  │        │
│  │  port 4321   │ │ SSE consumer │ │  orchestrate │        │
│  │  /events SSE │ │ live logs    │ └──────┬───────┘        │
│  └──────────────┘ └──────────────┘        │                 │
│                                           ▼                  │
│                   ┌───────────────────────────────────────┐ │
│                   │         Docker Runtime                  │ │
│                   │  Ubuntu 22.04                          │ │
│                   │  ├── OpenJDK 17                        │ │
│                   │  ├── Android SDK (version-matched)     │ │
│                   │  ├── NDK                               │ │
│                   │  ├── Gradle (version-matched)          │ │
│                   │  └── Node.js 20                        │ │
│                   │                                        │ │
│                   │  /workspace  ← your Expo project       │ │
│                   │  /dist       → APK/AAB output          │ │
│                   │  /signing    ← keystore (optional)     │ │
│                   └───────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

---

## Project Structure

```
rn-build-runtime/
├── cli/src/
│   ├── index.ts                 # CLI entry — Commander.js
│   ├── commands/
│   │   ├── build.ts             # build command orchestration
│   │   └── doctor.ts            # environment validation command
│   └── lib/
│       ├── validator.ts         # Docker + Expo environment checks
│       ├── docker-runner.ts     # Docker container execution
│       ├── log-bus.ts           # EventEmitter log/state bus
│       └── server-manager.ts   # dashboard server lifecycle
├── parsers/
│   ├── app-config-parser.ts    # app.json / app.config.js parsing
│   └── eas-config-parser.ts    # eas.json build profile resolution
├── runtime-resolution/
│   ├── expo-sdk-map.ts         # SDK → JDK/Android SDK/Gradle map
│   ├── compatibility-registry.ts # compatibility rules + checks
│   ├── dependency-detector.ts  # package.json dependency analysis
│   └── runtime-selector.ts    # resolution orchestration
├── build-strategies/
│   └── android-strategy.ts    # Docker arg composition + strategy
├── diagnostics/
│   └── error-analyzer.ts      # structured build error analysis
├── signing/
│   └── keystore-manager.ts    # local JKS keystore validation + mounting
├── server/src/
│   ├── index.ts               # Express server (port 4321)
│   ├── sse.ts                 # Server-Sent Events handler
│   └── routes.ts              # /events, /api/status, /api/logs, /api/runtime
├── dashboard/src/
│   ├── App.tsx                # Root — SSE consumer
│   └── components/
│       ├── BuildStatus.tsx    # Phase + artifact + error display
│       ├── LogStream.tsx      # Live auto-scrolling log feed
│       └── RuntimeInfo.tsx    # Runtime metadata panel
├── docker/
│   └── Dockerfile             # Ubuntu 22.04 + JDK + Android SDK + Gradle
├── scripts/
│   └── build-android.sh       # Build script (runs inside container)
├── runtimes/
│   └── android.ts             # Android runtime config constants
├── docs/
│   ├── compatibility.md       # Supported SDKs, packages, limitations
│   └── local-development.md   # Full dev setup guide
└── examples/
    └── README.md              # Test Expo app walkthrough
```

---

## Prerequisites

| Requirement | Version | Notes |
|-------------|---------|-------|
| Node.js | ≥ 18 | Required to run the CLI |
| Docker Desktop | latest | [docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop/) |
| Expo project | managed or prebuild | Created with `npx create-expo-app` |

**No Android Studio. No Android SDK. No JAVA_HOME configuration.**

---

## Supported Expo SDK Versions

Runtime is selected automatically from the detected SDK version.

| Expo SDK | JDK | Android SDK | Gradle |
|----------|-----|-------------|--------|
| 53       | 17  | 35          | 8.10   |
| 52       | 17  | 35          | 8.6    |
| 51       | 17  | 34          | 8.3    |
| 50       | 17  | 34          | 8.2    |
| 49       | 17  | 33          | 8.0    |
| 48       | 17  | 33          | 7.6    |

See [docs/compatibility.md](./docs/compatibility.md) for the full matrix.

---

## Local Development Setup

### 1. Clone and install

```bash
git clone https://github.com/yourname/rn-build-runtime
cd rn-build-runtime

npm install
cd dashboard && npm install && cd ..
```

### 2. Build

```bash
npm run build         # builds CLI + server + dashboard
```

### 3. Link for local testing

```bash
npm link
rn-build-runtime --version
```

---

## Usage

### Environment check (run this first)

```bash
rn-build-runtime doctor
```

```
rn-build-runtime doctor

Checking environment for: /path/to/my-expo-app

Environment

  ✓ Docker detected
  ✓ Docker daemon running
  ✓ Expo app detected: MyApp
  ✓ Node.js detected

Project

  Name             : MyApp
  Version          : 1.0.0
  Android package  : com.mycompany.myapp
  Expo SDK         : 52
  Config source    : app.json

Runtime Resolution

  ✓ Runtime resolved
      Expo SDK : SDK 52
      JDK      : 17
      SDK      : 35
      Gradle   : 8.6
      Node     : 20

✓ Environment is ready for Android builds
```

### Standard APK build

```bash
rn-build-runtime build
```

### AAB build (for Play Store)

```bash
rn-build-runtime build --type aab
```

### Build with eas.json profile

```bash
rn-build-runtime build --profile production
```

The `production` profile is resolved from your `eas.json`:

```json
{
  "build": {
    "production": {
      "android": {
        "buildType": "aab"
      },
      "env": {
        "API_URL": "https://api.yourapp.com"
      }
    }
  }
}
```

### Signed release build

```bash
rn-build-runtime build \
  --keystore ./release-key.jks \
  --keystore-alias release \
  --keystore-pass mypassword
```

Generate a keystore if you don't have one:

```bash
keytool -genkeypair -v \
  -keystore release-key.jks \
  -keyalg RSA -keysize 2048 \
  -validity 10000 \
  -alias release
```

### Auto-increment version

```bash
rn-build-runtime build --auto-version
```

Increments `versionCode` in `app.json` before the build.

### Full build (production, signed, auto-version)

```bash
rn-build-runtime build \
  --type aab \
  --profile production \
  --auto-version \
  --keystore ./release-key.jks \
  --keystore-alias release \
  --keystore-pass mypassword
```

### All options

```
Options:
  -t, --type <type>             apk | aab  (default: apk)
  --profile <profile>           eas.json build profile  (default: default)
  --keystore <path>             Path to release JKS keystore
  --keystore-alias <alias>      Key alias in keystore  (default: release)
  --keystore-pass <password>    Keystore store password
  --key-pass <password>         Key password (defaults to --keystore-pass)
  --auto-version                Increment versionCode automatically
  -o, --output <dir>            Output directory  (default: dist)
  --no-browser                  Do not open dashboard automatically
  -h, --help                    Display help
```

---

## Intelligent Runtime Resolution

`rn-build-runtime` reads your `package.json` and `app.json` to detect the Expo SDK version,
then automatically selects matching Android toolchain versions.

**You never need to configure JDK versions, Android SDK paths, or Gradle versions.**

```
Detected: Expo SDK 52

Automatically resolved:
  JDK      → 17
  SDK      → 35
  Gradle   → 8.6
  Node     → 20
```

The compatibility map lives in `runtime-resolution/expo-sdk-map.ts` and is fully auditable.

---

## eas.json Profile Support

`rn-build-runtime` reads `eas.json` build profiles **without using the EAS cloud**.

Supported profile fields:

| Field | Supported |
|-------|-----------|
| `distribution` | ✅ internal → apk, store → aab |
| `buildType` | ✅ |
| `env` | ✅ injected into container |
| `releaseChannel` / `channel` | ✅ passed through |
| `credentialsSource` | ❌ use `--keystore` instead |

---

## Supported Scope

### ✅ Supported

- Expo managed workflow
- Expo prebuild workflow
- Android APK + AAB
- Expo SDK 48 – 53
- Local keystore signing
- eas.json build profile resolution
- Mainstream Expo-compatible packages (see [compatibility matrix](./docs/compatibility.md))

### ❌ Not Supported (MVP 1)

- iOS
- Distributed / remote builds
- Authentication or cloud sync
- Enterprise native SDK integrations
- Universal bare React Native (non-Expo)
- Advanced NDK-heavy native modules

---

## Local Testing

```bash
# Create test Expo app
npx create-expo-app my-test-app --template blank-typescript
cd my-test-app

# Validate environment
rn-build-runtime doctor

# Build
rn-build-runtime build
```

Artifact saved to `./dist/app-release.apk`.

---

## npm Local Linking

```bash
# In rn-build-runtime directory:
npm run build
npm link

# In your Expo project:
rn-build-runtime build

# Unlink when done:
npm unlink -g rn-build-runtime
```

---

## Docker Build Instructions

```bash
# Build the runtime image (~10 min first time)
docker build -t rn-build-runtime:android ./docker

# Test manually
docker run --rm \
  -v /absolute/path/to/expo-project:/workspace \
  -v /absolute/path/to/output:/dist \
  -e BUILD_TYPE=apk \
  rn-build-runtime:android

# Rebuild after Dockerfile changes
docker build --no-cache -t rn-build-runtime:android ./docker
```

---

## Publishing — npm Package

```bash
# Verify clean build
npm run build

# Bump version in package.json
# then:
npm login
npm publish --access public

# Test published package
npx rn-build-runtime@latest build
```

---

## Publishing — Docker Image

```bash
docker login

# Tag
docker tag rn-build-runtime:android yourdockerhubuser/rn-build-runtime:android-1.0.0
docker tag rn-build-runtime:android yourdockerhubuser/rn-build-runtime:android-latest

# Push
docker push yourdockerhubuser/rn-build-runtime:android-1.0.0
docker push yourdockerhubuser/rn-build-runtime:android-latest
```

Update `IMAGE_NAME` in `cli/src/lib/docker-runner.ts` to pull from Docker Hub automatically.

---

## Diagnostics

Build failures produce structured diagnostic output:

```
  ✗ Build Diagnostic Report
  ─────────────────────────────────────────────
  Category:   gradle error
  Problem:    Gradle Build Failed

  Details:
  Execution failed for task ':app:compileReleaseKotlin'

  Suggestion:
  Check the full log output above for the specific Gradle task that failed.
  Common causes: missing SDK components, incompatible plugin versions, or native dependency issues.
  ─────────────────────────────────────────────
```

Detected error categories:
- `sdk_mismatch` — JDK or Android SDK version conflict
- `gradle_error` — Gradle task failure with extracted cause
- `dependency_missing` — npm package resolution failure
- `signing_error` — keystore validation failure
- `out_of_memory` — JVM heap exhausted
- `network_error` — Gradle dependency download failure
- `prebuild_error` — `expo prebuild` failure

---

## Future Roadmap

| Phase | Feature |
|-------|---------|
| MVP 2 | **Gradle build caching** — persist `~/.gradle` across builds |
| MVP 3 | **Multi-image runtime** — separate Docker images per SDK range |
| MVP 4 | **Distributed workers** — parallel builds across containers |
| MVP 5 | **Remote builds** — no local Docker required |
| MVP 6 | **iOS support** — macOS-based remote build agents |
| MVP 7 | **Full bare RN compatibility** — extended native module support |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| CLI | Node.js, TypeScript, Commander.js |
| Server | Express.js, Server-Sent Events |
| Dashboard | React 18, Vite |
| Runtime | Docker, Ubuntu 22.04 |
| Build env | OpenJDK 17, Android SDK 34/35, Gradle 8.6, Node.js 20 |
| Build tool | Expo CLI, `expo prebuild` |

---

## License

MIT
