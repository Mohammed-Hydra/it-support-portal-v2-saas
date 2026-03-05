import { useEffect, useState } from "react";
import { apiRequest } from "../../api";

const BASE_DOMAIN = import.meta.env.VITE_SAAS_BASE_DOMAIN || window.location.hostname;

export function SuperAdminDashboardPage({ token, onLogout }) {
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    subdomain: "",
    name: "",
    companyName: "",
    adminEmail: "",
    adminPassword: "",
    adminName: "Admin",
  });

  const loadTenants = async () => {
    try {
      const rows = await apiRequest("/api/super-admin/tenants", { token });
      setTenants(rows);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTenants();
  }, [token]);

  const createTenant = async (e) => {
    e.preventDefault();
    try {
      await apiRequest("/api/super-admin/tenants", {
        token,
        method: "POST",
        body: JSON.stringify({
          subdomain: form.subdomain.trim().toLowerCase(),
          name: form.name || form.subdomain,
          companyName: form.companyName || form.name,
          adminEmail: form.adminEmail || undefined,
          adminPassword: form.adminPassword || undefined,
          adminName: form.adminName || "Admin",
        }),
      });
      setShowCreate(false);
      setForm({ subdomain: "", name: "", companyName: "", adminEmail: "", adminPassword: "", adminName: "Admin" });
      loadTenants();
    } catch (err) {
      alert(err.message || "Failed to create tenant");
    }
  };

  const isLocalhost = typeof window !== "undefined" && /^localhost$|^127\.0\.0\.1$/.test(window.location.hostname);

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1>Tenants</h1>
        <button type="button" onClick={onLogout}>Logout</button>
      </div>
      {isLocalhost && (
        <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 16 }}>
          Testing a tenant on localhost? Use <code>?tenant=subdomain</code> in the URL or set <code>localStorage.devTenant = &quot;subdomain&quot;</code>.
        </p>
      )}

      {showCreate ? (
        <div className="card" style={{ marginBottom: 24, padding: 20 }}>
          <h3 style={{ marginTop: 0 }}>Create Tenant</h3>
          <form onSubmit={createTenant} className="stack">
            <div className="grid-2">
              <input
                placeholder="Subdomain (e.g. client1)"
                value={form.subdomain}
                onChange={(e) => setForm({ ...form, subdomain: e.target.value })}
                required
              />
              <input
                placeholder="Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <input
              placeholder="Company Name"
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
            />
            <p style={{ fontSize: 13, color: "var(--muted)" }}>First admin (optional)</p>
            <div className="grid-2">
              <input
                type="email"
                placeholder="Admin Email"
                value={form.adminEmail}
                onChange={(e) => setForm({ ...form, adminEmail: e.target.value })}
              />
              <input
                type="password"
                placeholder="Admin Password"
                value={form.adminPassword}
                onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
              />
            </div>
            <input
              placeholder="Admin Name"
              value={form.adminName}
              onChange={(e) => setForm({ ...form, adminName: e.target.value })}
            />
            <div style={{ display: "flex", gap: 8 }}>
              <button type="submit">Create</button>
              <button type="button" className="btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
            </div>
          </form>
        </div>
      ) : (
        <button type="button" onClick={() => setShowCreate(true)} style={{ marginBottom: 24 }}>+ Create Tenant</button>
      )}

      {loading ? <p>Loading…</p> : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Subdomain</th>
                <th>Name</th>
                <th>Company</th>
                <th>Status</th>
                <th>URL</th>
              </tr>
            </thead>
            <tbody>
              {tenants.map((t) => (
                <tr key={t.id}>
                  <td>{t.subdomain}</td>
                  <td>{t.name}</td>
                  <td>{t.company_name || "-"}</td>
                  <td>{t.is_active ? "Active" : "Inactive"}</td>
                  <td>
                    <a href={`https://${t.subdomain}.${BASE_DOMAIN}`} target="_blank" rel="noreferrer">
                      {t.subdomain}.{BASE_DOMAIN}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
