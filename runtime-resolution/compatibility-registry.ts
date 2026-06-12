/**
 * Compatibility Registry
 *
 * Centralises compatibility rules, known-good configurations,
 * and unsupported scenario detection.
 */

import { EXPO_SDK_RUNTIME_MAP, FALLBACK_RUNTIME, RuntimeSpec } from "./expo-sdk-map";

export interface CompatibilityResult {
  supported: boolean;
  runtime: RuntimeSpec;
  warnings: string[];
  blockers: string[];
}

/**
 * Packages that are known to work with the Expo managed/prebuild workflow.
 * Used only for hints — not for blocking builds.
 */
export const KNOWN_COMPATIBLE_PACKAGES: string[] = [
  "expo-router",
  "expo-camera",
  "expo-av",
  "expo-image-picker",
  "expo-location",
  "expo-notifications",
  "expo-sqlite",
  "expo-file-system",
  "expo-media-library",
  "expo-maps",
  "@react-navigation/native",
  "@react-navigation/stack",
  "@react-navigation/bottom-tabs",
  "react-native-reanimated",
  "react-native-gesture-handler",
  "react-native-safe-area-context",
  "react-native-screens",
  "react-native-svg",
  "@shopify/react-native-skia",
  "@legendapp/motion",
  "react-native-mmkv",
  "react-native-firebase",
  "@react-native-firebase/app",
  "@react-native-firebase/messaging",
  "react-native-paper",
  "react-native-elements",
  "nativewind",
];

/**
 * Packages that require special handling or may cause build issues.
 * These are flagged as warnings, not blockers.
 */
export const PACKAGES_REQUIRING_ATTENTION: Record<string, string> = {
  "react-native-vision-camera": "Requires NDK — ensure camera permissions are in app.json",
  "realm": "Requires prebuild — run expo prebuild before building",
  "react-native-ble-plx": "Requires Bluetooth permissions in app.json",
  "react-native-maps": "Requires Google Maps API key in app.json",
  "react-native-iap": "Android billing requires Play Store configuration",
  "@stripe/stripe-react-native": "Ensure gradle dependencies are resolved via prebuild",
  "react-native-webrtc": "Requires additional native permissions",
};

/**
 * Packages that are explicitly NOT supported by this runtime.
 */
export const UNSUPPORTED_PACKAGES: Record<string, string> = {};

export function checkCompatibility(
  detectedSdk: number | null,
  detectedPackages: string[]
): CompatibilityResult {
  const warnings: string[] = [];
  const blockers: string[] = [];

  // Runtime selection
  const runtime = resolveRuntime(detectedSdk);

  // Warn for packages needing attention
  for (const pkg of detectedPackages) {
    if (PACKAGES_REQUIRING_ATTENTION[pkg]) {
      warnings.push(`${pkg}: ${PACKAGES_REQUIRING_ATTENTION[pkg]}`);
    }
    if (UNSUPPORTED_PACKAGES[pkg]) {
      blockers.push(`${pkg}: ${UNSUPPORTED_PACKAGES[pkg]}`);
    }
  }

  // Warn if SDK is unknown
  if (detectedSdk !== null && !EXPO_SDK_RUNTIME_MAP.find((r) => r.expoSdk === detectedSdk)) {
    if (detectedSdk > (EXPO_SDK_RUNTIME_MAP[0]?.expoSdk ?? 0)) {
      warnings.push(
        `Expo SDK ${detectedSdk} is newer than the latest known runtime config (SDK ${EXPO_SDK_RUNTIME_MAP[0]?.expoSdk}). ` +
        `Using the closest known config — builds may behave unexpectedly.`
      );
    } else if (detectedSdk < 48) {
      warnings.push(
        `Expo SDK ${detectedSdk} is older than supported range (SDK 48+). Build may fail.`
      );
    }
  }

  return {
    supported: blockers.length === 0,
    runtime,
    warnings,
    blockers,
  };
}

export function resolveRuntime(expoSdk: number | null): RuntimeSpec {
  if (expoSdk === null) return FALLBACK_RUNTIME;

  // Exact match first
  const exact = EXPO_SDK_RUNTIME_MAP.find((r) => r.expoSdk === expoSdk);
  if (exact) return exact;

  // Nearest lower version (safest)
  const lower = [...EXPO_SDK_RUNTIME_MAP]
    .filter((r) => r.expoSdk <= expoSdk)
    .sort((a, b) => b.expoSdk - a.expoSdk)[0];
  if (lower) return lower;

  return FALLBACK_RUNTIME;
}
