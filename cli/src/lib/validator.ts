import { execSync, spawnSync } from "child_process";
import * as fs from "fs";
import * as path from "path";
import chalk from "chalk";
import { logBus } from "./log-bus";
import { parseAppConfig, ExpoConfig } from "../../../parsers/app-config-parser";

export interface ValidationResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
  appConfig: ExpoConfig | null;
}

function checkCommand(cmd: string): boolean {
  try {
    execSync(`${cmd} --version`, { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function checkDockerDaemon(): boolean {
  const result = spawnSync("docker", ["info"], { stdio: "ignore" });
  return result.status === 0;
}

export async function validateEnvironment(
  projectDir: string
): Promise<ValidationResult> {
  const errors: string[] = [];
  const warnings: string[] = [];
  let appConfig: ExpoConfig | null = null;

  logBus.push("info", "Running environment checks...");

  // ── Docker binary ──────────────────────────────────────────────────────────
  const dockerInstalled = checkCommand("docker");
  if (dockerInstalled) {
    logBus.push("success", "✓ Docker detected");
    console.log(chalk.green("  ✓ Docker detected"));
  } else {
    const msg = "Docker not found — install Docker Desktop: https://www.docker.com/products/docker-desktop";
    logBus.push("error", `✗ ${msg}`);
    console.log(chalk.red(`  ✗ ${msg}`));
    errors.push(msg);
  }

  // ── Docker daemon ──────────────────────────────────────────────────────────
  if (dockerInstalled) {
    const daemonRunning = checkDockerDaemon();
    if (daemonRunning) {
      logBus.push("success", "✓ Docker daemon running");
      console.log(chalk.green("  ✓ Docker daemon running"));
    } else {
      const msg = "Docker daemon is not running — open Docker Desktop and wait for it to start";
      logBus.push("error", `✗ ${msg}`);
      console.log(chalk.red(`  ✗ ${msg}`));
      errors.push(msg);
    }
  }

  // ── Expo project detection ─────────────────────────────────────────────────
  const pkgPath = path.join(projectDir, "package.json");
  const hasPackageJson = fs.existsSync(pkgPath);

  if (!hasPackageJson) {
    const msg = `No package.json found in ${projectDir} — run this command from your Expo project root`;
    logBus.push("error", `✗ ${msg}`);
    console.log(chalk.red(`  ✗ ${msg}`));
    errors.push(msg);
  } else {
    let pkg: Record<string, unknown> = {};
    try {
      pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
    } catch { /* ignore */ }

    const deps = {
      ...((pkg.dependencies as Record<string, string>) ?? {}),
      ...((pkg.devDependencies as Record<string, string>) ?? {}),
    };

    const hasExpo = "expo" in deps;
    const hasAppJson = fs.existsSync(path.join(projectDir, "app.json"));
    const hasAppConfig =
      fs.existsSync(path.join(projectDir, "app.config.js")) ||
      fs.existsSync(path.join(projectDir, "app.config.ts"));

    if (hasExpo && (hasAppJson || hasAppConfig)) {
      // Parse config
      appConfig = parseAppConfig(projectDir);
      logBus.push("success", `✓ Expo app detected: ${appConfig.name}`);
      console.log(chalk.green(`  ✓ Expo app detected: ${chalk.bold(appConfig.name)}`));

      if (appConfig.expoSdk) {
        logBus.push("info", `  Expo SDK: ${appConfig.expoSdk}`);
        console.log(chalk.dim(`    SDK: ${appConfig.expoSdk}`));
      }
      if (appConfig.androidPackage) {
        console.log(chalk.dim(`    Package: ${appConfig.androidPackage}`));
      }
    } else {
      const msg = `No Expo app detected in ${projectDir} — ensure "expo" is in package.json dependencies and app.json exists`;
      logBus.push("error", `✗ ${msg}`);
      console.log(chalk.red(`  ✗ ${msg}`));
      errors.push(msg);
    }
  }

  // ── Node.js ────────────────────────────────────────────────────────────────
  if (checkCommand("node")) {
    logBus.push("success", "✓ Node.js detected");
    console.log(chalk.green("  ✓ Node.js detected"));
  } else {
    warnings.push("node not found in PATH inside container — may cause issues");
  }

  return { ok: errors.length === 0, errors, warnings, appConfig };
}
