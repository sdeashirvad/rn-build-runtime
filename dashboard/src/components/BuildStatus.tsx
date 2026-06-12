import { BuildState, BuildPhase } from "../App";

interface Props {
  build: BuildState;
}

const PHASE_META: Record<BuildPhase, { label: string; color: string; icon: string }> = {
  idle:       { label: "Idle",       color: "#64748b", icon: "○" },
  validating: { label: "Validating", color: "#facc15", icon: "◎" },
  starting:   { label: "Starting",   color: "#38bdf8", icon: "◌" },
  building:   { label: "Building",   color: "#a78bfa", icon: "◈" },
  complete:   { label: "Complete",   color: "#22c55e", icon: "●" },
  failed:     { label: "Failed",     color: "#ef4444", icon: "✕" },
};

function formatDuration(startedAt: string | null, completedAt: string | null): string {
  if (!startedAt) return "—";
  const end = completedAt ? new Date(completedAt) : new Date();
  const diff = Math.floor((end.getTime() - new Date(startedAt).getTime()) / 1000);
  const m = Math.floor(diff / 60);
  const s = diff % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function formatTime(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString();
}

export default function BuildStatus({ build }: Props) {
  const meta = PHASE_META[build.phase];

  return (
    <section style={styles.section}>
      <h2 style={styles.heading}>Build Status</h2>

      <div style={styles.phaseRow}>
        <span style={{ ...styles.phaseIcon, color: meta.color }}>{meta.icon}</span>
        <span style={{ ...styles.phaseLabel, color: meta.color }}>{meta.label}</span>
        {build.phase === "building" && <span style={styles.pulse} />}
      </div>

      <div style={styles.table}>
        <Row label="Started"  value={formatTime(build.startedAt)} />
        <Row label="Duration" value={formatDuration(build.startedAt, build.completedAt)} />
        {build.completedAt && (
          <Row label="Finished" value={formatTime(build.completedAt)} />
        )}
      </div>

      {build.artifactPath && (
        <div style={styles.artifact}>
          <div style={styles.artifactLabel}>Artifact</div>
          <div style={styles.artifactPath}>{build.artifactPath}</div>
        </div>
      )}

      {build.error && (
        <div style={styles.error}>
          <div style={styles.errorLabel}>Error</div>
          <div style={styles.errorMsg}>{build.error}</div>
        </div>
      )}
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
  phaseRow: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    marginBottom: "14px",
  },
  phaseIcon: {
    fontSize: "18px",
    lineHeight: 1,
  },
  phaseLabel: {
    fontSize: "14px",
    fontWeight: "600",
  },
  pulse: {
    width: "7px",
    height: "7px",
    borderRadius: "50%",
    background: "#a78bfa",
    animation: "pulse 1.5s infinite",
    marginLeft: "4px",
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
    fontVariantNumeric: "tabular-nums",
  },
  artifact: {
    marginTop: "10px",
    padding: "10px",
    background: "#0f3027",
    border: "1px solid #166534",
    borderRadius: "6px",
  },
  artifactLabel: {
    fontSize: "10px",
    color: "#4ade80",
    marginBottom: "4px",
    textTransform: "uppercase",
    letterSpacing: "0.06em",
  },
  artifactPath: {
    fontSize: "11px",
    color: "#86efac",
    wordBreak: "break-all",
  },
  error: {
    marginTop: "10px",
    padding: "10px",
    background: "#1c0a0a",
    border: "1px solid #991b1b",
    borderRadius: "6px",
  },
  errorLabel: {
    fontSize: "10px",
    color: "#f87171",
    marginBottom: "4px",
    textTransform: "uppercase",
    letterSpacing: "0.06em",
  },
  errorMsg: {
    fontSize: "11px",
    color: "#fca5a5",
    wordBreak: "break-word",
  },
};
