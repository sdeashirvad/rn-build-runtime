/**
 * Android Runtime Configuration
 *
 * Defines the Docker image spec and build parameters for the
 * Android build runtime. Future runtimes (iOS, Web) would live
 * as separate files in this directory.
 */

export interface AndroidRuntimeConfig {
  imageName: string;
  dockerfileDir: string;
  supportedBuildTypes: ("apk" | "aab")[];
  containerWorkspace: string;
  containerDist: string;
  buildScript: string;
  defaultBuildType: "apk" | "aab";
  description: string;
}

export const androidRuntime: AndroidRuntimeConfig = {
  imageName: "rn-build-runtime:android",
  dockerfileDir: "docker",
  supportedBuildTypes: ["apk", "aab"],
  containerWorkspace: "/workspace",
  containerDist: "/dist",
  buildScript: "/scripts/build-android.sh",
  defaultBuildType: "apk",
  description: "Ubuntu 22.04 + OpenJDK 17 + Android SDK 34 + Gradle 8.6 + Node.js 20",
};

export type SupportedPlatform = "android"; // extend for future: "ios" | "web"

export const SUPPORTED_PLATFORMS: SupportedPlatform[] = ["android"];
