import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import routes from "./routes";

const PORT = Number(process.env.PORT ?? 4321);
const DASHBOARD_DIST = path.join(__dirname, "../../dashboard/dist");

const app = express();

app.use(cors());
app.use(express.json());

// Disable cache headers so the dashboard always gets fresh assets
app.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

// API + SSE routes
app.use("/", routes);

// Serve built dashboard if available
if (fs.existsSync(DASHBOARD_DIST)) {
  app.use(express.static(DASHBOARD_DIST));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(DASHBOARD_DIST, "index.html"));
  });
} else {
  app.get("/", (_req, res) => {
    res.send(`
      <html><body style="font-family:monospace;padding:2rem;background:#0f172a;color:#94a3b8">
        <h2 style="color:#38bdf8">rn-build-runtime dashboard</h2>
        <p>Dashboard not built yet. Run <code>npm run build:dashboard</code> first.</p>
        <p>API available at <a href="/api/status" style="color:#38bdf8">/api/status</a></p>
      </body></html>
    `);
  });
}

app.listen(PORT, "0.0.0.0", () => {
  console.log(`[server] Dashboard running on http://localhost:${PORT}`);
});

export default app;
