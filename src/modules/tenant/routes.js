/**
 * Tenant config API - returns branding for the current tenant.
 * Requires tenant middleware (subdomain).
 */
const express = require("express");
const router = express.Router();

router.get("/tenant", (req, res) => {
  if (!req.tenant) {
    res.status(400).json({ error: "Tenant not found" });
    return;
  }
  res.json({
    subdomain: req.tenant.subdomain,
    name: req.tenant.name,
    companyName: req.tenant.company_name,
    logoUrl: req.tenant.logo_url,
    primaryColor: req.tenant.primary_color || "#2563eb",
  });
});

module.exports = { tenantRoutes: router };
