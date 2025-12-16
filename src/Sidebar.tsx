// Sidebar.tsx
import { type Filter, type TaskStatus } from "./taskReducer";

type Counts = {
  total: number;
  byStatus: Record<TaskStatus, number>;
};

type Props = {
  active: Filter;
  onPick: (f: Filter) => void;
  counts: Counts;
  onNew: () => void;
  onClearDone: () => void;
};

const ALL: Filter[] = ["all", "todo", "in_progress", "done", "blocked", "archived"];

export default function Sidebar({ active, onPick, counts, onNew, onClearDone }: Props) {
  return (
    <aside style={aside}>
      <div style={brand}>🗂️ Tasks</div>

      <button style={primary} onClick={onNew}>＋ New Task</button>

      <nav style={{ marginTop: 16 }}>
        {ALL.map((f) => (
          <button
            key={f}
            onClick={() => onPick(f)}
            style={{
              ...navBtn,
              ...(active === f ? navBtnActive : null),
            }}
            title={`Show ${f}`}
          >
            <span style={{ textTransform: "none", fontSize: "var(--fs-15)" }}>
              {label(f)}
            </span>
            <span style={{ marginLeft: "auto" }}>
              <span style={badge}>
                {f === "all" ? counts.total :
                  f === "todo" ? counts.byStatus.todo :
                    f === "in_progress" ? counts.byStatus.in_progress :
                      f === "done" ? counts.byStatus.done :
                        f === "blocked" ? counts.byStatus.blocked :
                          counts.byStatus.archived}
              </span>
            </span>
          </button>
        ))}
      </nav>

      <div style={{ marginTop: "auto", display: "grid", gap: 8 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={onClearDone} style={ghostAlt}>Clear "done"</button>
          <button onClick={async () => {
            const refreshToken = localStorage.getItem("refreshToken");
            try {
              if (refreshToken) {
                await fetch("http://localhost:8000/auth/logout", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ refreshToken }),
                });
              }
            } catch (e) {
              console.warn("Logout request failed:", e);
            }
            localStorage.removeItem("accessToken");
            localStorage.removeItem("refreshToken");
            location.reload();
          }} style={ghostDanger}>Logout</button>
        </div>
        <div style={{ fontSize: 12, opacity: 0.7 }}>
          Tip: Press <kbd>N</kbd> for new, <kbd>/</kbd> to focus search.
        </div>
      </div>
    </aside>
  );
}

function label(f: Filter) {
  if (f === "in_progress") return "in progress";
  return f;
}

const aside: React.CSSProperties = {
  width: 240,
  padding: 20,
  display: "flex",
  flexDirection: "column",
  gap: 16,
  borderRight: "1px solid var(--border)",
  background: "linear-gradient(180deg, var(--panel), var(--bg-alt))",
  height: "100vh",
  position: "sticky",
  top: 0,
  color: "var(--text)",
  boxSizing: "border-box",
};

const brand: React.CSSProperties = {
  fontWeight: 800,
  letterSpacing: 0.2,
  marginBottom: 4,
  fontSize: 18,
  display: "flex",
  alignItems: "center",
  gap: 8,
};

const primary: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "none",
  background: "linear-gradient(135deg, var(--primary), var(--primary-strong))",
  color: "#fff",
  cursor: "pointer",
  textAlign: "center",
  boxShadow: "0 12px 30px rgba(15,23,42,0.6)",
  fontWeight: 600,
};

const navBtn: React.CSSProperties = {
  width: "100%",
  display: "flex",
  alignItems: "center",
  gap: 10,
  padding: "10px 12px",
  borderRadius: 999,
  border: "1px solid transparent",
  background: "transparent",
  cursor: "pointer",
  color: "var(--muted)",
  textAlign: "left",
  boxShadow: "none",
};

const navBtnActive: React.CSSProperties = {
  background:
    "linear-gradient(135deg, rgba(124,58,237,0.18), rgba(88,28,135,0.35))",
  color: "#fff",
  borderColor: "rgba(124,58,237,0.8)",
  boxShadow: "0 12px 26px rgba(15,23,42,0.6)",
};

const badge: React.CSSProperties = {
  display: "inline-block",
  minWidth: 26,
  padding: "4px 8px",
  borderRadius: 999,
  background: "var(--surface)",
  color: "var(--text)",
  border: "1px solid var(--border)",
  fontSize: "var(--fs-13)",
  textAlign: "center",
  boxShadow: "inset 0 -1px 0 rgba(15,23,42,0.1)",
};

const ghostAlt: React.CSSProperties = {
  padding: "8px 12px",
  borderRadius: 10,
  border: "1px solid var(--border)",
  background: "transparent",
  cursor: "pointer",
  color: "var(--muted)",
  fontWeight: 500,
  fontSize: "var(--fs-13)",
};

const ghostDanger: React.CSSProperties = {
  padding: "8px 12px",
  borderRadius: 10,
  border: "1px solid rgba(239,68,68,0.4)",
  background: "rgba(239,68,68,0.06)",
  cursor: "pointer",
  color: "#b91c1c",
  fontWeight: 600,
  fontSize: "var(--fs-13)",
};
