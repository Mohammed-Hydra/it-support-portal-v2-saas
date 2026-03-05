-- SaaS shared schema (public) - tenants and super-admins
-- Run this first. Per-tenant schemas are created dynamically.

CREATE SCHEMA IF NOT EXISTS saas;

CREATE TABLE IF NOT EXISTS saas.tenants (
  id BIGSERIAL PRIMARY KEY,
  subdomain TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  company_name TEXT,
  logo_url TEXT,
  primary_color TEXT DEFAULT '#2563eb',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  resend_api_key_encrypted TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saas.super_admins (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT 'Super Admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tenants_subdomain ON saas.tenants(subdomain);
CREATE INDEX IF NOT EXISTS idx_tenants_active ON saas.tenants(is_active) WHERE is_active = TRUE;
