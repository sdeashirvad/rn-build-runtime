/**
 * App Config Parser
 *
 * Parses app.json / app.config.js to extract Expo project metadata.
 * Provides the resolved config to the runtime selector and build strategy.
 */

import * as fs from "fs";
import * as path from "path";

export interface ExpoConfig {
  name: string;
  slug: string;
  version: string;
  androidPackage: string | null;
  versionCode: number | null;
  expoSdk: number | null;
  expoSdkString: string | null;
  scheme: string | null;
  orientation: string | null;
  icon: string | null;
  adaptiveIcon: string | null;
  permissions: string[];
  configSource: "app.json" | "app.config.js" | "app.config.ts" | "unknown";
  rawAndroid: Record<string, unknown>;
  raw: Record<string, unknown>;
}

function extractSdkVersion(sdkString: string | undefined): number | null {
  if (!sdkString) return null;
  // "~52.0.0", "^52.1.0", "52.0.0", "53.0.0-beta.1"
  const match = sdkString.replace(/[~^]/, "").match(/^(\d+)/);
  return match ? parseInt(match[1], 10) : null;
}

function resolveAppJson(projectDir: string): Record<string, unknown> | null {
  const appJsonPath = path.join(projectDir, "app.json");
  if (!fs.existsSync(appJsonPath)) return null;

  try {
    const raw = JSON.parse(fs.readFileSync(appJsonPath, "utf-8"));
    // app.json wraps config in "expo" key
    return (raw.expo as Record<string, unknown>) ?? raw;
  } catch {
    return null;
  }
}

function resolvePackageExpoVersion(projectDir: string): string | null {
  const pkgPath = path.join(projectDir, "package.json");
  if (!fs.existsSync(pkgPath)) return null;

  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
    return (
      (pkg.dependencies?.expo as string) ??
      (pkg.devDependencies?.expo as string) ??
      null
    );
  } catch {
    return null;
  }
}

export function parseAppConfig(projectDir: string): ExpoConfig {
  const defaults: ExpoConfig = {
    name: "unknown",
    slug: "unknown",
    version: "1.0.0",
    androidPackage: null,
    versionCode: null,
    expoSdk: null,
    expoSdkString: null,
    scheme: null,
    orientation: null,
    icon: null,
    adaptiveIcon: null,
    permissions: [],
    configSource: "unknown",
    rawAndroid: {},
    raw: {},
  };

  let configSource: ExpoConfig["configSource"] = "unknown";
  let rawConfig: Record<string, unknown> | null = null;

  // Try app.json first
  if (fs.existsSync(path.join(projectDir, "app.json"))) {
    rawConfig = resolveAppJson(projectDir);
    configSource = "app.json";
  } else if (fs.existsSync(path.join(projectDir, "app.config.js"))) {
    configSource = "app.config.js";
    // Can't safely eval — return partial config
    rawConfig = null;
  } else if (fs.existsSync(path.join(projectDir, "app.config.ts"))) {
    configSource = "app.config.ts";
    rawConfig = null;
  }

  if (!rawConfig) {
    // Try to get SDK version from package.json at least
    const sdkStr = resolvePackageExpoVersion(projectDir);
    const expoSdk = extractSdkVersion(sdkStr ?? undefined);
    return { ...defaults, configSource, expoSdk, expoSdkString: sdkStr };
  }

  // SDK version — prefer sdkVersion in config, fall back to package.json
  const configSdkStr = rawConfig.sdkVersion as string | undefined;
  const pkgSdkStr = resolvePackageExpoVersion(projectDir);
  const sdkStr = configSdkStr ?? pkgSdkStr ?? undefined;
  const expoSdk = extractSdkVersion(sdkStr);

  const android = (rawConfig.android as Record<string, unknown>) ?? {};
  const adaptiveIconObj = android.adaptiveIcon as Record<string, unknown> | undefined;

  return {
    name: (rawConfig.name as string) ?? defaults.name,
    slug: (rawConfig.slug as string) ?? defaults.slug,
    version: (rawConfig.version as string) ?? defaults.version,
    androidPackage: (android.package as string) ?? null,
    versionCode: typeof android.versionCode === "number" ? android.versionCode : null,
    expoSdk,
    expoSdkString: sdkStr ?? null,
    scheme: (rawConfig.scheme as string) ?? null,
    orientation: (rawConfig.orientation as string) ?? null,
    icon: (rawConfig.icon as string) ?? null,
    adaptiveIcon: (adaptiveIconObj?.foregroundImage as string) ?? null,
    permissions: (android.permissions as string[]) ?? [],
    configSource,
    rawAndroid: android,
    raw: rawConfig,
  };
}

/**
 * Increment the versionCode in app.json and write it back.
 * Returns the new versionCode.
 */
export function incrementVersionCode(projectDir: string): number | null {
  const appJsonPath = path.join(projectDir, "app.json");
  if (!fs.existsSync(appJsonPath)) return null;

  try {
    const raw = JSON.parse(fs.readFileSync(appJsonPath, "utf-8"));
    const expoSection = raw.expo ?? raw;

    if (!expoSection.android) expoSection.android = {};
    const current = typeof expoSection.android.versionCode === "number"
      ? expoSection.android.versionCode
      : 0;

    const next = current + 1;
    expoSection.android.versionCode = next;

    // Write back — preserve the original top-level structure
    if (raw.expo) raw.expo = expoSection;
    fs.writeFileSync(appJsonPath, JSON.stringify(raw, null, 2) + "\n", "utf-8");

    return next;
  } catch {
    return null;
  }
}
