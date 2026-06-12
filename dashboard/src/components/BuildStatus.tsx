import { BuildState, BuildPhase } from "../App";

interface Props {
  build: BuildState;
}

const PHASE_META: Record<BuildPhase, { label: string; color: string; icon: string }> = {
  idle:       { label: "Idle",       color: "#64748b", icon: "○" },
  validating: { label: "Validating", color: "#facc15", icon: "◎" },
  analyzing:  { label: "Analyzing",  color: "#f59e0b", icon: "◑" },
  resolving:  { label: "Resolving",  color: "#38bdf8", icon: "◐" },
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
  const isActive = build.phase === "building" || build.phase === "resolving" || build.phase === "analyzing";

  return (
    <section style={s.section}>
      <h2 style={s.heading}>Build Status</h2>

      <div style={s.phaseRow}>
        <span style={{ ...s.phaseIcon, color: meta.color }}>{meta.icon}</span>
        <span style={{ ...s.phaseLabel, color: meta.color }}>{meta.label}</span>
        {isActive && <span style={{ ...s.pulse, background: meta.color }} />}
      </div>

      <div style={s.table}>
        <Row label="Started"  value={formatTime(build.startedAt)} />
        <Row label="Duration" value={formatDuration(build.startedAt, build.completedAt)} />
        {build.completedAt && (
          <Row label="Finished" value={formatTime(build.completedAt)} />
        )}
      </div>

      {build.artifactPath && (
        <div style={s.artifact}>
          <div style={s.artifactLabel}>Artifact ready</div>
          <div style={s.artifactPath}>{build.artifactPath}</div>
        </div>
      )}

      {build.error && (
        <div style={s.error}>
          <div style={s.errorLabel}>Error</div>
          <div style={s.errorMsg}>{build.error}</div>
        </div>
      )}
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div style={s.row}>
      <span style={s.rowLabel}>{label}</span>
      <span style={s.rowValue}>{value}</span>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  section: { padding: "16px", borderBottom: "1px solid #1e293b" },
  heading: {
    fontSize: "10px", fontWeight: "600", color: "#475569",
    textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "12px",
  },
  phaseRow: { display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" },
  phaseIcon: { fontSize: "18px", lineHeight: 1 },
  phaseLabel: { fontSize: "14px", fontWeight: "600" },
  pulse: {
    width: "7px", height: "7px", borderRadius: "50%",
    animation: "pulse 1.5s infinite", marginLeft: "4px",
  },
  table: { display: "flex", flexDirection: "column", gap: "6px", marginBottom: "12px" },
  row: { display: "flex", justifyContent: "space-between", fontSize: "12px" },
  rowLabel: { color: "#64748b" },
  rowValue: { color: "#cbd5e1", fontVariantNumeric: "tabular-nums" },
  artifact: {
    marginTop: "10px", padding: "10px",
    background: "#0f3027", border: "1px solid #166534", borderRadius: "6px",
  },
  artifactLabel: {
    fontSize: "10px", color: "#4ade80", marginBottom: "4px",
    textTransform: "uppercase", letterSpacing: "0.06em",
  },
  artifactPath: { fontSize: "11px", color: "#86efac", wordBreak: "break-all" },
  error: {
    marginTop: "10px", padding: "10px",
    background: "#1c0a0a", border: "1px solid #991b1b", borderRadius: "6px",
  },
  errorLabel: {
    fontSize: "10px", color: "#f87171", marginBottom: "4px",
    textTransform: "uppercase", letterSpacing: "0.06em",
  },
  errorMsg: { fontSize: "11px", color: "#fca5a5", wordBreak: "break-word" },
};
