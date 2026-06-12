import { useEffect, useState } from "react";
import { RuntimeMeta } from "../App";

interface Props {
  meta: RuntimeMeta;
}

interface ToolMeta {
  name: string;
  version: string;
  nodeVersion: string;
  uptime: number;
}

export default function RuntimeInfo({ meta }: Props) {
  const [tool, setTool] = useState<ToolMeta | null>(null);
  const [uptime, setUptime] = useState(0);

  useEffect(() => {
    fetch("/api/runtime")
      .then((r) => r.json())
      .then((d) => { if (d.tool) setTool(d.tool); })
      .catch(() => null);
  }, []);

  // Tick uptime counter
  useEffect(() => {
    if (!tool) return;
    setUptime(tool.uptime);
    const interval = setInterval(() => setUptime((u) => u + 1), 1000);
    return () => clearInterval(interval);
  }, [tool]);

  const hasResolved =
    meta.jdk !== null || meta.androidSdk !== null || meta.gradle !== null;

  return (
    <section style={s.section}>
      <h2 style={s.heading}>Runtime</h2>

      {/* App metadata */}
      {(meta.appName || meta.androidPackage) && (
        <div style={s.block}>
          <div style={s.blockLabel}>App</div>
          {meta.appName && <Row label="Name" value={meta.appName} />}
          {meta.appVersion && <Row label="Version" value={meta.appVersion} />}
          {meta.androidPackage && <Row label="Package" value={meta.androidPackage} mono />}
        </div>
      )}

      {/* Build config */}
      <div style={s.block}>
        <div style={s.blockLabel}>Build</div>
        <Row label="Profile" value={meta.profile ?? "default"} />
        <Row label="Type" value={meta.buildType?.toUpperCase() ?? "—"} />
        <Row
          label="Signing"
          value={meta.signing ? "enabled" : "disabled"}
          valueColor={meta.signing ? "#4ade80" : "#64748b"}
        />
      </div>

      {/* Resolved runtime */}
      {hasResolved && (
        <div style={s.block}>
          <div style={s.blockLabel}>Resolved Runtime</div>
          {meta.expoSdk && <Row label="Expo SDK" value={`${meta.expoSdk}`} />}
          {meta.jdk && <Row label="JDK" value={`${meta.jdk}`} />}
          {meta.androidSdk && <Row label="Android SDK" value={`${meta.androidSdk}`} />}
          {meta.gradle && <Row label="Gradle" value={meta.gradle} mono />}
          {meta.nodeVersion && <Row label="Node" value={meta.nodeVersion} />}
        </div>
      )}

      {/* Tool metadata */}
      {tool && (
        <div style={s.block}>
          <div style={s.blockLabel}>Server</div>
          <Row label="Tool" value={`${tool.name} v${tool.version}`} />
          <Row label="Node" value={tool.nodeVersion} />
          <Row label="Uptime" value={formatUptime(uptime)} />
        </div>
      )}

      <div style={s.links}>
        <a href="/api/status" style={s.link} target="_blank" rel="noreferrer">/api/status</a>
        <a href="/api/logs" style={s.link} target="_blank" rel="noreferrer">/api/logs</a>
        <a href="/api/runtime" style={s.link} target="_blank" rel="noreferrer">/api/runtime</a>
      </div>
    </section>
  );
}

function Row({
  label,
  value,
  mono = false,
  valueColor,
}: {
  label: string;
  value: string;
  mono?: boolean;
  valueColor?: string;
}) {
  return (
    <div style={s.row}>
      <span style={s.rowLabel}>{label}</span>
      <span
        style={{
          ...s.rowValue,
          fontFamily: mono ? "'SF Mono','Fira Code','Consolas',monospace" : undefined,
          color: valueColor ?? "#cbd5e1",
        }}
      >
        {value}
      </span>
    </div>
  );
}

function formatUptime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

const s: Record<string, React.CSSProperties> = {
  section: { padding: "14px 16px", borderBottom: "1px solid #1e293b" },
  heading: {
    fontSize: "10px", fontWeight: "600", color: "#475569",
    textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "12px",
  },
  block: { marginBottom: "14px" },
  blockLabel: {
    fontSize: "9px", fontWeight: "600", color: "#334155",
    textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "6px",
  },
  row: { display: "flex", justifyContent: "space-between", marginBottom: "4px" },
  rowLabel: { fontSize: "11px", color: "#64748b" },
  rowValue: { fontSize: "11px", maxWidth: "160px", textAlign: "right", wordBreak: "break-all" },
  links: { display: "flex", flexDirection: "column", gap: "4px", marginTop: "4px" },
  link: { color: "#38bdf8", fontSize: "10px", textDecoration: "none" },
};
