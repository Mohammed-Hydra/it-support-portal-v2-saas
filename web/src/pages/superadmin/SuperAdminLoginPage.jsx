import { useState } from "react";
import { apiRequest } from "../../api";

export function SuperAdminLoginPage({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiRequest("/api/super-admin/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      onLogin(res);
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ maxWidth: 360, margin: "60px auto", padding: 24 }}>
      <h1 style={{ marginBottom: 8 }}>Super Admin</h1>
      <p style={{ color: "var(--muted)", marginBottom: 24 }}>Manage tenants</p>
      {error ? <p className="error" style={{ marginBottom: 16 }}>{error}</p> : null}
      <form onSubmit={handleSubmit} className="stack">
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="current-password"
        />
        <button type="submit" disabled={loading}>{loading ? "Signing in…" : "Sign in"}</button>
      </form>
    </div>
  );
}
