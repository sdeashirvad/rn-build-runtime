/**
 * Expo SDK → Runtime Compatibility Map
 *
 * Central source of truth for which JDK, Android SDK, and Gradle versions
 * are required/recommended for each Expo SDK release.
 *
 * Keep this updated as Expo publishes new SDK versions.
 * Source: https://docs.expo.dev/workflow/android-studio-emulator/
 */

export interface RuntimeSpec {
  expoSdk: number;
  jdk: 17 | 21;
  androidSdk: number;
  buildTools: string;
  ndk: string;
  gradle: string;
  gradlePlugin: string;
  minSdk: number;
  targetSdk: number;
  compileSdk: number;
  nodeVersion: "18" | "20";
  notes?: string;
}

/**
 * Ordered from newest to oldest SDK.
 * Runtime selector will pick the first matching entry >= detected SDK.
 */
export const EXPO_SDK_RUNTIME_MAP: RuntimeSpec[] = [
  {
    expoSdk: 53,
    jdk: 17,
    androidSdk: 35,
    buildTools: "35.0.0",
    ndk: "26.1.10909125",
    gradle: "8.10",
    gradlePlugin: "8.7.0",
    minSdk: 24,
    targetSdk: 35,
    compileSdk: 35,
    nodeVersion: "20",
    notes: "Expo SDK 53 — Android 15 target",
  },
  {
    expoSdk: 52,
    jdk: 17,
    androidSdk: 35,
    buildTools: "34.0.0",
    ndk: "25.2.9519653",
    gradle: "8.6",
    gradlePlugin: "8.3.2",
    minSdk: 24,
    targetSdk: 34,
    compileSdk: 35,
    nodeVersion: "20",
    notes: "Expo SDK 52 — stable production target",
  },
  {
    expoSdk: 51,
    jdk: 17,
    androidSdk: 34,
    buildTools: "34.0.0",
    ndk: "25.1.8937393",
    gradle: "8.3",
    gradlePlugin: "8.2.1",
    minSdk: 23,
    targetSdk: 34,
    compileSdk: 34,
    nodeVersion: "20",
    notes: "Expo SDK 51",
  },
  {
    expoSdk: 50,
    jdk: 17,
    androidSdk: 34,
    buildTools: "34.0.0",
    ndk: "25.1.8937393",
    gradle: "8.2",
    gradlePlugin: "8.1.4",
    minSdk: 23,
    targetSdk: 34,
    compileSdk: 34,
    nodeVersion: "18",
    notes: "Expo SDK 50",
  },
  {
    expoSdk: 49,
    jdk: 17,
    androidSdk: 33,
    buildTools: "33.0.0",
    ndk: "23.1.7779620",
    gradle: "8.0",
    gradlePlugin: "8.1.0",
    minSdk: 23,
    targetSdk: 33,
    compileSdk: 33,
    nodeVersion: "18",
    notes: "Expo SDK 49 — last SDK before SDK 50 modernisation",
  },
  {
    expoSdk: 48,
    jdk: 17,
    androidSdk: 33,
    buildTools: "33.0.0",
    ndk: "23.1.7779620",
    gradle: "7.6",
    gradlePlugin: "7.4.2",
    minSdk: 21,
    targetSdk: 33,
    compileSdk: 33,
    nodeVersion: "18",
    notes: "Expo SDK 48",
  },
];

/** Fallback for unknown/future SDK versions */
export const FALLBACK_RUNTIME: RuntimeSpec = {
  expoSdk: 0,
  jdk: 17,
  androidSdk: 35,
  buildTools: "34.0.0",
  ndk: "25.2.9519653",
  gradle: "8.6",
  gradlePlugin: "8.3.2",
  minSdk: 24,
  targetSdk: 34,
  compileSdk: 35,
  nodeVersion: "20",
  notes: "Fallback runtime — using latest known-good config",
};
