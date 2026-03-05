/**
 * Tenant resolution and schema management for SaaS.
 * Subdomain-based: client1.portal.com -> tenant with subdomain "client1"
 */

const { query, getOne } = require("../db/client");

const RESERVED_SUBDOMAINS = ["www", "api", "admin", "super", "app", "mail", "ftp"];

/**
 * Extract subdomain from host.
 * Examples: client1.portal.com -> client1, localhost -> null
 */
function getSubdomainFromHost(host) {
  if (!host || typeof host !== "string") return null;
  const parts = host.toLowerCase().split(".");
  if (parts.length <= 2) return null;
  const sub = parts[0];
  if (RESERVED_SUBDOMAINS.includes(sub)) return null;
  return sub;
}

/**
 * Get tenant by subdomain. Returns null if not found or inactive.
 */
async function getTenantBySubdomain(subdomain) {
  if (!subdomain) return null;
  return getOne(
    `SELECT id, subdomain, name, company_name, logo_url, primary_color, is_active, resend_api_key_encrypted
     FROM saas.tenants WHERE subdomain = $1 AND is_active = TRUE`,
    [subdomain]
  );
}

/**
 * Get tenant schema name (tenant_<subdomain>)
 */
function getTenantSchemaName(subdomain) {
  if (!subdomain) return null;
  const safe = String(subdomain).replace(/[^a-z0-9_]/g, "_");
  return `tenant_${safe}`;
}

/**
 * Set search_path for tenant. Call before any tenant-scoped queries.
 */
async function setTenantSchema(client, schemaName) {
  await client.query("SET search_path TO $1, public", [schemaName]);
}

/**
 * Create a new tenant: insert into saas.tenants and create schema with all tables.
 */
