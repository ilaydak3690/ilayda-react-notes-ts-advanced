import React, { useState } from "react";

type LoginProps = {
  onLogin: (token: string) => void;
};

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("test@test.com");
  const [password, setPassword] = useState("123456");
  const [name, setName] = useState("Test User");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    try {
      if (mode === "register") {
        // Register first
        const r1 = await fetch("http://localhost:8000/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, name }),
        });

        const regData = await r1.json().catch(() => ({}));
        if (!r1.ok) {
          setError(regData.error || "Register failed");
          return;
        }
        // continue to login below
      }

      const res = await fetch("http://localhost:8000/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Login failed");
        return;
      }

      if (!data.accessToken) {
        setError("Sunucudan accessToken gelmedi");
        return;
      }

      // store refresh token if present
      if (data.refreshToken) {
        localStorage.setItem("refreshToken", data.refreshToken);
      }

      // Notify app with token
      onLogin(data.accessToken);
    } catch (err) {
      console.error(err);
      setError("Network error");
    }
  }

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        width: "100vw",
        height: "100vh",
        padding: "20px",
        background: "radial-gradient(circle at top, rgba(148,163,184,0.15) 0, var(--bg) 55%)",
        margin: 0,
        position: "fixed",
        top: 0,
        left: 0,
      }}
    >
      <div
        style={{
          width: 380,
          padding: 32,
        border: "1px solid var(--border)",
          borderRadius: 16,
        background: "linear-gradient(145deg, var(--panel) 0%, var(--panel) 60%, var(--surface) 100%)",
        boxShadow: "var(--shadow-card)",
        }}
      >
        <h2
          style={{
            color: "var(--text)",
            marginBottom: 24,
            fontSize: "var(--fs-28)",
            fontWeight: 700,
          }}
        >
          {mode === "login" ? "Welcome Back" : "Create Account"}
        </h2>
        <form onSubmit={handleSubmit}>
          {mode === "register" && (
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{
                display: "block",
                width: "100%",
                margin: "0 0 12px 0",
                padding: "10px 12px",
                borderRadius: 8,
                border: "1px solid var(--border)",
                background: "rgba(15,23,42,0.9)",
                color: "var(--text)",
                fontSize: "var(--fs-14)",
              }}
            />
          )}
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{
              display: "block",
              width: "100%",
              margin: "0 0 12px 0",
              padding: "10px 12px",
              borderRadius: 8,
              border: "1px solid var(--border)",
              background: "rgba(15,23,42,0.9)",
              color: "var(--text)",
              fontSize: "var(--fs-14)",
            }}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{
              display: "block",
              width: "100%",
              margin: "0 0 20px 0",
              padding: "10px 12px",
              borderRadius: 8,
              border: "1px solid var(--border)",
              background: "rgba(15,23,42,0.9)",
              color: "var(--text)",
              fontSize: "var(--fs-14)",
            }}
          />
          <button
            type="submit"
            style={{
              width: "100%",
              padding: "10px 12px",
              marginBottom: 12,
              background:
                "linear-gradient(135deg, var(--primary), var(--primary-strong))",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              fontWeight: 600,
              cursor: "pointer",
              fontSize: "var(--fs-14)",
              boxShadow: "0 4px 12px rgba(124,58,237,0.3)",
            }}
          >
            {mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>

        <div style={{ marginTop: 16, textAlign: "center" }}>
          <button
            onClick={() => setMode(mode === "login" ? "register" : "login")}
            style={{
              background: "transparent",
              border: "none",
                color: "var(--primary)",
              cursor: "pointer",
              fontSize: "var(--fs-14)",
              textDecoration: "underline",
              fontWeight: 500,
            }}
          >
            {mode === "login" ? "Need an account? Sign up" : "Already have an account? Sign in"}
          </button>
        </div>

        {error && (
          <p style={{
            color: "#dc2626",
            marginTop: 16,
            fontSize: "var(--fs-13)",
            background: "rgba(220,38,38,0.1)",
            padding: 8,
            borderRadius: 6,
            border: "1px solid rgba(220,38,38,0.2)",
          }}>
            {error}
          </p>
        )}
      </div>
    </div>
  );
};

export default Login;