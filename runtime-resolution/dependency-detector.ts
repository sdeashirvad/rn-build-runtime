/**
 * Dependency Detector
 *
 * Analyses package.json to detect installed packages and classify them.
 * Used for compatibility hints and diagnostics — NOT for gating builds.
 */

import * as fs from "fs";
import * as path from "path";
import { KNOWN_COMPATIBLE_PACKAGES, PACKAGES_REQUIRING_ATTENTION } from "./compatibility-registry";

export interface DependencyReport {
  allPackages: string[];
  knownCompatible: string[];
  requiresAttention: { package: string; note: string }[];
  expoPackages: string[];
  navigationPackages: string[];
  hasReanimated: boolean;
  hasFirebase: boolean;
  hasCamera: boolean;
  hasMaps: boolean;
  hasRouter: boolean;
}

export function detectDependencies(projectDir: string): DependencyReport {
  const pkgPath = path.join(projectDir, "package.json");

  if (!fs.existsSync(pkgPath)) {
    return emptyReport();
  }

  let pkg: Record<string, unknown>;
  try {
    pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
  } catch {
    return emptyReport();
  }

  const deps: Record<string, string> = {
    ...((pkg.dependencies as Record<string, string>) ?? {}),
    ...((pkg.devDependencies as Record<string, string>) ?? {}),
  };

  const allPackages = Object.keys(deps);

  const knownCompatible = allPackages.filter((p) =>
    KNOWN_COMPATIBLE_PACKAGES.includes(p)
  );

  const requiresAttention = allPackages
    .filter((p) => p in PACKAGES_REQUIRING_ATTENTION)
    .map((p) => ({ package: p, note: PACKAGES_REQUIRING_ATTENTION[p] }));

  const expoPackages = allPackages.filter((p) => p.startsWith("expo-"));

  const navigationPackages = allPackages.filter(
    (p) => p.startsWith("@react-navigation/") || p === "expo-router"
  );

  return {
    allPackages,
    knownCompatible,
    requiresAttention,
    expoPackages,
    navigationPackages,
    hasReanimated: allPackages.includes("react-native-reanimated"),
    hasFirebase:
      allPackages.includes("react-native-firebase") ||
      allPackages.some((p) => p.startsWith("@react-native-firebase/")),
    hasCamera:
      allPackages.includes("expo-camera") ||
      allPackages.includes("react-native-vision-camera"),
    hasMaps:
      allPackages.includes("react-native-maps") ||
      allPackages.includes("expo-maps"),
    hasRouter: allPackages.includes("expo-router"),
  };
}

function emptyReport(): DependencyReport {
  return {
    allPackages: [],
    knownCompatible: [],
    requiresAttention: [],
    expoPackages: [],
    navigationPackages: [],
    hasReanimated: false,
    hasFirebase: false,
    hasCamera: false,
    hasMaps: false,
    hasRouter: false,
  };
}
