import { spawn } from "child_process";
import * as path from "path";
import * as fs from "fs";
import chalk from "chalk";
import { logBus } from "./log-bus";

const IMAGE_NAME = "rn-build-runtime:android";
const DOCKERFILE_PATH = path.join(__dirname, "../../../docker/Dockerfile");

export interface DockerBuildOptions {
  projectDir: string;
  buildType: "apk" | "aab";
  outputDir: string;
}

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
  console.log(chalk.cyan("  Building Docker image — this takes a few minutes on first run..."));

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

export async function runAndroidBuild(options: DockerBuildOptions): Promise<void> {
  const { projectDir, buildType, outputDir } = options;

  // Ensure output dir exists
  fs.mkdirSync(outputDir, { recursive: true });

  // Build image if not present
  const exists = await imageExists();
  if (!exists) {
    await buildImage();
  } else {
    logBus.push("info", "✓ Docker image found (cached)");
    console.log(chalk.green("  ✓ Docker image found (cached)"));
  }

  logBus.push("info", `Starting Android ${buildType.toUpperCase()} build...`);
  console.log(chalk.cyan(`\n  Starting Android ${buildType.toUpperCase()} build...\n`));

  return new Promise((resolve, reject) => {
    const containerName = `rn-build-${Date.now()}`;

    const args = [
      "run",
      "--rm",
      "--name", containerName,
      "-v", `${projectDir}:/workspace`,
      "-v", `${outputDir}:/dist`,
      "-e", `BUILD_TYPE=${buildType}`,
      "-e", "CI=true",
      IMAGE_NAME,
      "/scripts/build-android.sh",
    ];

    const proc = spawn("docker", args, { stdio: "pipe" });

    proc.stdout?.on("data", (data: Buffer) => {
      const lines = data.toString().split("\n");
      lines.forEach((line) => {
        const trimmed = line.trim();
        if (!trimmed) return;
        logBus.push("build", trimmed);
        console.log(chalk.dim(`  ${trimmed}`));
      });
    });

    proc.stderr?.on("data", (data: Buffer) => {
      const lines = data.toString().split("\n");
      lines.forEach((line) => {
        const trimmed = line.trim();
        if (!trimmed) return;
        // Gradle often writes progress to stderr — keep as build level
        logBus.push("build", trimmed);
        console.log(chalk.dim(`  ${trimmed}`));
      });
    });

    proc.on("close", (code) => {
      if (code === 0) {
        const artifact = findArtifact(outputDir, buildType);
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
        const msg = `Build failed with exit code ${code}`;
        logBus.push("error", `✗ ${msg}`);
        logBus.setPhase("failed", { error: msg });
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

function findArtifact(outputDir: string, buildType: "apk" | "aab"): string | null {
  try {
    const ext = buildType === "apk" ? ".apk" : ".aab";
    const files = fs.readdirSync(outputDir);
    return files.find((f) => f.endsWith(ext)) ?? null;
  } catch {
    return null;
  }
}
