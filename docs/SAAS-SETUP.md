# IT Support Portal v2 – SaaS Setup

## Overview

This is the multi-tenant SaaS version of the IT Support Portal. Each client gets their own subdomain (e.g. `client1.yourdomain.com`) with isolated data and optional branding.

## Architecture

- **Subdomain-based routing**: `client1.yourdomain.com` → tenant "client1"
- **Schema-per-tenant**: Each tenant has a separate PostgreSQL schema (`tenant_client1`) for full data isolation
- **Super-admin**: Main domain (no subdomain) for tenant management
- **Branding**: Logo, primary color, company name per tenant

## Setup

### 1. Database

Use the same PostgreSQL database as the single-tenant version. Run migrations:

```bash
npm start
```

The app runs `schema-saas.sql` on startup (creates `saas.tenants`, `saas.super_admins`).

### 2. Environment Variables

```env
DATABASE_URL=postgresql://...
JWT_SECRET=your-secret

# Super admin (first login)
SUPER_ADMIN_EMAIL=super@admin.local
SUPER_ADMIN_PASSWORD=ChangeThisPassword123!

# For production subdomain routing
VITE_SAAS_BASE_DOMAIN=yourdomain.com
```

### 3. Super Admin

1. Open the main domain (e.g. `https://yourdomain.com` or `http://localhost:3000`)
2. Log in with `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD`
3. Create tenants from the dashboard

### 4. Creating a Tenant

- **Subdomain**: e.g. `client1` → `client1.yourdomain.com`
- **Name** / **Company**: Display name
- **Admin Email** / **Password**: First admin user for that tenant (optional)

### 5. Local Development with Subdomains

For local testing with subdomains:

- Add to `C:\Windows\System32\drivers\etc\hosts`:
  ```
  127.0.0.1 client1.localhost
  127.0.0.1 localhost
  ```
- Access `http://client1.localhost:3000` for tenant, `http://localhost:3000` for super-admin

## Resend Email

Per-tenant Resend API keys can be stored in the tenant record. The schema supports `resend_api_key_encrypted`. For now, use the global `RESEND_API_KEY` env var; per-tenant keys can be wired in later.

## Reserved Subdomains

These subdomains are reserved and cannot be used for tenants: `www`, `api`, `admin`, `super`, `app`, `mail`, `ftp`.
