/**
 * Runtime Selector
 *
 * Orchestrates runtime resolution from project analysis.
 * Takes parsed app config + detected dependencies and returns
 * a concrete RuntimeSpec with a human-readable summary.
 */

import chalk from "chalk";
import { RuntimeSpec } from "./expo-sdk-map";
import { checkCompatibility, resolveRuntime } from "./compatibility-registry";
import { DependencyReport } from "./dependency-detector";
import { logBus } from "../cli/src/lib/log-bus";

export interface ResolvedRuntime {
  spec: RuntimeSpec;
  expoSdk: number | null;
  warnings: string[];
  blockers: string[];
  compatible: boolean;
  summary: string;
}

export function selectRuntime(
  expoSdk: number | null,
  deps: DependencyReport
): ResolvedRuntime {
  const compat = checkCompatibility(expoSdk, deps.allPackages);
  const spec = compat.runtime;

  const lines: string[] = [];
  lines.push(chalk.green("  ✓ Runtime resolved"));
  lines.push(chalk.dim(`      Expo SDK : ${expoSdk !== null ? `SDK ${expoSdk}` : "unknown (using fallback)"}`));
  lines.push(chalk.dim(`      JDK      : ${spec.jdk}`));
  lines.push(chalk.dim(`      SDK      : ${spec.androidSdk}`));
  lines.push(chalk.dim(`      Gradle   : ${spec.gradle}`));
  lines.push(chalk.dim(`      Node     : ${spec.nodeVersion}`));

  if (spec.notes) {
    lines.push(chalk.dim(`      Note     : ${spec.notes}`));
  }

  const summary = lines.join("\n");

  // Emit to log bus
  logBus.push("success", `✓ Runtime resolved — JDK ${spec.jdk} / SDK ${spec.androidSdk} / Gradle ${spec.gradle}`);

  if (compat.warnings.length > 0) {
    compat.warnings.forEach((w) => logBus.push("warn", `⚠ ${w}`));
  }
  if (compat.blockers.length > 0) {
    compat.blockers.forEach((b) => logBus.push("error", `✗ ${b}`));
  }

  return {
    spec,
    expoSdk,
    warnings: compat.warnings,
    blockers: compat.blockers,
    compatible: compat.supported,
    summary,
  };
}

/**
 * Serialise a RuntimeSpec to Docker environment variables
 * so the container can use the resolved values.
 */
export function runtimeToEnv(spec: RuntimeSpec): Record<string, string> {
  return {
    RUNTIME_JDK: String(spec.jdk),
    RUNTIME_ANDROID_SDK: String(spec.androidSdk),
    RUNTIME_BUILD_TOOLS: spec.buildTools,
    RUNTIME_NDK: spec.ndk,
    RUNTIME_GRADLE: spec.gradle,
    RUNTIME_GRADLE_PLUGIN: spec.gradlePlugin,
    RUNTIME_MIN_SDK: String(spec.minSdk),
    RUNTIME_TARGET_SDK: String(spec.targetSdk),
    RUNTIME_COMPILE_SDK: String(spec.compileSdk),
    RUNTIME_NODE: spec.nodeVersion,
  };
}
