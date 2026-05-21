# L Real Estate Sales — Prestige Sales Platform

**L Real Estate Prestige Sales Platform** — luxury vendor listing presentations for Melbourne prestige property.

> Stable backup: `c:\AI\melbourne-proposal` (unchanged)  
> Active development: **`c:\AI\LRealEstateSales`**

## Run locally (Windows 最简单)

**双击** 项目根目录里的 `启动网站.bat` — 会自动打开浏览器并启动服务器。

或在终端：

```powershell
cd c:\AI\LRealEstateSales
npm run dev
```

首次使用若缺依赖，先执行一次 `npm install`。

已为你准备好 `.env.local` 和演示数据；**不需要登录**。

- Home: http://localhost:3000  
- Create: http://localhost:3000/create  
- Sample: http://localhost:3000/p/south-yarra-demo-prestige  

## Features

- 17-section prestige presentation (Appraisal Sales foundation)
- **EN / 中文 / bilingual** — header toggle + proposal language at create
- **Prestige comparable sales** — select from agency sold records
- **Accurate images** — detail-page scrape + `manualImageUrl` overrides
- Claude AI copy (director-level tone)
- Share link + branded PDF export

## Sold listings

```bash
npm run scrape-sales
```

Data: `.data/sales-records.json`  
Manual image fixes: `.data/sales-image-overrides.json` (preserved on re-scrape)

```json
{
  "listing-id": { "manualImageUrl": "https://correct-image.jpg" }
}
```

## Branding

All UI shows **L Real Estate Sales**.
