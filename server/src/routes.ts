import { Router } from "express";
import { sseHandler } from "./sse";
import { logBus } from "../../cli/src/lib/log-bus";

const router = Router();

// ── Server-Sent Events stream ─────────────────────────────────────────────────
router.get("/events", sseHandler);

// ── Build state ───────────────────────────────────────────────────────────────
router.get("/api/status", (_req, res) => {
  res.json(logBus.getState());
});

// ── Full log history ──────────────────────────────────────────────────────────
router.get("/api/logs", (_req, res) => {
  res.json(logBus.getLogs());
});

// ── Runtime metadata ──────────────────────────────────────────────────────────
router.get("/api/runtime", (_req, res) => {
  const state = logBus.getState();
  res.json({
    tool: {
      name: "rn-build-runtime",
      version: "1.0.0",
      nodeVersion: process.version,
      uptime: Math.floor(process.uptime()),
    },
    build: {
      ...state.runtimeMeta,
      phase: state.phase,
      artifactPath: state.artifactPath,
    },
  });
});

// ── Health check ──────────────────────────────────────────────────────────────
router.get("/api/health", (_req, res) => {
  res.json({ ok: true, ts: new Date().toISOString() });
});

export default router;
