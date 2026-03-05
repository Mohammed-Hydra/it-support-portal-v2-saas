# IT Support Portal v2 SaaS – Step-by-Step Setup

## Step 1: Copy the `.env` file

1. Open `D:\IT support portal v2\.env` (the original project).
2. Copy it to `D:\IT support portal v2-SaaS\.env`.
3. Or create a new `.env` in the SaaS folder with at least:

```
DATABASE_URL=postgresql://USER:PASSWORD@HOST:PORT/DATABASE
JWT_SECRET=your-secret-key
SUPER_ADMIN_EMAIL=super@admin.local
SUPER_ADMIN_PASSWORD=ChangeThisPassword123!
```

Replace `USER`, `PASSWORD`, `HOST`, `PORT`, and `DATABASE` with your PostgreSQL details.

---

## Step 2: Check PostgreSQL

1. Make sure PostgreSQL is installed and running.
2. Test the connection:
   - Open pgAdmin, DBeaver, or run: `psql -U postgres -h localhost`
   - Confirm you can connect with the same user/password as in `DATABASE_URL`.

---

## Step 3: Start the backend

1. Open a terminal.
2. Go to the SaaS folder:
   ```
   cd "D:\IT support portal v2-SaaS"
   ```
3. Install dependencies (if not done):
   ```
   npm install
   ```
4. Start the server:
   ```
   npm start
   ```
5. You should see:
   ```
   IT Support Portal v2 backend running on http://localhost:5000
   ```

---

## Step 4: Open the Super Admin dashboard

1. In your browser, go to: **http://localhost:5000**
2. You should see the Super Admin login page.
3. Log in with:
   - **Email:** `SUPER_ADMIN_EMAIL` from `.env` (e.g. `super@admin.local`)
   - **Password:** `SUPER_ADMIN_PASSWORD` from `.env` (e.g. `ChangeThisPassword123!`)

---

## Step 5: Create your first tenant

1. After login, click **"+ Create Tenant"**.
2. Fill in:
   - **Subdomain:** e.g. `client1` (will become `client1.yourdomain.com`)
   - **Name:** e.g. `Client One`
   - **Company Name:** e.g. `Acme Corp`
   - **Admin Email:** e.g. `admin@client1.com` (optional)
   - **Admin Password:** e.g. `Admin123!` (optional)
3. Click **Create**.

---

## Step 6: Access the tenant portal (local testing)

Because `client1.localhost` may not work on all systems, use one of these:

### Option A: Use `localhost` with a port

1. Start the web dev server:
   ```
   cd "D:\IT support portal v2-SaaS\web"
   npm run dev
   ```
2. Open **http://localhost:5173** (or the port Vite shows).
3. For tenant access, you need subdomains (see Option B).

### Option B: Use subdomains with hosts file

1. Open `C:\Windows\System32\drivers\etc\hosts` as Administrator.
2. Add:
   ```
   127.0.0.1 client1.localhost
   ```
3. Save the file.
4. Open **http://client1.localhost:5000** in your browser.
5. Log in with the tenant admin email/password you set in Step 5.

---

## Step 7: Production deployment

1. Set your base domain in the web build:
   - Create `D:\IT support portal v2-SaaS\web\.env` with:
     ```
     VITE_SAAS_BASE_DOMAIN=yourdomain.com
     ```
2. Build the frontend:
   ```
   cd "D:\IT support portal v2-SaaS"
   npm run build
   ```
3. Deploy to Vercel (or your host) with:
   - **Build Command:** `npm run build`
   - **Output Directory:** `web/dist` (if needed)
   - **Root Directory:** project root
4. Configure DNS:
   - `yourdomain.com` → main domain (Super Admin)
   - `*.yourdomain.com` → wildcard for tenants (e.g. `client1.yourdomain.com`)

---

## Troubleshooting

| Problem | Solution |
|--------|----------|
| `DATABASE_URL is required` | Add `require("dotenv").config()` at the top of `src/index.js` (already done) and ensure `.env` exists. |
| `Tenant or user not found` | Check PostgreSQL credentials in `DATABASE_URL`. Verify the database is running and reachable. |
| `Tenant not found` when opening subdomain | Create the tenant in Super Admin first. Ensure the subdomain matches (e.g. `client1`). |
| Can't access `client1.localhost` | Add `127.0.0.1 client1.localhost` to your hosts file. |
| Super Admin login fails | Ensure the server has run at least once (to seed the super admin). Check `SUPER_ADMIN_EMAIL` and `SUPER_ADMIN_PASSWORD` in `.env`. |
