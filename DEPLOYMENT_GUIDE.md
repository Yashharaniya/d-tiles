# Static Frontend Deployment Guide (GitHub + Vercel + Hostinger Domain)

A complete, reusable step-by-step reference for building a static frontend website (like **D Tiles** / `d-tile.in`), enabling automatic deployments on **Vercel (Free Hobby Plan)** via **GitHub**, and connecting a custom domain on **Hostinger**.

---

## 1. Project Details (This Repository)

- **Live Website:** `https://www.d-tile.in/` (`https://d-tile.in/` redirects `308` → `https://www.d-tile.in/`)
- **Vercel Preview/Default URL:** `https://d-tiles.vercel.app`
- **GitHub Repository:** `https://github.com/Yashharaniya/d-tiles.git` (branch: `main`)
- **Hosting Plan:** Vercel **Hobby** (Free tier — automatic SSL + auto-deploy on every `git push` to `main`)
- **DNS Provider:** Hostinger (`horizon.dns-parking.com`, `orbit.dns-parking.com`)

### File Structure
```text
D TILES/
├── index.html              # Main landing page (entry point)
├── styles.css              # Stylesheet
├── script.js               # Client-side JavaScript
├── vercel.json             # Prevents Vercel build errors for static HTML sites
├── README.md               # Repository overview
├── DEPLOYMENT_GUIDE.md     # This deployment & AI reference guide
├── .gitignore              # Keeps local-only files (like DNS zone exports) out of Git
└── d-tile.in-vercel.txt    # Local-only (gitignored) Hostinger DNS zone import file
```

---

## 2. Static Site Rules for Vercel (So AI / Future Projects Never Fail Build)

When creating a pure HTML/CSS/JS frontend (no React/Vite/Next.js build step):

1. Put `index.html` in the **root folder** (or a clean `public/` folder if configured).
2. **Always include `vercel.json`** at the project root so Vercel never tries to run a framework build command or an accidentally typed command (avoiding `Error: [BUILD_UTILS_SPAWN_127] Command "index.html" exited with 127`):

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": null,
  "buildCommand": null,
  "installCommand": null,
  "outputDirectory": "."
}
```

3. Keep any local DNS export/import `.txt` files listed in `.gitignore` so they stay on your computer and are not deployed publicly:

```gitignore
d-tile.in-vercel.txt
.DS_Store
```

---

## 3. Git & GitHub Setup

### First-Time Setup for a New Project
1. Create an **empty** repository on GitHub (`https://github.com/new`):
   - **Do NOT** initialize with `README`, `.gitignore`, or `license`.
2. Initialize and push from the local project folder:

```powershell
git init
git branch -M main
git add .
git commit -m "Initial static frontend website"
git remote add origin https://github.com/Yashharaniya/<repo-name>.git
git push -u origin main
```

### Everyday Workflow (Auto-Deploy After Any Edit)
Whenever you edit `index.html`, `styles.css`, or `script.js`:

```powershell
git add .
git commit -m "Update website content"
git push origin main
```

Vercel automatically detects the push to `main` and redeploys the live site within seconds.

---

## 4. Vercel Setup (Free Hobby Tier)

1. Go to `https://vercel.com/new` and sign in with GitHub.
2. If your new repo doesn't appear in the import list, click **Adjust GitHub App Permissions** (`github.com/apps/vercel/installations/...`) and grant access to the repository (or all repositories).
3. Click **Import** next to your repository and verify:
   - **Vercel Team:** Your **Hobby** team (free tier).
   - **Root Directory:** `./`
   - **Framework / Application Preset:** `Other`
   - **Build and Output Settings:** Leave **Build Command**, **Output Directory**, and **Install Command** **OFF / empty** (handled by `vercel.json`).
   - **Environment Variables:** Empty (unless your app needs them).
   - **Pro Features (e.g., Automatic code and security reviews):** Do **not** click **Upgrade** if you want to stay on the free Hobby plan.
4. Click **Deploy** and wait until Status shows **Ready**.

---

## 5. Connect a Custom Domain (Vercel + Hostinger)

> **Important Order:** Add the domain in **Vercel first** (or right alongside DNS changes). If Hostinger DNS points to Vercel before the domain is added in Vercel, `http://` returns `404: DEPLOYMENT_NOT_FOUND` and `https://` fails with `ERR_CONNECTION_CLOSED` because Vercel has not generated an SSL certificate for that domain yet.

