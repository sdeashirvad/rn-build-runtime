# rn-build-runtime — Compatibility Matrix

This document defines the supported Expo SDK versions, tested package combinations,
and known limitations of the `rn-build-runtime` Android build runtime.

---

## Supported Expo SDK Versions

| Expo SDK | JDK | Android SDK | Gradle | Gradle Plugin | Status |
|----------|-----|-------------|--------|---------------|--------|
| 53       | 17  | 35          | 8.10   | 8.7.0         | ✅ Supported |
| 52       | 17  | 35          | 8.6    | 8.3.2         | ✅ Supported (recommended) |
| 51       | 17  | 34          | 8.3    | 8.2.1         | ✅ Supported |
| 50       | 17  | 34          | 8.2    | 8.1.4         | ✅ Supported |
| 49       | 17  | 33          | 8.0    | 8.1.0         | ✅ Supported |
| 48       | 17  | 33          | 7.6    | 7.4.2         | ✅ Supported |
| < 48     | —   | —           | —      | —             | ❌ Not supported |

> Runtime is automatically selected based on the detected Expo SDK version.
> No manual configuration required.

---

## Tested Package Combinations

These packages are known to work with `rn-build-runtime` in Expo managed/prebuild workflow:

### Navigation
| Package | Status | Notes |
|---------|--------|-------|
| expo-router | ✅ | Tested on SDK 51, 52 |
| @react-navigation/native | ✅ | |
| @react-navigation/stack | ✅ | |
| @react-navigation/bottom-tabs | ✅ | |

### UI & Animation
| Package | Status | Notes |
|---------|--------|-------|
| react-native-reanimated | ✅ | Requires Babel plugin in babel.config.js |
| react-native-gesture-handler | ✅ | Requires wrap in GestureHandlerRootView |
| react-native-safe-area-context | ✅ | |
| react-native-screens | ✅ | |
| react-native-svg | ✅ | |
| nativewind | ✅ | |
| react-native-paper | ✅ | |

### Data & Storage
| Package | Status | Notes |
|---------|--------|-------|
| expo-sqlite | ✅ | |
| react-native-mmkv | ✅ | Requires expo-build-properties plugin |
| expo-file-system | ✅ | |

### Media & Sensors
| Package | Status | Notes |
|---------|--------|-------|
| expo-camera | ✅ | Add camera permissions in app.json |
| expo-image-picker | ✅ | |
| expo-av | ✅ | |
| expo-location | ✅ | Add location permissions in app.json |
| expo-media-library | ✅ | |
| expo-notifications | ✅ | Requires FCM setup for push |

### Networking & Backend
| Package | Status | Notes |
|---------|--------|-------|
| @react-native-firebase/app | ⚠️ | Requires google-services.json in android/ |
| @react-native-firebase/messaging | ⚠️ | Depends on firebase/app setup |
| @stripe/stripe-react-native | ⚠️ | Ensure prebuild resolves Stripe Gradle deps |

### Maps
| Package | Status | Notes |
|---------|--------|-------|
| react-native-maps | ⚠️ | Requires Google Maps API key |
| expo-maps | ⚠️ | SDK 53+ only |

---

## Packages Requiring Special Attention

These packages work but need configuration steps:

| Package | Requirement |
|---------|-------------|
| `react-native-maps` | Add `MAPS_API_KEY` to app.json android.config.googleMaps |
| `@react-native-firebase/*` | Place `google-services.json` in `android/app/` before building |
| `react-native-vision-camera` | Add camera permissions in app.json; NDK must match |
| `react-native-ble-plx` | Add Bluetooth permissions in app.json |
| `realm` | Run `expo prebuild --clean` before using rn-build-runtime |

---

## Unsupported Scenarios

The following are **explicitly out of scope** for MVP 1:

| Scenario | Reason |
|----------|--------|
| iOS builds | Requires macOS + Xcode environment |
| Full bare React Native (non-Expo) | Not guaranteed — use Expo prebuild workflow |
| Custom NDK builds > 25.x | Complex native modules outside MVP scope |
| Enterprise MDM / device management libs | Requires vendor-specific SDKs |
| In-house signing services (AWS KMS, etc.) | Use local keystore only |
| Distributed builds | Future MVP |
| Remote builds | Future MVP |
| Caching across machines | Future MVP |
| React Native < 0.71 | Expo SDK < 48 not supported |

---

## Known Limitations

1. **First build is slow** — Docker image download + `expo prebuild` + Gradle dependency
   resolution take 10–20 minutes on a fresh machine. Subsequent builds are faster.

2. **Gradle cache is not persisted** — Each build re-downloads Gradle dependencies.
   Future versions will support a persistent cache volume.

3. **No incremental builds** — Each run does a full clean build inside a fresh container.

4. **`app.config.js` / `app.config.ts` is partially supported** — Dynamic configs that
   require eval are not fully parsed. Static values in `app.json` are always parsed correctly.

5. **Unsigned APKs** — Without `--keystore`, the output is an unsigned release APK.
   Unsigned APKs can be installed via ADB but not published to the Play Store.

6. **Network-dependent** — Gradle downloads dependencies during build. Ensure Docker
   has internet access.

---

## Build Profiles (eas.json support)

`rn-build-runtime` reads `eas.json` to resolve build profiles, but does NOT use the
EAS cloud build service. Supported profile fields:

| Field | Supported |
|-------|-----------|
| `distribution` | ✅ (internal → apk, store → aab) |
| `buildType` | ✅ |
| `env` | ✅ (injected as container env vars) |
| `releaseChannel` | ✅ (passed through) |
| `channel` | ✅ (passed through) |
| `withoutCredentials` | ✅ (read, not enforced) |
| `credentialsSource` | ❌ (use --keystore instead) |
| `autoIncrement` | ❌ (use --auto-version instead) |

---

## Runtime Compatibility Notes

- The runtime is automatically selected from the Expo SDK version found in `package.json`
- If the SDK version is not in the compatibility matrix, the nearest known-good config is used
- Runtime details are shown in the CLI output and dashboard before the build starts
- Use `rn-build-runtime doctor` to see which runtime would be selected for your project
