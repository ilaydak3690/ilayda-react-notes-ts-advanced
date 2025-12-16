import { useEffect, useMemo, useState } from "react";
import Login from "./Login";
import TaskApp from "./TaskApp";

export default function App() {
  type Theme = "dark" | "light";
  type FontScale = "s" | "m" | "l";
  type NoteData = { text: string; date: string; tag: string };
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<Theme>("dark");
  const [fontScale, setFontScale] = useState<FontScale>("m");
  const [note, setNote] = useState<NoteData>({ text: "", date: "", tag: "" });

  const scaleMap: Record<FontScale, number> = { s: 0.95, m: 1, l: 1.08 };

  useEffect(() => {
    const storedTheme = (localStorage.getItem("theme") as Theme | null) || null;
    if (storedTheme) {
      setTheme(storedTheme);
      return;
    }
    const prefersLight = window.matchMedia?.("(prefers-color-scheme: light)")?.matches;
    setTheme(prefersLight ? "light" : "dark");
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme === "light" ? "light" : "";
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    const storedScale = (localStorage.getItem("fontScale") as FontScale | null) || null;
    if (storedScale) setFontScale(storedScale);
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty("--font-scale", String(scaleMap[fontScale]));
    localStorage.setItem("fontScale", fontScale);
  }, [fontScale, scaleMap]);

  useEffect(() => {
    const storedNote = localStorage.getItem("userNotes");
    if (storedNote) {
      try {
        const parsed = JSON.parse(storedNote) as NoteData;
        setNote(parsed);
      } catch {
        // ignore parse errors
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("userNotes", JSON.stringify(note));
  }, [note]);

  const toggleTheme = () => setTheme((t) => (t === "light" ? "dark" : "light"));
  const themeLabel = useMemo(() => (theme === "light" ? "🌙 Dark" : "☀️ Light"), [theme]);

  // Uygulama açılırken localStorage'dan token oku
  useEffect(() => {
    const stored = localStorage.getItem("accessToken");
    setToken(stored);
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "100vh",
          color: "#7c3aed",
          fontSize: 18,
          fontWeight: 500,
        }}
      >
        Yükleniyor...
      </div>
    );
  }

  // TOKEN YOKSA LOGIN GÖSTER
  if (!token) {
    return (
      <>
        <FloatingControls
          themeLabel={themeLabel}
          onToggleTheme={toggleTheme}
          fontScale={fontScale}
          onScaleChange={setFontScale}
          note={note}
          onNoteChange={setNote}
        />
        <Login
          onLogin={(newToken) => {
            localStorage.setItem("accessToken", newToken);
            setToken(newToken);
          }}
        />
      </>
    );
  }

  // TOKEN VARSA TASK UYGULAMASINI GÖSTER
  return (
    <>
      <FloatingControls
        themeLabel={themeLabel}
        onToggleTheme={toggleTheme}
        fontScale={fontScale}
        onScaleChange={setFontScale}
        note={note}
        onNoteChange={setNote}
      />
      <TaskApp />
    </>
  );
}

function FloatingControls({
  themeLabel,
  onToggleTheme,
  fontScale,
  onScaleChange,
  note,
  onNoteChange,
}: {
  themeLabel: string;
  onToggleTheme: () => void;
  fontScale: "s" | "m" | "l";
  onScaleChange: (s: "s" | "m" | "l") => void;
  note: { text: string; date: string; tag: string };
  onNoteChange: (v: { text: string; date: string; tag: string }) => void;
}) {
  return (
    <div
      style={{
        position: "fixed",
        top: 14,
        right: 14,
        zIndex: 200,
        display: "grid",
        gap: 8,
        justifyItems: "end",
      }}
    >
      <button
        onClick={onToggleTheme}
        style={{
          padding: "8px 12px",
          borderRadius: 12,
          background: "linear-gradient(135deg, var(--surface), var(--panel))",
          border: "1px solid var(--border)",
          color: "var(--text)",
          boxShadow: "0 14px 40px rgba(0,0,0,0.25)",
        }}
      >
        {themeLabel}
      </button>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          padding: "6px 8px",
          borderRadius: 12,
          background: "var(--panel)",
          border: "1px solid var(--border)",
          boxShadow: "0 12px 30px rgba(0,0,0,0.2)",
        }}
      >
        <span style={{ fontSize: 12, opacity: 0.7 }}>Font</span>
        {(["s", "m", "l"] as const).map((size) => (
          <button
            key={size}
            onClick={() => onScaleChange(size)}
            style={{
              padding: "6px 8px",
              borderRadius: 10,
              border: fontScale === size ? "1px solid var(--primary)" : "1px solid var(--border)",
              background:
                fontScale === size
                  ? "linear-gradient(135deg, rgba(124,58,237,0.15), rgba(124,58,237,0.3))"
                  : "var(--surface)",
              color: "var(--text)",
              boxShadow:
                fontScale === size ? "0 6px 20px rgba(124,58,237,0.25)" : "none",
              fontSize: 12,
              minWidth: 30,
            }}
          >
            {size.toUpperCase()}
          </button>
        ))}
      </div>

      <div
        style={{
          width: 240,
          padding: 12,
          borderRadius: 12,
          background: "var(--panel)",
          border: "1px solid var(--border)",
          boxShadow: "0 12px 30px rgba(0,0,0,0.2)",
        }}
      >
        <div style={{ fontSize: 12, opacity: 0.8, marginBottom: 6 }}>Notes</div>
        <textarea
          value={note.text}
          onChange={(e) => onNoteChange({ ...note, text: e.target.value })}
          placeholder="Write a quick note..."
          style={{
            width: "100%",
            minHeight: 90,
            borderRadius: 10,
            border: "1px solid var(--border)",
            background: "var(--surface)",
            color: "var(--text)",
            padding: 10,
            fontSize: "var(--fs-14)",
            resize: "vertical",
          }}
        />
        <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
          <label style={{ fontSize: 12, opacity: 0.8, display: "grid", gap: 4 }}>
            Date
            <input
              type="date"
              value={note.date}
              onChange={(e) => onNoteChange({ ...note, date: e.target.value })}
              style={{
                width: "100%",
                borderRadius: 10,
                border: "1px solid var(--border)",
                background: "var(--surface)",
                color: "var(--text)",
                padding: 8,
                fontSize: "var(--fs-14)",
              }}
            />
          </label>
          <label style={{ fontSize: 12, opacity: 0.8, display: "grid", gap: 4 }}>
            Tag
            <select
              value={note.tag}
              onChange={(e) => onNoteChange({ ...note, tag: e.target.value })}
              style={{
                width: "100%",
                borderRadius: 10,
                border: "1px solid var(--border)",
                background: "var(--surface)",
                color: "var(--text)",
                padding: 8,
                fontSize: "var(--fs-14)",
              }}
            >
              <option value="">Select</option>
              <option value="info">Info</option>
              <option value="idea">Idea</option>
              <option value="todo">Todo</option>
              <option value="reminder">Reminder</option>
            </select>
          </label>
        </div>
      </div>
    </div>
  );
}