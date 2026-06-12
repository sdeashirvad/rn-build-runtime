/**
 * Android Build Strategy
 *
 * Encapsulates the complete build plan for an Android target:
 * - resolved runtime spec
 * - Docker arguments
 * - environment variables
 * - artifact expectations
 *
 * The strategy is produced by analysing the project and
 * passed to the docker-runner for execution.
 */

import * as path from "path";
import { RuntimeSpec } from "../runtime-resolution/expo-sdk-map";
import { ExpoConfig } from "../parsers/app-config-parser";
import { EasBuildProfile } from "../parsers/eas-config-parser";
import { DependencyReport } from "../runtime-resolution/dependency-detector";
import { KeystoreConfig, getKeystoreDockerFlags } from "../signing/keystore-manager";

export type BuildType = "apk" | "aab";

export interface AndroidBuildStrategy {
  /** Docker image to use */
  imageName: string;
  /** Environment variables passed to container */
  env: Record<string, string>;
  /** Additional volume mounts [-v flags] */
  volumes: string[];
  /** Expected artifact extension */
  artifactExt: ".apk" | ".aab";
  /** Human-readable summary of the strategy */
  summary: string[];
  /** Whether signing is enabled */
  signing: boolean;
}

export interface BuildStrategyInput {
  projectDir: string;
  outputDir: string;
  buildType: BuildType;
  runtime: RuntimeSpec;
  appConfig: ExpoConfig;
  easProfile: EasBuildProfile;
  deps: DependencyReport;
  keystore?: KeystoreConfig;
  autoVersion?: boolean;
  newVersionCode?: number | null;
}

const IMAGE_NAME = "rn-build-runtime:android";

export function createAndroidStrategy(input: BuildStrategyInput): AndroidBuildStrategy {
  const {
    buildType,
    runtime,
    appConfig,
    easProfile,
    keystore,
    autoVersion,
    newVersionCode,
  } = input;

  const env: Record<string, string> = {
    BUILD_TYPE: buildType,
    CI: "true",
    // Runtime spec
    RUNTIME_JDK: String(runtime.jdk),
    RUNTIME_ANDROID_SDK: String(runtime.androidSdk),
    RUNTIME_BUILD_TOOLS: runtime.buildTools,
    RUNTIME_NDK: runtime.ndk,
    RUNTIME_GRADLE: runtime.gradle,
    RUNTIME_GRADLE_PLUGIN: runtime.gradlePlugin,
    RUNTIME_MIN_SDK: String(runtime.minSdk),
    RUNTIME_TARGET_SDK: String(runtime.targetSdk),
    RUNTIME_COMPILE_SDK: String(runtime.compileSdk),
    RUNTIME_NODE: runtime.nodeVersion,
    // App metadata
    APP_NAME: appConfig.name,
    APP_VERSION: appConfig.version,
    ...(appConfig.androidPackage ? { APP_PACKAGE: appConfig.androidPackage } : {}),
    // Build profile env overrides
    ...easProfile.env,
    // Auto-version
    ...(autoVersion && newVersionCode
      ? { AUTO_VERSION_CODE: String(newVersionCode) }
      : {}),
  };

  const volumes: string[] = [];
  let signing = false;

  // Keystore signing
  if (keystore) {
    const flags = getKeystoreDockerFlags(keystore);
    volumes.push(...flags.volumes);
    Object.assign(env, flags.env);
    signing = true;
  } else {
    env.SIGNING_ENABLED = "false";
  }

  const summary: string[] = [
    `  App       : ${appConfig.name} (${appConfig.androidPackage ?? "package not set"})`,
    `  Version   : ${appConfig.version}${newVersionCode ? ` (versionCode → ${newVersionCode})` : ""}`,
    `  Profile   : ${easProfile.name}`,
    `  Build     : ${buildType.toUpperCase()}`,
    `  Runtime   : JDK ${runtime.jdk} / SDK ${runtime.androidSdk} / Gradle ${runtime.gradle}`,
    `  Signing   : ${signing ? "enabled" : "disabled (unsigned)"}`,
  ];

  return {
    imageName: IMAGE_NAME,
    env,
    volumes,
    artifactExt: buildType === "aab" ? ".aab" : ".apk",
    summary,
    signing,
  };
}

/**
 * Produces the docker run argument list from a strategy.
 */
export function strategyToDockerArgs(
  strategy: AndroidBuildStrategy,
  projectDir: string,
  outputDir: string,
  containerName: string
): string[] {
  const args: string[] = [
    "run",
    "--rm",
    "--name", containerName,
    "-v", `${projectDir}:/workspace`,
    "-v", `${outputDir}:/dist`,
  ];

  // Additional volumes (e.g. keystore)
  for (const vol of strategy.volumes) {
    args.push("-v", vol);
  }

  // Environment variables
  for (const [key, val] of Object.entries(strategy.env)) {
    args.push("-e", `${key}=${val}`);
  }

  args.push(strategy.imageName);
  args.push("/scripts/build-android.sh");

  return args;
}
