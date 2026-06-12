import { execSync, spawnSync } from "child_process";
import * as fs from "fs";
import * as path from "path";
import chalk from "chalk";
import { logBus } from "./log-bus";

export interface ValidationResult {
  ok: boolean;
  errors: string[];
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

function detectExpoApp(dir: string): { found: boolean; name?: string } {
  const pkgPath = path.join(dir, "package.json");
  if (!fs.existsSync(pkgPath)) return { found: false };

  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
    const deps = {
      ...pkg.dependencies,
      ...pkg.devDependencies,
    };

    const hasExpo = "expo" in deps;
    const hasAppJson = fs.existsSync(path.join(dir, "app.json"));
    const hasAppConfig = fs.existsSync(path.join(dir, "app.config.js")) ||
      fs.existsSync(path.join(dir, "app.config.ts"));

    if (hasExpo && (hasAppJson || hasAppConfig)) {
      return { found: true, name: pkg.name ?? "Expo App" };
    }
  } catch {
    return { found: false };
  }

  return { found: false };
}

export async function validateEnvironment(
  projectDir: string
): Promise<ValidationResult> {
  const errors: string[] = [];

  logBus.push("info", "Running environment checks...");

  // Check Docker binary
  const dockerInstalled = checkCommand("docker");
  if (dockerInstalled) {
    logBus.push("success", "✓ Docker detected");
    console.log(chalk.green("  ✓ Docker detected"));
  } else {
    const msg = "✗ Docker not found — install Docker Desktop from https://www.docker.com/products/docker-desktop";
    logBus.push("error", msg);
    console.log(chalk.red(`  ${msg}`));
    errors.push(msg);
  }

  // Check Docker daemon
  if (dockerInstalled) {
    const daemonRunning = checkDockerDaemon();
    if (daemonRunning) {
      logBus.push("success", "✓ Docker daemon running");
      console.log(chalk.green("  ✓ Docker daemon running"));
    } else {
      const msg = "✗ Docker daemon is not running — start Docker Desktop and try again";
      logBus.push("error", msg);
      console.log(chalk.red(`  ${msg}`));
      errors.push(msg);
    }
  }

  // Detect Expo app
  const expo = detectExpoApp(projectDir);
  if (expo.found) {
    logBus.push("success", `✓ Expo app detected: ${expo.name}`);
    console.log(chalk.green(`  ✓ Expo app detected: ${chalk.bold(expo.name)}`));
  } else {
    const msg = `✗ No Expo app found in ${projectDir} — run this command from your Expo project root`;
    logBus.push("error", msg);
    console.log(chalk.red(`  ${msg}`));
    errors.push(msg);
  }

  return { ok: errors.length === 0, errors };
}
