import * as path from "path";
import chalk from "chalk";
import { validateEnvironment } from "../lib/validator";
import { runAndroidBuild } from "../lib/docker-runner";
import { startDashboardServer, openBrowser, getDashboardUrl } from "../lib/server-manager";
import { logBus } from "../lib/log-bus";

export interface BuildCommandOptions {
  type: "apk" | "aab";
  output: string;
  noBrowser: boolean;
}

export async function buildCommand(options: BuildCommandOptions): Promise<void> {
  const projectDir = process.cwd();
  const outputDir = path.resolve(projectDir, options.output);

  console.log(chalk.bold.cyan("\n  rn-build-runtime — Android Build Runtime\n"));
  console.log(chalk.dim(`  Project: ${projectDir}`));
  console.log(chalk.dim(`  Output:  ${outputDir}`));
  console.log(chalk.dim(`  Type:    ${options.type.toUpperCase()}`));
  console.log();

  // Phase: validating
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

  console.log();

  // Phase: starting — launch dashboard
  logBus.setPhase("starting");
  logBus.push("info", "Starting dashboard server...");

  try {
    await startDashboardServer();
    const url = getDashboardUrl();
    logBus.push("success", `Dashboard running at ${url}`);
    console.log(chalk.green(`  ✓ Dashboard running at ${chalk.bold.underline(url)}\n`));

    if (!options.noBrowser) {
      await openBrowser(url);
    }
  } catch (err: any) {
    logBus.push("warn", `Dashboard could not start: ${err.message}`);
    console.log(chalk.yellow(`  ⚠ Dashboard unavailable: ${err.message}\n`));
  }

  // Phase: building
  logBus.setPhase("building");

  try {
    await runAndroidBuild({
      projectDir,
      buildType: options.type,
      outputDir,
    });
  } catch (err: any) {
    console.log(chalk.red(`\n  ✗ Build failed: ${err.message}\n`));
    process.exit(1);
  }
}
