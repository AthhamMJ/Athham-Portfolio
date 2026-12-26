# Dark Editorial Portfolio Template

A production-ready, resellable portfolio template built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Public Vercel Blob** storage — no database required.

Every headline, button label, project card, process step, accent color, quote, contact detail, SEO title, description, and favicon is editable from the built-in `/admin` dashboard.

---

## One-Click Deploy to Vercel

Replace `REPO_URL` below with your GitHub repository URL after pushing this project. Clicking the button automatically creates a **public Vercel Blob store** (`BLOB_READ_WRITE_TOKEN`) and asks you for **only one setting**: `ADMIN_PASSWORD`.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=REPO_URL&root-directory=nextjs-template&env=ADMIN_PASSWORD&envDescription=Choose%20a%20strong%20password%20to%20sign%20in%20at%20%2Fadmin&stores=%5B%7B%22type%22%3A%22blob%22%2C%22access%22%3A%22public%22%7D%5D)

> **What Vercel sets up automatically**
> - Connects a **Public Vercel Blob store** and injects `BLOB_READ_WRITE_TOKEN`
> - Prompts you to set **`ADMIN_PASSWORD`** for signing in at `/admin`
> - Builds the standalone Next.js App Router app in `nextjs-template/`

---

## Editing Your Site (No Code Required)

1. Open your deployed site and visit `/admin` (or click **Admin** in the footer).
2. Sign in with the **`ADMIN_PASSWORD`** you entered during setup.
3. Edit anything across five tabs:
   - **Theme & SEO**: Pick a single accent color (the entire site recalculates every highlight, glow, and quote gradient automatically), edit SEO title/description, upload a favicon, and customize footer text.
   - **Top Bar & Hero**: Update stacked roles, toggle availability, edit the giant background word, name, bio, location, callout badge, cutout portrait, and 3 KPI stats.
   - **Projects**: Add, edit, reorder, or delete projects, upload 16:10 cover images, edit case study details, tools, and live links.
   - **Bio & Quote**: Manage Education entries, Core Skills, Work Process timeline steps with icons, and the accent quote card with handwritten signature.
   - **Contact & Socials**: Update contact rows (click-to-copy on the live site), social links, workspace image, and overlay copy.
4. Click **Save** — a new versioned file (`config/portfolio-<timestamp>.json`) is saved to your public Vercel Blob store, older snapshots beyond the last 5 are pruned automatically, and the live site cache refreshes immediately.

---

## Uploading Images

- Drag and drop **JPG, PNG, or WebP** files up to **10 MB** directly onto any image field in `/admin`.
- Files upload straight from your browser to your public Vercel Blob store with random filename suffixes for collision safety.
- Click **Revert to placeholder** anytime to switch back to the included lightweight SVG placeholders.

---

## Local Setup Guide

### 1. Live Next.js Vercel App (`nextjs-template/`)

```bash
cd nextjs-template
npm install
cp .env.example .env.local
```

Edit `.env.local`:

```env
ADMIN_PASSWORD="choose-a-strong-password"
# Optional locally — leave empty to preview the seed content safely.
# Paste your Vercel Blob token to test saving & uploads locally.
BLOB_READ_WRITE_TOKEN=""
```

Start the dev server:

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) for the public portfolio and [http://localhost:3000/admin](http://localhost:3000/admin) for the editor.

### 2. Syncing Seed Content & Placeholders

Before running `nextjs-template` standalone outside this workspace, copy the shared folders into `nextjs-template/`:

```bash
cp -r data nextjs-template/
cp -r public nextjs-template/
```

(Or point `Root Directory` in Vercel to `nextjs-template` after copying `data/` and `public/` inside it so it deploys self-contained.)

### 3. Type-Check & Build

```bash
cd nextjs-template
npm run lint
npm run build
```

---

## Security Highlights

- Passwords are checked strictly on the server using constant-time comparison (`crypto.timingSafeEqual`).
- Sessions use signed `HttpOnly`, `Secure`, `SameSite` cookies — never `localStorage`.
- Basic IP rate limiting protects `/api/auth/login` against brute-force attempts.
- Every write route (`PUT /api/portfolio`, `POST /api/upload`) verifies authentication on the server before saving data or issuing upload tokens.
- All user-supplied links and image URLs are validated with Zod to allow only safe protocols (`https:`, `http:`, `mailto:`, `tel:`, or relative `/` paths).

---

## Folder Structure

```text
.
├── data/
│   └── default-portfolio.json          # Seed content (Alex Morgan demo persona)
├── public/
│   └── placeholders/                   # Lightweight SVG placeholders
│       ├── favicon.svg
│       ├── hero-portrait.svg
│       ├── project-01.svg … project-06.svg
│       └── workspace.svg
├── server.ts                           # Live preview Express server + Vercel Blob API
├── src/                                # Live preview React + Tailwind v4 app
│   ├── lib/
│   │   ├── schema.ts                   # Complete Zod schema & TypeScript types
│   │   └── defaultData.ts              # Safe seed loader & URL sanitizers
│   ├── components/
│   │   ├── IconResolver.tsx
│   │   ├── ProjectModals.tsx
│   │   ├── PortfolioView.tsx
│   │   ├── ImageField.tsx
│   │   └── AdminPage.tsx
│   ├── App.tsx
│   └── index.css
├── nextjs-template/                    # Standalone Next.js App Router Vercel project
│   ├── next.config.ts
│   ├── package.json
│   ├── tsconfig.json
│   ├── postcss.config.mjs
│   ├── .env.example
│   └── src/
│       ├── lib/
│       │   ├── auth.ts
│       │   └── blob-storage.ts
│       └── app/
│           ├── globals.css
│           ├── layout.tsx              # next/font/google (Anton, Caveat, Inter) + dynamic SEO
│           ├── page.tsx                # Server Component with tagged caching
│           ├── admin/page.tsx
│           └── api/
│               ├── auth/login/route.ts
│               ├── auth/logout/route.ts
│               ├── auth/status/route.ts
│               ├── portfolio/route.ts
│               └── upload/route.ts
├── .env.example
└── README.md
```
