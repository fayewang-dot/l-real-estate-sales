# Sales OS — Melbourne Agency MVP

Internal real estate sales operations tool for Faye. Upload Sales Authority PDFs, review extracted fields, manage listing workflow, and copy bilingual advertising fee email drafts.

## Features

- **Listings dashboard** — create and track property listings
- **Listing workflow** — 17 stages, confirm/undo independently, audit trail for out-of-order confirmations
- **Authority import** — PDF text extraction via `pdfjs-dist`, manual fallback
- **Template library** — bilingual EN + 中文 advertising fee email with placeholders
- **Payment settings** — editable `{{paymentInstructions}}` (no hard-coded bank details)

## Tech

- Next.js 15 (App Router), TypeScript, Tailwind CSS
- Browser `localStorage` via repository pattern (`src/lib/storage/`) — ready for Supabase swap
- Gmail OAuth send (after review checkbox) — see Settings → Gmail

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Data

All data is stored in the browser until Supabase is wired. Replace `listingRepo` / `settingsRepo` in `src/lib/storage/index.ts` with a Supabase implementation implementing the same interfaces in `src/lib/storage/types.ts`.