async function createTenant({ subdomain, name, companyName, logoUrl, primaryColor, resendApiKey }) {
  const sub = String(subdomain || "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "-");
  if (!sub) throw new Error("Subdomain is required");
  if (RESERVED_SUBDOMAINS.includes(sub)) throw new Error(`Subdomain "${sub}" is reserved`);

  const existing = await getOne("SELECT id FROM saas.tenants WHERE subdomain = $1", [sub]);
  if (existing) throw new Error(`Tenant with subdomain "${sub}" already exists`);

  const schemaName = getTenantSchemaName(sub);

  const pool = require("../db/client").pool;
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(`INSERT INTO saas.tenants (subdomain, name, company_name, logo_url, primary_color, resend_api_key_encrypted)
      VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [sub, name || sub, companyName || name || sub, logoUrl || null, primaryColor || "#2563eb", resendApiKey || null]
    );

    await client.query(`CREATE SCHEMA IF NOT EXISTS ${schemaName}`);
    await client.query(`SET search_path TO ${schemaName}`);

    await createTenantSchema(client);

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  return getTenantBySubdomain(sub);
}

async function createTenantSchema(client) {
  const ddl = `
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','agent','requester')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  locale TEXT NOT NULL DEFAULT 'en',
  phone TEXT,
  company_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx ON users(email);

CREATE TABLE IF NOT EXISTS contacts (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  company TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tickets (
  id BIGSERIAL PRIMARY KEY,
  subject TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'New',
  priority TEXT NOT NULL DEFAULT 'Medium',
  channel TEXT NOT NULL DEFAULT 'Portal',
  category TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  requester_user_id BIGINT,
  requester_phone TEXT,
  requester_company_name TEXT,
  requester_contact_id BIGINT,
  assigned_agent_id BIGINT,
  first_response_due_at TIMESTAMPTZ,
  resolution_due_at TIMESTAMPTZ,
  first_response_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  merged_into_ticket_id BIGINT,
  requester_name TEXT,
  requester_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ticket_collaborators (
  id BIGSERIAL PRIMARY KEY,
  ticket_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(ticket_id, user_id)
);

CREATE TABLE IF NOT EXISTS ticket_messages (
  id BIGSERIAL PRIMARY KEY,
  ticket_id BIGINT NOT NULL,
  author_user_id BIGINT,
  source TEXT NOT NULL,
  body TEXT,
  attachment_url TEXT,
  is_internal BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  actor_user_id BIGINT,
  ticket_id BIGINT,
  action TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sla_policies (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  priority TEXT NOT NULL,
  first_response_minutes INTEGER NOT NULL,
  resolution_minutes INTEGER NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  category TEXT,
  department TEXT,
  channel TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS automation_rules (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  trigger_event TEXT NOT NULL,
  condition_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  action_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  execution_order INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS automation_runs (
  id BIGSERIAL PRIMARY KEY,
  rule_id BIGINT,
  ticket_id BIGINT,
  event_name TEXT NOT NULL,
  matched BOOLEAN NOT NULL DEFAULT FALSE,
  actions_applied JSONB NOT NULL DEFAULT '{}'::jsonb,
  error_message TEXT,
  actor_user_id BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS requester_magic_links (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_ip TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL,
  token_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS kb_articles (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  category TEXT NOT NULL,
  body TEXT NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_by BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS channel_threads (
  id BIGSERIAL PRIMARY KEY,
  source TEXT NOT NULL,
  thread_key TEXT NOT NULL,
  ticket_id BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(source, thread_key)
);

CREATE TABLE IF NOT EXISTS deleted_user_emails (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL,
  deleted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_by_user_id BIGINT,
  reason TEXT
);

CREATE TABLE IF NOT EXISTS notifications (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL,
  ticket_id BIGINT,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  read_at TIMESTAMPTZ,
  actor_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS requester_email_preferences (
  email TEXT NOT NULL PRIMARY KEY,
  notify_on_message BOOLEAN NOT NULL DEFAULT TRUE,
  notify_on_status_change BOOLEAN NOT NULL DEFAULT TRUE,
  notify_on_assignment BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS custom_field_definitions (
  id BIGSERIAL PRIMARY KEY,
  key TEXT NOT NULL,
  label TEXT NOT NULL,
  field_type TEXT NOT NULL DEFAULT 'text',
  category_filter TEXT[],
  is_required BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ticket_custom_fields (
  id BIGSERIAL PRIMARY KEY,
  ticket_id BIGINT NOT NULL,
  field_key TEXT NOT NULL,
  field_value TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(ticket_id, field_key)
);

CREATE TABLE IF NOT EXISTS canned_responses (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  category_filter TEXT[],
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ticket_templates (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  description TEXT,
  category TEXT,
  priority TEXT NOT NULL DEFAULT 'Medium',
  custom_fields_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_preferences (
  user_id BIGINT NOT NULL PRIMARY KEY,
  sound_on_notification BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, endpoint)
);

CREATE TABLE IF NOT EXISTS integration_webhooks (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('slack','teams')),
  webhook_url TEXT NOT NULL,
  events TEXT[] NOT NULL DEFAULT '{new_ticket,new_message}'::text[],
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id) WHERE read_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications(user_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_requester_magic_token ON requester_magic_links(token_hash);
CREATE UNIQUE INDEX IF NOT EXISTS idx_password_reset_token ON password_reset_tokens(token_hash);
CREATE UNIQUE INDEX IF NOT EXISTS idx_kb_slug ON kb_articles(slug);
CREATE UNIQUE INDEX IF NOT EXISTS idx_deleted_emails ON deleted_user_emails(email);
  `;

  const statements = ddl.split(";").map((s) => s.trim()).filter(Boolean);
  for (const stmt of statements) {
    await client.query(stmt);
  }
}

module.exports = {
  getSubdomainFromHost,
  getTenantBySubdomain,
  getTenantSchemaName,
  setTenantSchema,
  createTenant,
  createTenantSchema,
  RESERVED_SUBDOMAINS,
};
