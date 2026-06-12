import * as path from "path";
import chalk from "chalk";
import { validateEnvironment } from "../lib/validator";
import { runBuildStrategy } from "../lib/docker-runner";
import { startDashboardServer, openBrowser, getDashboardUrl } from "../lib/server-manager";
import { logBus } from "../lib/log-bus";
import { parseAppConfig, incrementVersionCode } from "../../../parsers/app-config-parser";
import { parseEasConfig } from "../../../parsers/eas-config-parser";
import { detectDependencies } from "../../../runtime-resolution/dependency-detector";
import { selectRuntime } from "../../../runtime-resolution/runtime-selector";
import { createAndroidStrategy } from "../../../build-strategies/android-strategy";
import { validateKeystore, logKeystoreStatus, KeystoreConfig } from "../../../signing/keystore-manager";

export interface BuildCommandOptions {
  type: "apk" | "aab";
  profile: string;
  output: string;
  noBrowser: boolean;
  keystore?: string;
  keystoreAlias?: string;
  keystorePass?: string;
  keyPass?: string;
  autoVersion: boolean;
}

export async function buildCommand(options: BuildCommandOptions): Promise<void> {
  const projectDir = process.cwd();
  const outputDir = path.resolve(projectDir, options.output);

  // ── Header ─────────────────────────────────────────────────────────────────
  console.log(chalk.bold.cyan("\n  rn-build-runtime — Android Build Runtime\n"));
  console.log(chalk.dim(`  Project : ${projectDir}`));
  console.log(chalk.dim(`  Output  : ${outputDir}`));
  console.log(chalk.dim(`  Profile : ${options.profile}`));
  console.log();

  // ── Reset + Phase: validating ──────────────────────────────────────────────
  logBus.reset();
  logBus.setPhase("validating", { startedAt: new Date().toISOString() });
  console.log(chalk.bold("  Validating environment...\n"));

  const validation = await validateEnvironment(projectDir);
  if (!validation.ok) {
    console.log(chalk.red("\n  Environment validation failed:\n"));
    validation.errors.forEach((e) => console.log(chalk.red(`  • ${e}`)));
    console.log();
    process.exit(1);
  }
  if (validation.warnings.length > 0) {
    validation.warnings.forEach((w) => console.log(chalk.yellow(`  ⚠ ${w}`)));
  }
  console.log();

  // ── Phase: analyzing ───────────────────────────────────────────────────────
  logBus.setPhase("analyzing");
  console.log(chalk.bold("  Analyzing project...\n"));

  const appConfig = validation.appConfig ?? parseAppConfig(projectDir);

  // EAS profile
  const { profile: easProfile, found: easFound, easJsonExists } = parseEasConfig(
    projectDir,
    options.profile
  );

  // Resolve build type (CLI flag > eas.json profile > default apk)
  const buildType = options.type ?? easProfile.buildType;

  if (easJsonExists) {
    if (easFound) {
      logBus.push("success", `✓ Build profile: ${options.profile}`);
      console.log(chalk.green(`  ✓ Build profile: ${chalk.bold(options.profile)}`));
    } else {
      logBus.push("warn", `Profile "${options.profile}" not found in eas.json — using defaults`);
      console.log(chalk.yellow(`  ⚠ Profile "${options.profile}" not in eas.json — using defaults`));
    }
  } else {
    console.log(chalk.dim("  No eas.json found — using default build settings"));
  }

  // Auto-version
  let newVersionCode: number | null = null;
  if (options.autoVersion) {
    newVersionCode = incrementVersionCode(projectDir);
    if (newVersionCode !== null) {
      logBus.push("success", `✓ versionCode incremented to ${newVersionCode}`);
      console.log(chalk.green(`  ✓ versionCode incremented to ${newVersionCode}`));
    } else {
      logBus.push("warn", "Could not increment versionCode — app.json not writable");
      console.log(chalk.yellow("  ⚠ Could not increment versionCode"));
    }
  }

  // ── Signing ────────────────────────────────────────────────────────────────
  let keystoreConfig: KeystoreConfig | undefined;

  if (options.keystore) {
    const alias = options.keystoreAlias ?? "";
    const pass = options.keystorePass ?? "";
    const kp: KeystoreConfig = {
      keystorePath: options.keystore,
      keystoreAlias: alias,
      keystorePass: pass,
      keyPass: options.keyPass ?? pass,
    };
    const kv = validateKeystore(kp);
    if (!kv.valid) {
      console.log(chalk.red("\n  Keystore validation failed:\n"));
      kv.errors.forEach((e) => console.log(chalk.red(`  • ${e}`)));
      console.log();
      process.exit(1);
    }
    keystoreConfig = kp;
    console.log();
    logKeystoreStatus(true, options.keystore);
  } else {
    logKeystoreStatus(false);
  }

  // ── Phase: resolving ───────────────────────────────────────────────────────
  logBus.setPhase("resolving");
  console.log();
  console.log(chalk.bold("  Resolving runtime...\n"));

  const deps = detectDependencies(projectDir);
  const resolved = selectRuntime(appConfig.expoSdk, deps);
  console.log(resolved.summary);

  if (!resolved.compatible) {
    console.log(chalk.red("\n  Compatibility blockers:\n"));
    resolved.blockers.forEach((b) => console.log(chalk.red(`  • ${b}`)));
    process.exit(1);
  }

  resolved.warnings.forEach((w) => console.log(chalk.yellow(`  ⚠ ${w}`)));

  // Update dashboard runtime metadata
  logBus.setRuntimeMeta({
    expoSdk: appConfig.expoSdk,
    jdk: resolved.spec.jdk,
    androidSdk: resolved.spec.androidSdk,
    gradle: resolved.spec.gradle,
    nodeVersion: resolved.spec.nodeVersion,
    profile: options.profile,
    buildType,
    signing: !!keystoreConfig,
    appName: appConfig.name,
    appVersion: appConfig.version,
    androidPackage: appConfig.androidPackage,
  });

  // ── Build strategy ─────────────────────────────────────────────────────────
  const strategy = createAndroidStrategy({
    projectDir,
    outputDir,
    buildType,
    runtime: resolved.spec,
    appConfig,
    easProfile,
    deps,
    keystore: keystoreConfig,
    autoVersion: options.autoVersion,
    newVersionCode,
  });

  console.log();
  console.log(chalk.bold("  Build plan:\n"));
  strategy.summary.forEach((line) => console.log(chalk.dim(line)));

  // ── Phase: starting — launch dashboard ────────────────────────────────────
  console.log();
  logBus.setPhase("starting");
  logBus.push("info", "Starting dashboard server...");

  try {
    await startDashboardServer();
    const url = getDashboardUrl();
    logBus.push("success", `Dashboard running at ${url}`);
    console.log(chalk.green(`\n  ✓ Dashboard: ${chalk.bold.underline(url)}\n`));
    if (!options.noBrowser) await openBrowser(url);
  } catch (err: any) {
    logBus.push("warn", `Dashboard unavailable: ${err.message}`);
    console.log(chalk.yellow(`  ⚠ Dashboard unavailable: ${err.message}\n`));
  }

  // ── Phase: building ────────────────────────────────────────────────────────
  logBus.setPhase("building");

  try {
    await runBuildStrategy(strategy, projectDir, outputDir);
  } catch (err: any) {
    console.log(chalk.red(`\n  ✗ Build failed: ${err.message}\n`));
    process.exit(1);
  }
}
