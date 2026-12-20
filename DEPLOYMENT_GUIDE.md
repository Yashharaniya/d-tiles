# Deployment Guide (React/Vite + GitHub + Cloudflare Workers Static Assets)

Production guide for deploying **D-Tile** (`https://d-tile.in/` and `https://www.d-tile.in/`) from GitHub (`https://github.com/Yashharaniya/d-tiles.git`, `main` branch) to **Cloudflare Workers Static Assets**.

---

## 1. Current Production Architecture

- **Primary URLs:** `https://d-tile.in/` and `https://www.d-tile.in/`
- **Cloudflare Preview URL:** `https://d-tiles.yashmanstar.workers.dev`
- **GitHub Repository:** `https://github.com/Yashharaniya/d-tiles.git` (branch: `main`)
- **Hosting:** Cloudflare Workers Static Assets (`wrangler.jsonc`, commercial use allowed on free tier, automatic SSL, GitHub auto-deploy on push to `main`)
- **Domain Registrar:** Hostinger (Nameservers pointed to Cloudflare: `betty.ns.cloudflare.com`, `zac.ns.cloudflare.com`)
- **Stack:** React 19 + TypeScript + Vite 6 + Three.js (`@react-three/fiber` / `drei` / `postprocessing`) + GSAP + Lenis + Tailwind CSS v4

### Repository Layout
```text
D TILES/
├── cutomerdata/            # Local-only raw client files (gitignored; never imported at runtime)
├── public/                 # Favicons, og-image.jpg, robots.txt, sitemap.xml
├── scripts/                # optimize-assets.mjs, render-posters.mjs, qa-verify.mjs
├── src/                    # React 19 SPA, Three.js scenes, shaders, motion tokens, tests
├── index.html              # Vite entry point (SEO meta, OG tags, JSON-LD)
├── vite.config.ts          # Vite 6 + React + Tailwind v4 + manual chunk splitting
├── vitest.config.ts        # Vitest + jsdom test runner config
├── wrangler.jsonc          # Cloudflare Workers Static Assets config (./dist + SPA routing)
├── vercel.json             # Kept synced for optional Vite preview builds
├── package.json
└── DEPLOYMENT_GUIDE.md
```

---

## 2. Cloudflare Workers Build & `wrangler.jsonc`

The root [`wrangler.jsonc`](wrangler.jsonc) defines:

```jsonc
{
  "$schema": "./node_modules/wrangler/config-schema.json",
  "name": "d-tiles",
  "compatibility_date": "2026-12-19",
  "build": {
    "command": "npm run build"
  },
  "assets": {
    "directory": "./dist",
    "not_found_handling": "single-page-application"
  }
}
```

> **Note on Dashboard Build Command:** Because `"build": { "command": "npm run build" }` is defined inside `wrangler.jsonc`, `npx wrangler deploy` compiles Vite into `./dist` automatically even when the Cloudflare Dashboard **Build command** is set to `None`. If you later configure **Build command:** `npm run build` inside the Cloudflare Dashboard, remove the `"build"` block from `wrangler.jsonc` so Vite does not build twice.

---

## 3. Canonical Redirect Rule (`www` → apex)

`<link rel="canonical" href="https://d-tile.in/">` uses the apex domain. Optionally add a **Cloudflare Redirect Rule**:
- **Match:** Hostname equals `www.d-tile.in`
- **Action:** Dynamic `301` redirect → `concat("https://d-tile.in", http.request.uri.path)` (preserve query string).

---

## 4. Pre-Push Verification Checklist

Always run before pushing to `main`:

```powershell
npx tsc --noEmit
npm run lint
npm run test
npm run build
npx wrangler deploy --dry-run
npm run qa:verify
git status   # Confirm cutomerdata/, d-tile.in-vercel.txt, qa/, dist/ remain untracked
```

---

## 5. DNS & Live Verification

```powershell
nslookup -type=NS d-tile.in 1.1.1.1
nslookup d-tile.in 1.1.1.1
nslookup www.d-tile.in 1.1.1.1
curl.exe -I https://d-tile.in
curl.exe -I https://www.d-tile.in
```

Expected: `HTTP/1.1 200 OK`, `Server: cloudflare`, and Cloudflare edge IPs.

---

## 6. Alternative: Vercel Static Preview

`vercel.json` is preconfigured for Vite (`framework: "vite"`, `buildCommand: "npm run build"`, `outputDirectory: "dist"`). Note that Vercel Hobby restricts commercial business usage, whereas Cloudflare Free permits commercial sites.
