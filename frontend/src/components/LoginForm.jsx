import { useState } from "react";

const API_URL = "http://localhost:5000";

export default function LoginForm({ onLoginSuccess }) {
  const [email, setEmail] = useState("admin@retailpro.com");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      setError("");
      setSubmitting(true);
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed");

      onLoginSuccess(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemoAccount(role) {
    setError("");
    if (role === "admin") {
      setEmail("admin@retailpro.com");
      setPassword("admin123");
    } else {
      setEmail("cashier@retailpro.com");
      setPassword("cashier123");
    }
  }

  return (
    <div style={{ maxWidth: 400, margin: "4rem auto", padding: "1.5rem", background: "#fff", border: "1px solid #cbd5e1", borderRadius: 8 }}>
      <h1 style={{ fontSize: 22, marginBottom: 6 }}>Retail Pro Sign In</h1>
      <p style={{ fontSize: 14, color: "#475569", marginBottom: 16 }}>
        Sign in with your Admin or Cashier account to continue.
      </p>

      {error && <p style={{ color: "crimson", marginBottom: 12 }}>{error}</p>}

      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12 }}>
        <input
          type="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button
          type="submit"
          disabled={submitting}
          style={{ backgroundColor: "#0284c7", color: "#fff", border: "none", padding: "10px 0", fontWeight: "bold" }}
        >
          {submitting ? "Signing in..." : "Sign In"}
        </button>
      </form>

      <div style={{ marginTop: 16, paddingTop: 12, borderTop: "1px solid #e2e8f0", fontSize: 13 }}>
        <p style={{ marginBottom: 8, color: "#475569" }}>Quick-fill test accounts:</p>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" onClick={() => fillDemoAccount("admin")}>
            Use Admin
          </button>
          <button type="button" onClick={() => fillDemoAccount("cashier")}>
            Use Cashier
          </button>
        </div>
      </div>
    </div>
  );
}