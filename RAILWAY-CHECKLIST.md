# Railway checklist — fayewang-dot

GitHub repo (confirmed): **https://github.com/fayewang-dot/l-real-estate-sales**

Copy your **public domain** from Railway: **Project → Service → Settings → Networking → Public Networking → Domain**.

It looks like: `https://something-production.up.railway.app` (yours will differ).

---

## Required variables (Railway → Variables)

| Variable | Required | Example / rule |
|----------|----------|----------------|
| `DATA_DIR` | **Yes** | `/data` |
| `NEXT_PUBLIC_APP_URL` | **Yes** | Your public URL, **no trailing slash** |
| `PORTAL_PASSWORD` | **Yes** | Strong password (Agent login) |
| `NODE_ENV` | Auto | Railway sets `production` |
| `ANTHROPIC_API_KEY` | Optional | For AI-generated copy |
| `ALLOW_SALES_SYNC` | Optional | Set `1` only if you need `/api/sales-records/sync` in production |

### `NEXT_PUBLIC_APP_URL` — common mistakes

- Wrong: `http://localhost:3000`
- Wrong: `https://xxx.up.railway.app/` (trailing slash)
- Right: `https://xxx.up.railway.app`

After the first deploy, Railway gives you a domain → paste it into `NEXT_PUBLIC_APP_URL` → click **Redeploy** (build must rerun so Next.js bakes in the URL for share links).

---

## Volume (required for data that survives redeploy)

| Setting | Value |
|---------|--------|
| Mount path | `/data` |
| Variable | `DATA_DIR=/data` |

Stores:

- `/data/proposals.json` — all proposals + portal history
- `/data/sales-records.json` — comparable sales

---

## Service settings

| Setting | Value |
|---------|--------|
| Source | GitHub `fayewang-dot/l-real-estate-sales` |
| Branch | `main` |
| Builder | Dockerfile (`Dockerfile` + `railway.json`) |
| Health check | `/` (configured in `railway.json`) |

---

## Your live URLs (replace `BASE` with your Railway domain)

| Page | URL |
|------|-----|
| Home | `BASE/` |
| Agent login | `BASE/portal/login` |
| Portal history | `BASE/portal` |
| Create proposal | `BASE/create` |
| Demo presentation | `BASE/p/south-yarra-demo-prestige` |

Share links copied in Portal use: `BASE/p/{slug}`

---

## After first successful deploy

1. Open `BASE/portal/login` and sign in with `PORTAL_PASSWORD`.
2. Optional demo data (Railway Shell or one-off job):

```bash
npm run seed:demo
npm run import-sales-seed
```

3. Verify locally:

```powershell
powershell -File scripts\verify-railway.ps1 -BaseUrl "https://YOUR-DOMAIN.up.railway.app"
```

---

## Send me your domain

Paste the domain from Railway Networking (one line). I can verify endpoints and confirm variables match.
