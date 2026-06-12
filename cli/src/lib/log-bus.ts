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
  | "starting"
  | "building"
  | "complete"
  | "failed";

export interface BuildState {
  phase: BuildPhase;
  startedAt: string | null;
  completedAt: string | null;
  artifactPath: string | null;
  error: string | null;
}

class LogBus extends EventEmitter {
  private logs: LogEntry[] = [];
  private state: BuildState = {
    phase: "idle",
    startedAt: null,
    completedAt: null,
    artifactPath: null,
    error: null,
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
    };
  }
}

export const logBus = new LogBus();
