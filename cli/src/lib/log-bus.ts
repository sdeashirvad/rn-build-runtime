import { EventEmitter } from "events";

export type LogLevel = "info" | "success" | "warn" | "error" | "build";

export interface LogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  message: string;
}

export type BuildPhase =
  | "idle"
  | "validating"
  | "analyzing"
  | "resolving"
  | "starting"
  | "building"
  | "complete"
  | "failed";

export interface RuntimeMeta {
  expoSdk: number | null;
  jdk: number | null;
  androidSdk: number | null;
  gradle: string | null;
  nodeVersion: string | null;
  profile: string | null;
  buildType: "apk" | "aab" | null;
  signing: boolean;
  appName: string | null;
  appVersion: string | null;
  androidPackage: string | null;
}

export interface BuildState {
  phase: BuildPhase;
  startedAt: string | null;
  completedAt: string | null;
  artifactPath: string | null;
  error: string | null;
  runtimeMeta: RuntimeMeta;
}

const emptyRuntime: RuntimeMeta = {
  expoSdk: null,
  jdk: null,
  androidSdk: null,
  gradle: null,
  nodeVersion: null,
  profile: null,
  buildType: null,
  signing: false,
  appName: null,
  appVersion: null,
  androidPackage: null,
};

class LogBus extends EventEmitter {
  private logs: LogEntry[] = [];
  private state: BuildState = {
    phase: "idle",
    startedAt: null,
    completedAt: null,
    artifactPath: null,
    error: null,
    runtimeMeta: { ...emptyRuntime },
  };

  push(level: LogLevel, message: string): LogEntry {
    const entry: LogEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      level,
      message,
    };
    this.logs.push(entry);
    this.emit("log", entry);
    return entry;
  }

  setPhase(phase: BuildPhase, extra?: Partial<BuildState>) {
    this.state = { ...this.state, phase, ...extra };
    this.emit("state", this.state);
  }

  setRuntimeMeta(meta: Partial<RuntimeMeta>) {
    this.state = {
      ...this.state,
      runtimeMeta: { ...this.state.runtimeMeta, ...meta },
    };
    this.emit("state", this.state);
  }

  getLogs(): LogEntry[] {
    return [...this.logs];
  }

  getState(): BuildState {
    return { ...this.state };
  }

  reset() {
    this.logs = [];
    this.state = {
      phase: "idle",
      startedAt: null,
      completedAt: null,
      artifactPath: null,
      error: null,
      runtimeMeta: { ...emptyRuntime },
    };
  }
}

export const logBus = new LogBus();
