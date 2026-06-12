/**
 * EAS Config Parser
 *
 * Parses eas.json to resolve build profiles.
 * Used to determine build type, env config, and release settings
 * without requiring the EAS CLI or cloud infrastructure.
 */

import * as fs from "fs";
import * as path from "path";

export type BuildType = "apk" | "aab";

export interface EasBuildProfile {
  name: string;
  buildType: BuildType;
  distribution: "store" | "internal" | "simulator";
  releaseChannel: string | null;
  channel: string | null;
  env: Record<string, string>;
  android: Record<string, unknown>;
  withoutCredentials: boolean;
}

interface RawEasProfile {
  distribution?: string;
  releaseChannel?: string;
  channel?: string;
  env?: Record<string, string>;
  android?: {
    buildType?: string;
    distribution?: string;
    releaseChannel?: string;
    channel?: string;
    withoutCredentials?: boolean;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

const DEFAULT_PROFILE: EasBuildProfile = {
  name: "default",
  buildType: "apk",
  distribution: "internal",
  releaseChannel: null,
  channel: null,
  env: {},
  android: {},
  withoutCredentials: true,
};

export function parseEasConfig(
  projectDir: string,
  profileName: string
): { profile: EasBuildProfile; found: boolean; easJsonExists: boolean } {
  const easPath = path.join(projectDir, "eas.json");

  if (!fs.existsSync(easPath)) {
    return {
      profile: { ...DEFAULT_PROFILE, name: profileName },
      found: false,
      easJsonExists: false,
    };
  }

  let raw: Record<string, Record<string, RawEasProfile>>;
  try {
    raw = JSON.parse(fs.readFileSync(easPath, "utf-8"));
  } catch {
    return {
      profile: { ...DEFAULT_PROFILE, name: profileName },
      found: false,
      easJsonExists: true,
    };
  }

  const buildProfiles = raw.build ?? {};
  const rawProfile = buildProfiles[profileName] as RawEasProfile | undefined;

  if (!rawProfile) {
    return {
      profile: { ...DEFAULT_PROFILE, name: profileName },
      found: false,
      easJsonExists: true,
    };
  }

  // Merge top-level + android-specific settings
  const android = rawProfile.android ?? {};
  const distribution = (
    android.distribution ?? rawProfile.distribution ?? "internal"
  ) as EasBuildProfile["distribution"];

  const rawBuildType =
    (android.buildType as string | undefined) ??
    (distribution === "store" ? "aab" : "apk");
  const buildType: BuildType =
    rawBuildType === "aab" ? "aab" : "apk";

  return {
    profile: {
      name: profileName,
      buildType,
      distribution,
      releaseChannel:
        (android.releaseChannel as string) ??
        rawProfile.releaseChannel ??
        null,
      channel:
        (android.channel as string) ?? rawProfile.channel ?? null,
      env: { ...(rawProfile.env ?? {}) },
      android: android as Record<string, unknown>,
      withoutCredentials:
        typeof android.withoutCredentials === "boolean"
          ? android.withoutCredentials
          : true,
    },
    found: true,
    easJsonExists: true,
  };
}

export function listEasProfiles(projectDir: string): string[] {
  const easPath = path.join(projectDir, "eas.json");
  if (!fs.existsSync(easPath)) return [];

  try {
    const raw = JSON.parse(fs.readFileSync(easPath, "utf-8"));
    return Object.keys(raw.build ?? {});
  } catch {
    return [];
  }
}
