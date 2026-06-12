import { spawn } from "child_process";
import * as fs from "fs";
import * as path from "path";
import chalk from "chalk";
import { logBus } from "./log-bus";
import { AndroidBuildStrategy, strategyToDockerArgs } from "../../../build-strategies/android-strategy";
import { analyzeError, formatDiagnosticReport } from "../../../diagnostics/error-analyzer";

const IMAGE_NAME = "rn-build-runtime:android";
const DOCKERFILE_PATH = path.join(__dirname, "../../../docker/Dockerfile");

async function imageExists(): Promise<boolean> {
  return new Promise((resolve) => {
    const proc = spawn("docker", ["image", "inspect", IMAGE_NAME], {
      stdio: "ignore",
    });
    proc.on("close", (code) => resolve(code === 0));
  });
}

async function buildImage(): Promise<void> {
  logBus.push("info", "Building Android runtime Docker image (first run — this may take a few minutes)...");
  console.log(chalk.cyan("\n  Building Docker image — this takes a few minutes on first run...\n"));

  return new Promise((resolve, reject) => {
    const dockerDir = path.dirname(DOCKERFILE_PATH);
    const proc = spawn("docker", ["build", "-t", IMAGE_NAME, dockerDir], {
      stdio: "pipe",
    });

    proc.stdout?.on("data", (data: Buffer) => {
      const line = data.toString().trim();
      if (line) logBus.push("build", line);
    });
    proc.stderr?.on("data", (data: Buffer) => {
      const line = data.toString().trim();
      if (line) logBus.push("build", line);
    });

    proc.on("close", (code) => {
      if (code === 0) {
        logBus.push("success", "✓ Docker image ready");
        resolve();
      } else {
        reject(new Error(`Docker image build failed with exit code ${code}`));
      }
    });
    proc.on("error", (err) => reject(err));
  });
}

function findArtifact(outputDir: string, ext: ".apk" | ".aab"): string | null {
  try {
    const files = fs.readdirSync(outputDir);
    return files.find((f) => f.endsWith(ext)) ?? null;
  } catch {
    return null;
  }
}

export async function runBuildStrategy(
  strategy: AndroidBuildStrategy,
  projectDir: string,
  outputDir: string
): Promise<void> {
  // Ensure output dir exists
  fs.mkdirSync(outputDir, { recursive: true });

  // Build image if not cached
  const exists = await imageExists();
  if (!exists) {
    await buildImage();
  } else {
    logBus.push("info", "✓ Docker image found (cached)");
    console.log(chalk.green("  ✓ Docker image found (cached)"));
  }

  logBus.push("info", `Starting Android ${strategy.env.BUILD_TYPE?.toUpperCase() ?? "APK"} build...`);
  console.log(chalk.cyan(`\n  Starting Android build...\n`));

  const containerName = `rn-build-${Date.now()}`;
  const args = strategyToDockerArgs(strategy, projectDir, outputDir, containerName);

  // Collect log lines for error analysis
  const buildLines: string[] = [];

  return new Promise((resolve, reject) => {
    const proc = spawn("docker", args, { stdio: "pipe" });

    const handleLine = (line: string) => {
      if (!line.trim()) return;
      buildLines.push(line);
      logBus.push("build", line);
      console.log(chalk.dim(`  ${line}`));
    };

    proc.stdout?.on("data", (data: Buffer) => {
      data.toString().split("\n").forEach(handleLine);
    });
    proc.stderr?.on("data", (data: Buffer) => {
      data.toString().split("\n").forEach(handleLine);
    });

    proc.on("close", (code) => {
      if (code === 0) {
        const artifact = findArtifact(outputDir, strategy.artifactExt);
        if (artifact) {
          const artifactPath = path.join(outputDir, artifact);
          logBus.push("success", `✓ Build complete! Artifact: ${artifactPath}`);
          logBus.setPhase("complete", {
            completedAt: new Date().toISOString(),
            artifactPath,
          });
          console.log(chalk.bold.green(`\n  ✓ Build complete!`));
          console.log(chalk.green(`  Artifact: ${artifactPath}\n`));
        } else {
          logBus.push("warn", "Build finished but no artifact found in /dist");
          logBus.setPhase("complete", { completedAt: new Date().toISOString() });
        }
        resolve();
      } else {
        // Run diagnostics
        const report = analyzeError(buildLines);
        if (report) {
          console.log(formatDiagnosticReport(report));
          logBus.push("error", `Diagnostic: [${report.category}] ${report.title}`);
          logBus.push("error", `Suggestion: ${report.suggestion}`);
        }

        const msg = `Build failed with exit code ${code}`;
        logBus.push("error", `✗ ${msg}`);
        logBus.setPhase("failed", { error: report ? `${report.title}: ${report.description}` : msg });
        reject(new Error(msg));
      }
    });

    proc.on("error", (err) => {
      logBus.push("error", `Docker error: ${err.message}`);
      logBus.setPhase("failed", { error: err.message });
      reject(err);
    });
  });
}
