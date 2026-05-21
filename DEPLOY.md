# Deploy L Real Estate Sales (persistent links + portal)

**中文一步步教程（含 GitHub / Railway 开户）：见 [SETUP-GITHUB-RAILWAY.zh-CN.md](./SETUP-GITHUB-RAILWAY.zh-CN.md)**  
**本机一键推送：** 双击 `一键上线.bat`

Share links (`/p/your-slug`) and the agent portal only stay online when the app runs on a **hosted server** with **persistent storage**. Local `npm run dev` stops when your PC is off.

**Planned URLs** (after deploy; exact host from Railway Networking):

| Purpose | Path |
|---------|------|
| Public site | `https://lre-prestige-sales-production.up.railway.app/` |
| Agent portal | `.../portal/login` |
| Sample proposal | `.../p/south-yarra-demo-prestige` |

## Recommended: Railway (like listing-proposal-production)

1. Push this folder to GitHub.
2. Create a [Railway](https://railway.app) project → Deploy from repo → select `LRealEstateSales`.
3. **Volume**: add a volume mounted at `/data`.
4. **Variables**:
   - `DATA_DIR` = `/data`
   - `NEXT_PUBLIC_APP_URL` = `https://<your-app>.up.railway.app` (no trailing slash)
   - `PORTAL_PASSWORD` = your private password
   - `ANTHROPIC_API_KEY` = optional (for AI copy)
5. Redeploy. Open `/portal/login` to sign in and see all proposals.

Vendor links look like: `https://<your-app>.up.railway.app/p/south-yarra-demo-prestige`

## Vercel (not recommended for file storage)

Vercel serverless disks are ephemeral — proposals disappear after redeploy unless you add Supabase or another database later.

## Local development

```bash
npm install
npm run seed:demo
npm run dev
```

- Portal: http://localhost:3000/portal/login (default password in `.env.example`)
- Create: http://localhost:3000/create (requires portal login)
- Sample: http://localhost:3000/p/south-yarra-demo-prestige

Refresh sales seed images:

```bash
node scripts/import-sales-seed.mjs
```