### Step A: Add the Domain in Vercel
1. Open your project in Vercel → **Domains** (left sidebar).
2. Click **Add** / **Add Domain**.
3. Enter `www.<yourdomain>` (e.g., `www.d-tile.in`).
4. Keep **Redirect apex domains to www (recommended)** checked, and select **Connect to an environment → Production**.
5. Click **Add Domain**.
   - Vercel creates both `<yourdomain>` (308 redirect → `www.<yourdomain>`) and `www.<yourdomain>` (serving Production).
   - Note the **A** record IP and **CNAME** target Vercel displays on the Domains screen (for `d-tile.in`, these were `76.76.21.21` and `cname.vercel-dns.com`).

### Step B: Update DNS in Hostinger
Open **Hostinger hPanel → Domains → `<yourdomain>` → DNS / Nameservers**.

You can update DNS in **either** of two ways:

#### Method 1 — Edit Records Directly in Hostinger (Fastest)
1. Update the root **`A`** record:
   - **Type:** `A`
   - **Name:** `@`
   - **Content / Points to:** `76.76.21.21` *(or the exact A IP shown in Vercel Domains)*
   - **TTL:** `300` (or `60`)
2. Update the **`www`** **`CNAME`** record:
   - **Type:** `CNAME`
   - **Name:** `www`
   - **Content / Target:** `cname.vercel-dns.com` *(or the exact CNAME target shown in Vercel Domains)*
   - **TTL:** `300`
3. Remove any conflicting `A` or `AAAA` records on `@` or `www` if present.

#### Method 2 — Import a Zone File (`.txt`)
Export your existing zone file from Hostinger (**Export**), replace the parking `A` IP and `www` `CNAME`, and upload it via **Import**:

```text
; Zone file for d-tile.in configured for Vercel
$ORIGIN d-tile.in
$TTL 3600

@                              3600 IN SOA   orbit.dns-parking.com. dns.hostinger.com. 2026121904 10000 2400 604800 600
@                              300 IN A     76.76.21.21
@                              86400 IN NS    horizon.dns-parking.com.
                               86400 IN NS    orbit.dns-parking.com.
@                              3600 IN TXT   "v=spf1 -all"
_dmarc                         3600 IN TXT   "v=DMARC1; p=reject"
www                            300 IN CNAME cname.vercel-dns.com.
```

---

## 6. Verification & Troubleshooting

### Check DNS Propagation
```powershell
nslookup d-tile.in
nslookup www.d-tile.in
```
Expected:
- `d-tile.in` resolves to `76.76.21.21` (or the A IP Vercel gave you).
- `www.d-tile.in` resolves via `cname.vercel-dns.com`.

### Check Live HTTPS & Redirect
```powershell
curl.exe -I -L https://d-tile.in
```
Expected:
- First response: `HTTP/1.1 308 Permanent Redirect` → `Location: https://www.d-tile.in/`
- Second response: `HTTP/1.1 200 OK`, `Server: Vercel`

### Common Errors & Fixes
| Symptom / Error | Cause | Fix |
|---|---|---|
| `Command "index.html" exited with 127` | `index.html` was typed into Vercel **Build Command** | Include `vercel.json` with `"buildCommand": null`, `"framework": null`, `"outputDirectory": "."` (or turn Build Command override OFF in Vercel Settings). |
| `404: DEPLOYMENT_NOT_FOUND` (`Server: Vercel`) | DNS points to Vercel, but domain is not added in Vercel project **Domains** | Add the domain in Vercel **Project → Domains → Production**. |
| `ERR_CONNECTION_CLOSED` on `https://` | SSL certificate not issued yet (domain missing in Vercel or still generating) | Add domain in Vercel **Domains**, wait 30–60s for **Generating SSL Certificate** to complete, then hard-refresh (`Ctrl+Shift+R`). |
| Repo missing in Vercel import list | Vercel GitHub App doesn't have access to the new repo | Click **Adjust GitHub App Permissions** and select the new repo. |
| Browser automation (`chrome-devtools-mcp`) won't start | Local Node.js version is too old (e.g., `v20.11.1` when `20.19.0+` / `22.12.0+` is required) | Upgrade Node.js LTS (`20.19+` or `22.12+`) if you want AI browser control. |
