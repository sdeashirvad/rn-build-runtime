import chalk from "chalk";
import * as path from "path";
import { validateEnvironment } from "../lib/validator";
import { parseAppConfig } from "../../../parsers/app-config-parser";
import { listEasProfiles } from "../../../parsers/eas-config-parser";
import { detectDependencies } from "../../../runtime-resolution/dependency-detector";
import { selectRuntime } from "../../../runtime-resolution/runtime-selector";
import { logBus } from "../lib/log-bus";

export async function doctorCommand(): Promise<void> {
  const projectDir = process.cwd();

  console.log(chalk.bold.cyan("\n  rn-build-runtime doctor\n"));
  console.log(chalk.dim(`  Checking environment for: ${projectDir}\n`));

  logBus.reset();

  // ── Environment checks ─────────────────────────────────────────────────────
  console.log(chalk.bold("  Environment\n"));
  const validation = await validateEnvironment(projectDir);

  if (validation.warnings.length > 0) {
    validation.warnings.forEach((w) =>
      console.log(chalk.yellow(`  ⚠ ${w}`))
    );
  }

  // ── Project analysis ───────────────────────────────────────────────────────
  if (validation.appConfig) {
    console.log();
    console.log(chalk.bold("  Project\n"));

    const appConfig = validation.appConfig;
    const row = (label: string, value: string | null) => {
      if (value) console.log(chalk.dim(`  ${label.padEnd(18)}: ${value}`));
    };

    row("Name", appConfig.name);
    row("Version", appConfig.version);
    row("Android package", appConfig.androidPackage);
    row("Expo SDK", appConfig.expoSdk ? `${appConfig.expoSdk}` : null);
    row("Config source", appConfig.configSource);
    row("versionCode", appConfig.versionCode !== null ? String(appConfig.versionCode) : null);

    // ── EAS profiles ─────────────────────────────────────────────────────────
    const profiles = listEasProfiles(projectDir);
    if (profiles.length > 0) {
      console.log();
      console.log(chalk.bold("  EAS Profiles\n"));
      profiles.forEach((p) => console.log(chalk.dim(`  • ${p}`)));
    } else {
      console.log(chalk.dim("\n  No eas.json found — using default build settings"));
    }

    // ── Runtime resolution ────────────────────────────────────────────────────
    console.log();
    console.log(chalk.bold("  Runtime Resolution\n"));
    const deps = detectDependencies(projectDir);
    const resolved = selectRuntime(appConfig.expoSdk, deps);
    console.log(resolved.summary);

    if (resolved.warnings.length > 0) {
      console.log();
      resolved.warnings.forEach((w) =>
        console.log(chalk.yellow(`  ⚠ ${w}`))
      );
    }
    if (resolved.blockers.length > 0) {
      console.log();
      resolved.blockers.forEach((b) =>
        console.log(chalk.red(`  ✗ ${b}`))
      );
    }

    // ── Dependencies ──────────────────────────────────────────────────────────
    if (deps.requiresAttention.length > 0) {
      console.log();
      console.log(chalk.bold("  Package Notes\n"));
      deps.requiresAttention.forEach(({ package: pkg, note }) => {
        console.log(chalk.yellow(`  ⚠ ${pkg}`));
        console.log(chalk.dim(`    ${note}`));
      });
    }

    // ── Summary ───────────────────────────────────────────────────────────────
    console.log();
    if (validation.ok && resolved.compatible) {
      console.log(chalk.bold.green("  ✓ Environment is ready for Android builds\n"));
    } else if (!validation.ok) {
      console.log(chalk.bold.red("  ✗ Environment issues must be resolved before building\n"));
      validation.errors.forEach((e) => console.log(chalk.red(`  • ${e}`)));
      console.log();
    } else {
      console.log(chalk.yellow("  ⚠ Environment is ready but has warnings — builds may succeed\n"));
    }
  } else {
    console.log();
    if (validation.errors.length > 0) {
      console.log(chalk.bold.red("  ✗ Issues detected:\n"));
      validation.errors.forEach((e) => console.log(chalk.red(`  • ${e}`)));
    }
    console.log();
  }

  process.exit(validation.ok ? 0 : 1);
}
