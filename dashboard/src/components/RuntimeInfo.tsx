import { useEffect, useState } from "react";

interface RuntimeMeta {
  name: string;
  version: string;
  platform: string;
  dockerImage: string;
  nodeVersion: string;
  uptime: number;
}

export default function RuntimeInfo() {
  const [meta, setMeta] = useState<RuntimeMeta | null>(null);

  useEffect(() => {
    fetch("/api/runtime")
      .then((r) => r.json())
      .then(setMeta)
      .catch(() => null);

    const interval = setInterval(() => {
      fetch("/api/runtime")
        .then((r) => r.json())
        .then(setMeta)
        .catch(() => null);
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  return (
    <section style={styles.section}>
      <h2 style={styles.heading}>Runtime Info</h2>
      {meta ? (
        <div style={styles.table}>
          <Row label="Tool"    value={`${meta.name} v${meta.version}`} />
          <Row label="Target"  value={meta.platform} />
          <Row label="Image"   value={meta.dockerImage} />
          <Row label="Node"    value={meta.nodeVersion} />
          <Row label="Uptime"  value={`${meta.uptime}s`} />
        </div>
      ) : (
        <div style={styles.loading}>Connecting...</div>
      )}

      <div style={styles.footer}>
        <a href="/api/status" style={styles.link} target="_blank" rel="noreferrer">
          /api/status
        </a>
        <a href="/api/logs" style={styles.link} target="_blank" rel="noreferrer">
          /api/logs
        </a>
      </div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div style={styles.row}>
      <span style={styles.rowLabel}>{label}</span>
      <span style={styles.rowValue}>{value}</span>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  section: {
    padding: "16px",
    borderBottom: "1px solid #1e293b",
  },
  heading: {
    fontSize: "10px",
    fontWeight: "600",
    color: "#475569",
    textTransform: "uppercase",
    letterSpacing: "0.08em",
    marginBottom: "12px",
  },
  table: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    marginBottom: "12px",
  },
  row: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: "12px",
  },
  rowLabel: {
    color: "#64748b",
  },
  rowValue: {
    color: "#cbd5e1",
    fontSize: "11px",
    textAlign: "right",
    maxWidth: "160px",
    wordBreak: "break-all",
  },
  loading: {
    color: "#475569",
    fontSize: "12px",
  },
  footer: {
    display: "flex",
    gap: "12px",
    marginTop: "4px",
  },
  link: {
    color: "#38bdf8",
    fontSize: "11px",
    textDecoration: "none",
  },
};
