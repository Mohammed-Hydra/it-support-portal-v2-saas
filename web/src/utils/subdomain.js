const RESERVED = ["www", "api", "admin", "super", "app", "mail", "ftp"];

export function getSubdomain() {
  const host = window.location.hostname || "";
  const parts = host.toLowerCase().split(".");
  if (parts.length <= 2) return null;
  const sub = parts[0];
  return RESERVED.includes(sub) ? null : sub;
}

/** In dev on localhost: ?tenant=xxx or localStorage.devTenant so we can test tenant app without subdomains. */
export function getDevTenantOverride() {
  if (import.meta.env.PROD) return null;
  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get("tenant");
  if (fromQuery) return fromQuery.trim().toLowerCase();
  try {
    return (localStorage.getItem("devTenant") || "").trim().toLowerCase() || null;
  } catch {
    return null;
  }
}

/** Effective subdomain: real subdomain from host, or in dev the override so tenant app and API use it. */
export function getEffectiveSubdomain() {
  return getSubdomain() || getDevTenantOverride();
}

export function isSuperAdminDomain() {
  return !getEffectiveSubdomain();
}
