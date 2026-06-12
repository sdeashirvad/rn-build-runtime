import { spawn, ChildProcess } from "child_process";
import * as path from "path";
import chalk from "chalk";

const SERVER_PORT = 4321;
let serverProcess: ChildProcess | null = null;

export async function startDashboardServer(): Promise<void> {
  return new Promise((resolve, reject) => {
    // __dirname at runtime = dist/cli/src/lib — navigate to dist/server/src/index.js
    const serverEntry = path.join(__dirname, "../../../server/src/index.js");

    serverProcess = spawn("node", [serverEntry], {
      env: { ...process.env, PORT: String(SERVER_PORT) },
      stdio: "inherit",
    });

    serverProcess.on("error", (err) => {
      reject(new Error(`Failed to start dashboard server: ${err.message}`));
    });

    // Give the server a moment to bind
    setTimeout(resolve, 1200);
  });
}

export async function openBrowser(url: string): Promise<void> {
  try {
    const { default: open } = await import("open");
    await open(url);
  } catch {
    // Non-fatal — user can open manually
  }
}

export function stopDashboardServer() {
  if (serverProcess) {
    serverProcess.kill();
    serverProcess = null;
  }
}

export function getDashboardUrl(): string {
  return `http://localhost:${SERVER_PORT}`;
}
