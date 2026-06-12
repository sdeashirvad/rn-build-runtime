# Examples — Creating a Test Expo App

Use this guide to create a minimal Expo app for testing `rn-build-runtime`.

## Prerequisites

- Node.js 18+
- npm or yarn

## Create a test Expo app

```bash
# Create a new Expo managed-workflow app
npx create-expo-app my-test-app --template blank-typescript

cd my-test-app
```

## Verify the app structure

Your project should have:

```
my-test-app/
├── app.json          ← required
├── package.json      ← with "expo" in dependencies
├── App.tsx
└── ...
```

## Run rn-build-runtime from the project root

```bash
cd my-test-app

# Build APK (default)
npx rn-build-runtime build

# Build AAB
npx rn-build-runtime build --type aab

# Custom output directory
npx rn-build-runtime build -o ./artifacts
```

## Expected output

```
  rn-build-runtime — Android Build Runtime

  Project: /path/to/my-test-app
  Output:  /path/to/my-test-app/dist
  Type:    APK

  Validating environment...

  ✓ Docker detected
  ✓ Docker daemon running
  ✓ Expo app detected: my-test-app

  ✓ Dashboard running at http://localhost:4321

  Starting Android APK build...
  ...
  ✓ Build complete!
  Artifact: /path/to/my-test-app/dist/app-release.apk
```

## Artifact location

The APK/AAB is saved to:

```
my-test-app/
└── dist/
    └── app-release.apk
```
