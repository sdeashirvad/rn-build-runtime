import { useEffect, useRef } from "react";
import { LogEntry, LogLevel } from "../App";

interface Props {
  logs: LogEntry[];
}

const LEVEL_COLOR: Record<LogLevel, string> = {
  info:    "#94a3b8",
  success: "#4ade80",
  warn:    "#facc15",
  error:   "#f87171",
  build:   "#cbd5e1",
};

const LEVEL_PREFIX: Record<LogLevel, string> = {
  info:    "INFO  ",
  success: "OK    ",
  warn:    "WARN  ",
  error:   "ERROR ",
  build:   "BUILD ",
};

function formatTs(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function LogStream({ logs }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const atBottomRef = useRef(true);

  // Track whether user has scrolled up
  function handleScroll() {
    const el = containerRef.current;
    if (!el) return;
    const threshold = 60;
    atBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < threshold;
  }

  // Auto-scroll only when pinned to bottom
  useEffect(() => {
    if (atBottomRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs]);

  return (
    <div style={styles.wrapper}>
      <div style={styles.toolbar}>
        <span style={styles.toolbarTitle}>Live Logs</span>
        <span style={styles.count}>{logs.length} lines</span>
      </div>

      <div
        ref={containerRef}
        style={styles.container}
        onScroll={handleScroll}
      >
        {logs.length === 0 ? (
          <div style={styles.empty}>Waiting for build to start...</div>
        ) : (
          logs.map((entry) => (
            <div key={entry.id} style={styles.line}>
              <span style={styles.ts}>{formatTs(entry.timestamp)}</span>
              <span style={{ ...styles.level, color: LEVEL_COLOR[entry.level] }}>
                {LEVEL_PREFIX[entry.level]}
              </span>
              <span style={{ ...styles.msg, color: LEVEL_COLOR[entry.level] }}>
                {entry.message}
              </span>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    overflow: "hidden",
  },
  toolbar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "8px 16px",
    background: "#1e293b",
    borderBottom: "1px solid #334155",
    flexShrink: 0,
  },
  toolbarTitle: {
    fontSize: "10px",
    fontWeight: "600",
    color: "#475569",
    textTransform: "uppercase",
    letterSpacing: "0.08em",
  },
  count: {
    fontSize: "11px",
    color: "#475569",
  },
  container: {
    flex: 1,
    overflowY: "auto",
    padding: "8px 0",
    scrollbarWidth: "thin",
    scrollbarColor: "#334155 transparent",
  },
  empty: {
    padding: "24px 16px",
    color: "#334155",
    fontSize: "12px",
  },
  line: {
    display: "flex",
    gap: "10px",
    padding: "2px 16px",
    lineHeight: "1.6",
    wordBreak: "break-word",
  },
  ts: {
    color: "#334155",
    flexShrink: 0,
    fontSize: "11px",
    fontVariantNumeric: "tabular-nums",
  },
  level: {
    flexShrink: 0,
    fontSize: "11px",
    fontWeight: "600",
    letterSpacing: "0.02em",
  },
  msg: {
    fontSize: "12px",
    flex: 1,
  },
};
