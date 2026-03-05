# IT Support Portal v2 (SaaS)

Multi-tenant IT support portal: subdomain per tenant, super admin at the main domain, and full ticket/help-center workflows per tenant.

## Stack

- **Backend:** Node.js, Express, PostgreSQL (schema-per-tenant in `saas` + per-tenant schemas)
- **Frontend:** React 19, Vite, React Router

## Quick start

1. **Database:** Create a PostgreSQL database and set `DATABASE_URL` in `.env` (see `.env.example`).
2. **Backend:**  
   `npm install && npm run dev`  
   Migrations run on startup and create `saas` schema, `super_admins`, and `tenants` tables.
3. **Frontend:**  
   `cd web && npm install && npm run dev`  
   Set `VITE_API_BASE=http://localhost:5000` in `web/.env` if the API is on port 5000.
4. **Super Admin:** Open the app **without a subdomain** (e.g. `http://localhost:5173`).  
   Log in with `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD` from `.env` (default: `super@admin.local` / `ChangeThisPassword123!`).
5. **Create a tenant:** In Super Admin, click “Create Tenant”, set subdomain (e.g. `acme`), name, and optionally first admin email/password.  
   Each tenant gets its own DB schema and branding (logo, primary color).

## SaaS model

| Where you open the app | What you see |
|------------------------|--------------|
| **Main domain** (e.g. `support.yourcompany.com` or `localhost:5173`) | Super Admin: list tenants, create/edit tenants, links to tenant URLs. |
| **Tenant subdomain** (e.g. `acme.support.yourcompany.com`) | That tenant’s support portal: login, tickets, help center, etc. |

- Tenants are identified by **subdomain**. The backend resolves tenant from `Host` and sets the DB search path to that tenant’s schema.
- Super admin and health endpoints skip tenant resolution; all other `/api` routes require a valid tenant (subdomain).

## Local development without subdomains

On localhost there is no subdomain, so you normally see only the Super Admin UI. To test a **tenant** on localhost:

1. **Query param:** Open e.g. `http://localhost:5173?tenant=acme` (use a subdomain you created in Super Admin). The app and API will act as tenant `acme`.
2. **LocalStorage:** Set `localStorage.devTenant = 'acme'` in the browser console; then reload. Same effect as `?tenant=acme`.
3. **Backend:** In development the backend accepts tenant from the `X-Tenant-Subdomain` header or `?tenant=` query param. The frontend sends this automatically when `?tenant=` or `devTenant` is set.

Optional: set `SAAS_DEV_TENANT_OVERRIDE=1` in `.env` to enable the header/query override even when `NODE_ENV` is not `development`.

## Production

- Point your main domain (e.g. `support.yourcompany.com`) at the app so that:
  - `support.yourcompany.com` → Super Admin.
  - `*.support.yourcompany.com` or `tenant.support.yourcompany.com` → tenant portal (ensure wildcard DNS or explicit CNAMEs).
- Set `VITE_SAAS_BASE_DOMAIN=support.yourcompany.com` so Super Admin “tenant URL” links use the correct host.
- Use a strong `JWT_SECRET` and secure `SUPER_ADMIN_PASSWORD`.

## Scripts

| Command | Description |
|--------|--------------|
| `npm run dev` | Start backend (migrates DB, serves API and optional `web/dist`) |
| `npm run web:dev` | Start Vite dev server for frontend |
| `npm run build` | Install web deps and build frontend to `web/dist` |
| `npm run web:build` | Build frontend only |
