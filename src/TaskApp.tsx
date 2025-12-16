// TaskApp.tsx
import { useEffect, useMemo, useState } from "react";
import {
  type Priority,
  type TaskStatus,
} from "./taskReducer";
import Modal from "./Modal";
import Sidebar from "./Sidebar";

const API = "http://localhost:8000/api";

type TaskRow = {
  id: number;
  title: string;
  status: "todo" | "in_progress" | "done" | "blocked" | "archived";
  priority: "low" | "medium" | "high";
  created_at?: number;
};

const STATUSES: TaskStatus[] = ["todo", "in_progress", "done", "blocked", "archived"];
const PRIOS: Priority[] = ["low", "medium", "high"];

export default function TaskApp() {
  const [draftTitle, setDraftTitle] = useState("");
  const [draftPriority, setDraftPriority] = useState<Priority>("medium");
  const [draftStatus, setDraftStatus] = useState<TaskStatus>("todo");

  const [isNewOpen, setNewOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [filter, setFilter] = useState<"all" | TaskStatus>("all");
  const [q, setQ] = useState("");

  // Helper to perform fetch with automatic refresh on 401
  async function fetchWithAuth(input: RequestInfo, init: RequestInit = {}): Promise<Response | null> {
    const token = localStorage.getItem("accessToken");
    const headers = new Headers(init.headers ?? {} as HeadersInit);
    if (token) headers.set("Authorization", `Bearer ${token}`);
    const opts = { ...init, headers };

    let res: Response;
    try {
      res = await fetch(input, opts);
    } catch (e) {
      console.error("Network error:", e);
      return null;
    }

    if (res.status !== 401) return res;

    // try refresh
    const refreshToken = localStorage.getItem("refreshToken");
    if (!refreshToken) {
      localStorage.removeItem("accessToken");
      window.location.reload();
      return null;
    }

    const r = await fetch("http://localhost:8000/auth/refresh", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    }).catch((e) => {
      console.error("Network error refreshing token:", e);
      return null as unknown as Response;
    });

    if (!r || !r.ok) {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      window.location.reload();
      return null;
    }

    const data = await r.json().catch(() => ({} as any));
    if (!data.accessToken) {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      window.location.reload();
      return null;
    }

    localStorage.setItem("accessToken", data.accessToken);
    if (data.refreshToken) localStorage.setItem("refreshToken", data.refreshToken);

    // retry original request with new token
    headers.set("Authorization", `Bearer ${data.accessToken}`);
    try {
      return await fetch(input, { ...init, headers });
    } catch (e) {
      console.error("Network error retrying:", e);
      return null;
    }
  }

  async function reload() {
    const url = q ? `${API}/tasks?q=${encodeURIComponent(q)}` : `${API}/tasks`;

    const res = await fetchWithAuth(url, { headers: { "Content-Type": "application/json" } });
    if (!res) return;

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.error("API error fetching tasks:", res.status, text);
      return;
    }

    const data = await res.json().catch(() => []);
    if (!Array.isArray(data)) {
      console.warn("Unexpected tasks payload, expected array:", data);
      setTasks([]);
      return;
    }

    setTasks(data);
  }

  useEffect(() => {
    reload();
  }, []);

  useEffect(() => {
    reload();
  }, [q]);

  const editing = tasks.find((t) => t.id === editId) || null;

  const visible = useMemo(() => {
    const byFilter = filter === "all" ? tasks : tasks.filter((t) => t.status === filter);
    return byFilter;
  }, [tasks, filter]);

  const counts = useMemo(() => {
    const base: {
      total: number;
      byStatus: {
        todo: number;
        in_progress: number;
        done: number;
        blocked: number;
        archived: number;
      };
    } = {
      total: tasks.length,
      byStatus: { todo: 0, in_progress: 0, done: 0, blocked: 0, archived: 0 },
    };
    for (const t of tasks) {
      (base.byStatus as any)[t.status]++;
    }
    return base;
  }, [tasks]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.shiftKey && (e.key === "n" || e.key === "N")) {
        e.preventDefault();
        setNewOpen(true);
      }
      if (e.shiftKey && e.key === "/") {
        e.preventDefault();
        (document.getElementById("q") as HTMLInputElement | null)?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function apiAdd(title: string, priority: Priority, status: TaskStatus) {
    const res = await fetchWithAuth(`${API}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, priority, status }),
    });

    if (!res) return;
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      console.error("API error adding task:", res.status, txt);
      return;
    }

    await reload();
  }

  async function apiUpdate(id: number, patch: Partial<TaskRow>) {
    const res = await fetchWithAuth(`${API}/tasks/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });

    if (!res) return;
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      console.error("API error updating task:", res.status, txt);
      return;
    }

    await reload();
  }

  async function apiDelete(id: number) {
    const res = await fetchWithAuth(`${API}/tasks/${id}`, { method: "DELETE" });
    if (!res) return;
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      console.error("API error deleting task:", res.status, txt);
      return;
    }

    await reload();
  }

  // 'add' helper removed (unused). Use modal create button which calls `addFromModal`.

  const addFromModal = async () => {
    const title = draftTitle.trim();
    if (!title) return;
    await apiAdd(title, draftPriority, draftStatus);
    setDraftTitle("");
    setDraftPriority("medium");
    setDraftStatus("todo");
    setNewOpen(false);
  };

  const saveEdit = async (
    fields: Partial<{
      title: string;
      priority: Priority;
      status: TaskStatus;
    }>,
  ) => {
    if (!editing) return;
    await apiUpdate(editing.id, fields as any);
    setEditId(null);
  };

  const filteredVisible = visible.filter((t) =>
    !q || t.title.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        fontFamily: "Inter, system-ui, sans-serif",
        background: "linear-gradient(180deg, var(--bg-alt), var(--bg))",
      }}
    >
      <Sidebar
        active={filter}
        counts={counts}
        onPick={(f) => setFilter(f)}
        onNew={() => setNewOpen(true)}
        onClearDone={async () => {
          const done = tasks.filter((t) => t.status === "done");
          const token = localStorage.getItem("accessToken");
          await Promise.all(
            done.map((t) =>
              fetch(`${API}/tasks/${t.id}`, {
                method: "DELETE",
                headers: {
                  Authorization: token ? `Bearer ${token}` : "",
                },
              })
            ),
          );
          reload();
        }}
      />

      <main
        style={{
          maxWidth: 980,
          margin: "0 auto",
          padding: "24px 24px 40px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <h2
          style={{
            margin: 0,
            fontSize: "var(--fs-24)",
            fontWeight: 700,
            letterSpacing: 0.2,
          }}
        >
          Task Manager
        </h2>

        <div
          style={{
            display: "flex",
            gap: 8,
            alignItems: "center",
            marginTop: 16,
          }}
        >
          <input
            id="q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search tasks…"
            style={{
              padding: 10,
              flex: 1,
              borderRadius: 999,
              border: "1px solid var(--border)",
              background: "rgba(15,23,42,0.85)",
            }}
          />
          <button onClick={() => setNewOpen(true)}>＋ New</button>
        </div>

        <ul
          style={{
            listStyle: "none",
            padding: 0,
            marginTop: 18,
            borderRadius: 16,
            background: "var(--panel)",
            boxShadow: "var(--shadow-card)",
            border: "1px solid var(--border)",
            overflow: "hidden",
          }}
        >
          {filteredVisible.map((t) => (
            <li
              key={t.id}
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 120px 130px repeat(5, max-content)",
                gap: 8,
                alignItems: "center",
                padding: "10px 16px",
                borderBottom: "1px solid var(--border)",
              }}
            >
              <button
                onClick={() => setEditId(t.id)}
                title="Edit"
                style={{
                  textAlign: "left",
                  background: "transparent",
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                }}
              >
                <span
                  style={{
                    textDecoration: t.status === "archived" ? "line-through" : "none",
                  }}
                  title={`priority: ${t.priority}`}
                >
                  {t.title}
                </span>
              </button>

              <select
                value={t.status}
                onChange={(e) =>
                  apiUpdate(t.id, { status: e.target.value as TaskStatus })
                }
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <select
                value={t.priority}
                onChange={(e) =>
                  apiUpdate(t.id, { priority: e.target.value as Priority })
                }
              >
                {PRIOS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>

              <button
                onClick={() => {
                  const order: TaskStatus[] = [
                    "todo",
                    "in_progress",
                    "done",
                    "blocked",
                    "archived",
                  ];
                  const next =
                    order[(order.indexOf(t.status) + 1) % order.length];
                  apiUpdate(t.id, { status: next });
                }}
                title="Cycle status"
              >
                ⟳
              </button>

              <button onClick={() => setEditId(t.id)} title="Edit">
                ✎
              </button>
              <button onClick={() => apiDelete(t.id)} title="Delete">
                ✕
              </button>
            </li>
          ))}
        </ul>
      </main>

      <Modal
        open={isNewOpen}
        onClose={() => setNewOpen(false)}
        title="New Task"
        footer={
          <>
            <button onClick={() => setNewOpen(false)}>Cancel</button>
            <button onClick={addFromModal}>Create</button>
          </>
        }
      >
        <div style={{ display: "grid", gap: 10 }}>
          <input
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addFromModal()}
            placeholder="Task title"
            style={{ padding: 8 }}
            autoFocus
          />
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 8,
            }}
          >
            <label>
              Priority{" "}
              <select
                value={draftPriority}
                onChange={(e) =>
                  setDraftPriority(e.target.value as Priority)
                }
              >
                {PRIOS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Status{" "}
              <select
                value={draftStatus}
                onChange={(e) =>
                  setDraftStatus(e.target.value as TaskStatus)
                }
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </Modal>

      <Modal
        open={!!editing}
        onClose={() => setEditId(null)}
        title="Edit Task"
        footer={
          <>
            <button onClick={() => setEditId(null)}>Close</button>
            <button
              onClick={() => {
                const title = (document.getElementById("edit-title") as HTMLInputElement | null)?.value?.trim();
                const prio = (document.getElementById("edit-prio") as HTMLSelectElement | null)?.value as Priority;
                const st = (document.getElementById("edit-status") as HTMLSelectElement | null)?.value as TaskStatus;
                saveEdit({ title, priority: prio, status: st });
              }}
            >
              Save
            </button>
          </>
        }
      >
        {editing && (
          <div style={{ display: "grid", gap: 10 }}>
            <input
              id="edit-title"
              defaultValue={editing.title}
              style={{ padding: 8 }}
            />
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 8,
              }}
            >
              <label>
                Priority{" "}
                <select id="edit-prio" defaultValue={editing.priority}>
                  {PRIOS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Status{" "}
                <select id="edit-status" defaultValue={editing.status}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
