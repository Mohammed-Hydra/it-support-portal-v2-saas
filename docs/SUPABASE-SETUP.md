# Supabase Setup for IT Support Portal v2 SaaS

## Step 1: Get your Supabase connection string

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project (or create one)
3. If the project is **paused** (free tier): click **Restore project**
4. Go to **Project Settings** (gear icon) → **Database**
5. Under **Connection string**, choose **URI**
6. Copy the connection string. It looks like:
   ```
   postgresql://postgres.[PROJECT-REF]:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres
   ```
   Or for **direct connection**:
   ```
   postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres
   ```

---

## Step 2: Use the correct connection string

**For long-running servers (recommended):** use the **Session** or **Transaction** pooler (port **6543**).

**Format:**
```
postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres
```

**Important:**
- Replace `[YOUR-PASSWORD]` with your **database password** (from Project Settings → Database)
- If your password has special characters (`@`, `#`, `%`, etc.), URL-encode them:
  - `@` → `%40`
  - `#` → `%23`
  - `%` → `%25`

---

## Step 3: Configure `.env`

Create or edit `D:\IT support portal v2-SaaS\.env`:

```env
DATABASE_URL=postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?sslmode=require
PGSSLMODE=require

JWT_SECRET=your-secret-key
SUPER_ADMIN_EMAIL=super@admin.local
SUPER_ADMIN_PASSWORD=ChangeThisPassword123!
```

---

## Step 4: If "Tenant or user not found" persists

| Check | Action |
|-------|--------|
| **Project paused** | Supabase Dashboard → Restore project |
| **Wrong password** | Project Settings → Database → Reset database password |
| **Use direct connection** | Try the **direct** URI (port 5432) instead of pooler (6543) |
| **SSL** | Ensure `?sslmode=require` is in the URL or `PGSSLMODE=require` is set |

---

## Step 5: Test the connection

```bash
cd "D:\IT support portal v2-SaaS"
npm start
```

You should see:
```
IT Support Portal v2 backend running on http://localhost:5000
```

---

## Supabase connection string examples

**Pooler (port 6543):**
```
postgresql://postgres.abcdefghijklmnop:MyPassword123@aws-0-us-east-1.pooler.supabase.com:6543/postgres?sslmode=require
```

**Direct (port 5432):**
```
postgresql://postgres:MyPassword123@db.abcdefghijklmnop.supabase.co:5432/postgres?sslmode=require
```
