import { useEffect, useReducer, useRef } from "react";
import BuildStatus from "./components/BuildStatus";
import LogStream from "./components/LogStream";
import RuntimeInfo from "./components/RuntimeInfo";

export type LogLevel = "info" | "success" | "warn" | "error" | "build";
export type BuildPhase =
  | "idle"
  | "validating"
  | "analyzing"
  | "resolving"
  | "starting"
  | "building"
  | "complete"
  | "failed";

export interface LogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  message: string;
}

export interface RuntimeMeta {
  expoSdk: number | null;
  jdk: number | null;
  androidSdk: number | null;
  gradle: string | null;
  nodeVersion: string | null;
  profile: string | null;
  buildType: "apk" | "aab" | null;
  signing: boolean;
  appName: string | null;
  appVersion: string | null;
  androidPackage: string | null;
}

export interface BuildState {
  phase: BuildPhase;
  startedAt: string | null;
  completedAt: string | null;
  artifactPath: string | null;
  error: string | null;
  runtimeMeta: RuntimeMeta;
}

interface AppState {
  logs: LogEntry[];
  build: BuildState;
  connected: boolean;
}

type Action =
  | { type: "SET_CONNECTED"; value: boolean }
  | { type: "ADD_LOG"; entry: LogEntry }
  | { type: "SET_BUILD"; state: BuildState };

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "SET_CONNECTED":
      return { ...state, connected: action.value };
    case "ADD_LOG":
      return { ...state, logs: [...state.logs, action.entry] };
    case "SET_BUILD":
      return { ...state, build: action.state };
    default:
      return state;
  }
}

const emptyMeta: RuntimeMeta = {
  expoSdk: null, jdk: null, androidSdk: null, gradle: null,
  nodeVersion: null, profile: null, buildType: null, signing: false,
  appName: null, appVersion: null, androidPackage: null,
};

const initialState: AppState = {
  logs: [],
  build: {
    phase: "idle",
    startedAt: null,
    completedAt: null,
    artifactPath: null,
    error: null,
    runtimeMeta: emptyMeta,
  },
  connected: false,
};

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let es: EventSource;

    function connect() {
      es = new EventSource("/events");

      es.addEventListener("open", () =>
        dispatch({ type: "SET_CONNECTED", value: true })
      );

      es.addEventListener("log", (e) => {
        try {
          const entry = JSON.parse((e as MessageEvent).data) as LogEntry;
          dispatch({ type: "ADD_LOG", entry });
        } catch {}
      });

      es.addEventListener("state", (e) => {
        try {
          const buildState = JSON.parse((e as MessageEvent).data) as BuildState;
          dispatch({ type: "SET_BUILD", state: buildState });
        } catch {}
      });

      es.addEventListener("error", () => {
        dispatch({ type: "SET_CONNECTED", value: false });
        es.close();
        retryRef.current = setTimeout(connect, 3000);
      });
    }

    connect();
    return () => {
      if (retryRef.current) clearTimeout(retryRef.current);
      es?.close();
    };
  }, []);

  return (
    <div style={s.root}>
      <header style={s.header}>
        <div style={s.headerLeft}>
          <span style={s.logo}>⬡</span>
          <span style={s.title}>rn-build-runtime</span>
          <span style={s.subtitle}>Android Build Runtime</span>
        </div>
        <div style={s.headerRight}>
          {state.build.runtimeMeta.appName && (
            <span style={s.appBadge}>{state.build.runtimeMeta.appName}</span>
          )}
          <span style={{ ...s.dot, background: state.connected ? "#22c55e" : "#ef4444" }} />
          <span style={s.connLabel}>
            {state.connected ? "connected" : "connecting..."}
          </span>
        </div>
      </header>

      <div style={s.body}>
        <div style={s.sidebar}>
          <BuildStatus build={state.build} />
          <RuntimeInfo meta={state.build.runtimeMeta} />
        </div>
        <div style={s.main}>
          <LogStream logs={state.logs} />
        </div>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  root: { display: "flex", flexDirection: "column", height: "100vh", overflow: "hidden" },
  header: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "12px 20px", background: "#1e293b", borderBottom: "1px solid #334155",
    flexShrink: 0,
  },
  headerLeft: { display: "flex", alignItems: "center", gap: "10px" },
  logo: { fontSize: "20px", color: "#38bdf8" },
  title: { fontSize: "15px", fontWeight: "700", color: "#f1f5f9", letterSpacing: "-0.02em" },
  subtitle: {
    fontSize: "11px", color: "#64748b",
    letterSpacing: "0.05em", textTransform: "uppercase",
  },
  headerRight: { display: "flex", alignItems: "center", gap: "10px" },
  appBadge: {
    fontSize: "11px", color: "#94a3b8", background: "#0f172a",
    padding: "2px 8px", borderRadius: "4px", border: "1px solid #1e293b",
  },
  dot: { width: "8px", height: "8px", borderRadius: "50%", display: "inline-block" },
  connLabel: { fontSize: "11px", color: "#94a3b8" },
  body: { display: "flex", flex: 1, overflow: "hidden" },
  sidebar: {
    width: "290px", flexShrink: 0, borderRight: "1px solid #1e293b",
    display: "flex", flexDirection: "column", overflowY: "auto", background: "#0f172a",
  },
  main: { flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" },
};
