import { Request, Response } from "express";
import { logBus, LogEntry, BuildState } from "../../cli/src/lib/log-bus";

interface SSEClient {
  id: string;
  res: Response;
}

const clients: SSEClient[] = [];

function removeClient(id: string) {
  const idx = clients.findIndex((c) => c.id === id);
  if (idx !== -1) clients.splice(idx, 1);
}

function sendToClient(client: SSEClient, event: string, data: unknown) {
  try {
    client.res.write(`event: ${event}\n`);
    client.res.write(`data: ${JSON.stringify(data)}\n\n`);
  } catch {
    removeClient(client.id);
  }
}

function broadcast(event: string, data: unknown) {
  clients.forEach((client) => sendToClient(client, event, data));
}

// Wire up log bus → SSE broadcast
logBus.on("log", (entry: LogEntry) => broadcast("log", entry));
logBus.on("state", (state: BuildState) => broadcast("state", state));

export function sseHandler(req: Request, res: Response) {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  const clientId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const client: SSEClient = { id: clientId, res };
  clients.push(client);

  // Send current state + log history to newly connected client
  const state = logBus.getState();
  const logs = logBus.getLogs();

  sendToClient(client, "state", state);
  logs.forEach((entry) => sendToClient(client, "log", entry));

  // Heartbeat every 15 seconds to keep connection alive
  const heartbeat = setInterval(() => {
    try {
      res.write(": heartbeat\n\n");
    } catch {
      clearInterval(heartbeat);
      removeClient(clientId);
    }
  }, 15000);

  req.on("close", () => {
    clearInterval(heartbeat);
    removeClient(clientId);
  });
}
