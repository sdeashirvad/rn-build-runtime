import { Router } from "express";
import { sseHandler } from "./sse";
import { logBus } from "../../cli/src/lib/log-bus";

const router = Router();

// Server-Sent Events stream
router.get("/events", sseHandler);

// Current build state
router.get("/api/status", (_req, res) => {
  res.json(logBus.getState());
});

// Full log history
router.get("/api/logs", (_req, res) => {
  res.json(logBus.getLogs());
});

// Runtime metadata
router.get("/api/runtime", (_req, res) => {
  res.json({
    name: "rn-build-runtime",
    version: "1.0.0",
    platform: "Android",
    dockerImage: "rn-build-runtime:android",
    nodeVersion: process.version,
    uptime: Math.floor(process.uptime()),
  });
});

export default router;
