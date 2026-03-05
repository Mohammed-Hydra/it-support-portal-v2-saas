/**
 * Tenant resolution middleware.
 * Extracts subdomain from host, resolves tenant, attaches to req.tenant.
 * Wraps next() in requestContext.runWithTenant so DB queries use tenant schema.
 */
const { getSubdomainFromHost, getTenantBySubdomain, getTenantSchemaName } = require("../lib/tenant");
const { runWithTenant } = require("../lib/requestContext");

const DEV_TENANT_OVERRIDE = process.env.NODE_ENV === "development" || process.env.SAAS_DEV_TENANT_OVERRIDE === "1";

async function tenantMiddleware(req, res, next) {
  if (req.path.startsWith("/api/super-admin") || req.path === "/api/health") {
    return next();
  }

  let subdomain;
  if (DEV_TENANT_OVERRIDE) {
    const headerSub = (req.get("x-tenant-subdomain") || "").trim().toLowerCase();
    const querySub = (req.query.tenant || "").trim().toLowerCase();
    subdomain = headerSub || querySub || null;
  }
  if (!subdomain) {
    const host = req.get("host") || req.hostname || "";
    subdomain = getSubdomainFromHost(host);
  }

  if (!subdomain) {
    return res.status(400).json({ error: "Subdomain required. Use client.yourdomain.com" });
  }

  const tenant = await getTenantBySubdomain(subdomain);
  if (!tenant) {
    return res.status(404).json({ error: "Tenant not found or inactive" });
  }

  const schemaName = getTenantSchemaName(subdomain);
  req.tenant = {
    ...tenant,
    schemaName,
  };

  runWithTenant(req.tenant, () => next());
}

module.exports = { tenantMiddleware };
