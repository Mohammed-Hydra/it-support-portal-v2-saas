const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { getMany, getOne, query } = require("../../db/client");
const { createTenant } = require("../../lib/tenant");

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "change-me-v2";

function superAdminAuthRequired(req, res, next) {
  try {
    const auth = req.header("authorization") || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
    if (!token) {
      res.status(401).json({ error: "Missing token" });
      return;
    }
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== "super_admin") {
      res.status(403).json({ error: "Super admin access required" });
      return;
    }
    req.superAdmin = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: "Invalid token" });
  }
}

function signSuperAdminToken(admin) {
  return jwt.sign(
    { sub: admin.id, email: admin.email, role: "super_admin" },
    JWT_SECRET,
    { expiresIn: "12h" }
  );
}

router.post("/super-admin/login", async (req, res) => {
  try {
    const email = (req.body.email || "").trim().toLowerCase();
    const password = (req.body.password || "").trim();
    if (!email || !password) {
      res.status(400).json({ error: "Email and password required" });
      return;
    }
    const admin = await getOne(
      "SELECT id, email, password_hash, name FROM saas.super_admins WHERE email = $1",
      [email]
    );
    if (!admin) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const ok = await bcrypt.compare(password, admin.password_hash);
    if (!ok) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const token = signSuperAdminToken(admin);
    res.json({
      token,
      user: { id: admin.id, email: admin.email, name: admin.name, role: "super_admin" },
    });
  } catch (error) {
    res.status(500).json({ error: "Login failed" });
  }
});

router.get("/super-admin/me", superAdminAuthRequired, async (req, res) => {
  const admin = await getOne(
    "SELECT id, email, name FROM saas.super_admins WHERE id = $1",
    [req.superAdmin.sub]
  );
  if (!admin) {
    res.status(404).json({ error: "Super admin not found" });
    return;
  }
  res.json({ id: admin.id, email: admin.email, name: admin.name, role: "super_admin" });
});

router.get("/super-admin/tenants", superAdminAuthRequired, async (req, res) => {
  const tenants = await getMany(
    "SELECT id, subdomain, name, company_name, logo_url, primary_color, is_active, created_at FROM saas.tenants ORDER BY created_at DESC"
  );
  res.json(tenants);
});

router.post("/super-admin/tenants", superAdminAuthRequired, async (req, res) => {
  try {
    const {
      subdomain,
      name,
      companyName,
      logoUrl,
      primaryColor,
      resendApiKey,
      adminEmail,
      adminPassword,
      adminName,
    } = req.body;

    const tenant = await createTenant({
      subdomain,
      name: name || subdomain,
      companyName: companyName || name,
      logoUrl: logoUrl || null,
      primaryColor: primaryColor || "#2563eb",
      resendApiKey: resendApiKey || null,
    });

    if (adminEmail && adminPassword) {
      const pool = require("../../db/client").pool;
      const schemaName = `tenant_${String(subdomain).replace(/[^a-z0-9_]/g, "_")}`;
      const client = await pool.connect();
      try {
        await client.query(`SET search_path TO "${schemaName}", public`);
        const passwordHash = await bcrypt.hash(String(adminPassword).trim(), 10);
        await client.query(
          `INSERT INTO users (name, email, password_hash, role, is_active, locale)
           VALUES ($1, $2, $3, 'admin', TRUE, 'en')`,
          [adminName || "Admin", adminEmail.trim().toLowerCase(), passwordHash]
        );
        const policies = [
          ["Default Low", "Low", 240, 4320],
          ["Default Medium", "Medium", 120, 2880],
          ["Default High", "High", 60, 1440],
          ["Default Critical", "Critical", 30, 480],
        ];
        for (const p of policies) {
          await client.query(
            `INSERT INTO sla_policies (name, priority, first_response_minutes, resolution_minutes, is_default)
             VALUES ($1, $2, $3, $4, TRUE)`,
            p
          );
        }
      } finally {
        client.release();
      }
    }

    res.status(201).json(tenant);
  } catch (error) {
    res.status(400).json({ error: error.message || "Failed to create tenant" });
  }
});

router.patch("/super-admin/tenants/:id", superAdminAuthRequired, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, companyName, logoUrl, primaryColor, isActive, resendApiKey } = req.body;
    const updates = [];
    const params = [];
    let idx = 1;
    if (name != null) { updates.push(`name = $${idx++}`); params.push(name); }
    if (companyName != null) { updates.push(`company_name = $${idx++}`); params.push(companyName); }
    if (logoUrl != null) { updates.push(`logo_url = $${idx++}`); params.push(logoUrl); }
    if (primaryColor != null) { updates.push(`primary_color = $${idx++}`); params.push(primaryColor); }
    if (typeof isActive === "boolean") { updates.push(`is_active = $${idx++}`); params.push(isActive); }
    if (resendApiKey != null) { updates.push(`resend_api_key_encrypted = $${idx++}`); params.push(resendApiKey); }
    if (updates.length === 0) {
      res.status(400).json({ error: "No fields to update" });
      return;
    }
    updates.push(`updated_at = NOW()`);
    params.push(id);
    await query(
      `UPDATE saas.tenants SET ${updates.join(", ")} WHERE id = $${idx}`,
      params
    );
    const tenant = await getOne("SELECT id, subdomain, name, company_name, logo_url, primary_color, is_active FROM saas.tenants WHERE id = $1", [id]);
    res.json(tenant);
  } catch (error) {
    res.status(500).json({ error: "Failed to update tenant" });
  }
});

module.exports = { superAdminRoutes: router };
