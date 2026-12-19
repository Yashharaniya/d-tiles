# Static Frontend Deployment Guide (GitHub + Cloudflare + Hostinger Domain)

A complete, reusable step-by-step reference for building a static frontend website (like **D Tiles** / `https://d-tile.in/`), enabling **lifetime free, commercial-allowed** auto-deployment on **Cloudflare** via **GitHub**, and connecting a custom domain registered on **Hostinger**.

*(Includes an alternative **Vercel Hobby** section at the bottom if you ever want a personal/non-commercial deployment.)*

---

## 1. Current Production Setup (This Project)

- **Primary URLs:** `https://d-tile.in/` and `https://www.d-tile.in/`
- **Cloudflare Preview URL:** `https://d-tiles.yashmanstar.workers.dev`
- **GitHub Repository:** `https://github.com/Yashharaniya/d-tiles.git` (branch: `main`)
- **Hosting Provider:** **Cloudflare Workers & Pages** (Free \$0/month tier — lifetime free, commercial use allowed, automatic SSL, GitHub auto-deploy on push to `main`)
- **Domain Registrar:** Hostinger (Nameservers pointed to Cloudflare: `betty.ns.cloudflare.com`, `zac.ns.cloudflare.com`)

### File Structure
```text
D TILES/
├── index.html              # Main landing page (entry point)
├── styles.css              # Responsive stylesheet
├── script.js               # Client-side JavaScript
├── vercel.json             # Optional: keeps Vercel static builds safe if ever used
├── README.md               # Repository overview
├── DEPLOYMENT_GUIDE.md     # This complete deployment & AI reference guide
├── .gitignore              # Keeps local-only files (DNS zone exports) out of Git
└── d-tile.in-vercel.txt    # Local-only (gitignored) DNS zone export backup
```

---

## 2. Static Site Rules (So AI / Future Projects Work First Try)

When building a pure HTML/CSS/JS frontend (no React/Vite/Next.js build step):

1. Put `index.html` in the **root folder** (`/`).
2. Keep local DNS exports/backups in `.gitignore` so they are never deployed publicly:
   ```gitignore
   d-tile.in-vercel.txt
   .DS_Store
   ```
3. *(If also testing on Vercel)* Always include `vercel.json` at the root so Vercel never fails trying to run a build command:
   ```json
   {
     "$schema": "https://openapi.vercel.sh/vercel.json",
     "framework": null,
     "buildCommand": null,
     "installCommand": null,
     "outputDirectory": "."
   }
   ```

---

## 3. Git & GitHub Setup

### First-Time Setup for a New Project
1. Create an **empty** repository on GitHub (`https://github.com/new`):
   - **Do NOT** initialize with `README`, `.gitignore`, or `license`.
2. Initialize and push from your local project folder:

```powershell
git init
git branch -M main
git add .
git commit -m "Initial static frontend website"
git remote add origin https://github.com/Yashharaniya/<repo-name>.git
git push -u origin main
```

### Everyday Auto-Deploy Workflow
Whenever you edit `index.html`, `styles.css`, or `script.js`:

```powershell
git add .
git commit -m "Update website content"
git push origin main
```

Cloudflare automatically detects the push to `main` and deploys the updated site live.

---

## 4. Cloudflare Hosting Setup (Free Forever + Commercial-Allowed)

### Step A: Connect GitHub Repo to Cloudflare
1. Log in to `https://dash.cloudflare.com`.
2. Left sidebar → **Compute (Workers & Pages)** → **Create**.
3. Connect your GitHub account (`Yashharaniya`) and select your repository (e.g., `d-tiles`).
4. For a pure static HTML/CSS/JS site in root:
   - **Production branch:** `main`
   - **Build command:** `None` (leave blank)
   - **Root directory:** `/`
5. Deploy, then open the project's **Domains** tab and toggle **ON** the `*.workers.dev` (or `*.pages.dev`) preview URL to verify your `index.html` loads cleanly (`200 OK`).

### Step B: Add Your Domain to Cloudflare DNS (Free Plan)
1. Left sidebar → **Domains** → **Add a domain** (or **Onboard a domain**).
2. Enter your domain (e.g., `d-tile.in`), click **Continue**, and pick the **Free (\$0)** plan.
3. Click **Continue to activation** — Cloudflare will show **2 assigned nameservers** (for `d-tile.in`, these are `betty.ns.cloudflare.com` and `zac.ns.cloudflare.com`).

### Step C: Update Nameservers in Hostinger (No `.txt` Import Needed)
1. **Verify domain email first (Hostinger requirement):** If **Change Nameservers** is disabled in Hostinger (`Changing nameservers is unavailable until you verify your email`), open the ICANN verification email from Hostinger (or resend it from **Domain Overview**), click the verify link, and refresh Hostinger.
2. **Turn DNSSEC OFF:** Open **Hostinger → DNS / Nameservers → DNSSEC** and ensure no DNSSEC records are added.
3. **Switch Nameservers:** Open **Hostinger → DNS / Nameservers → Change Nameservers → Change nameservers (custom)**, replace `horizon.dns-parking.com` / `orbit.dns-parking.com` with Cloudflare's 2 nameservers, and click **Save**.
4. **Do NOT import a `.txt` DNS file in Hostinger** — once nameservers point to Cloudflare, Cloudflare manages all DNS records.
5. Click **`I updated my nameservers`** in Cloudflare and wait ~15–60 minutes for `.in` propagation until Cloudflare shows the domain as **Active**.

### Step D: Clean Old DNS Records & Attach Custom Domains in Cloudflare
1. Once Cloudflare shows your domain is **Active**, go to **Domains → `<yourdomain>` → DNS → Records**:
   - Delete any conflicting `A` or `CNAME` records imported from an old host (such as `76.76.21.21` or `cname.vercel-dns.com`) so Cloudflare doesn't throw *"already has externally managed DNS records"*.
   - Keep `TXT` (`_dmarc`, `v=spf1 -all`) / `MX` records untouched if needed.
2. Go to **Workers & Pages → `<project>` → Domains → `+ Add Domain`**:
   - Click `<yourdomain> >` → leave **Subdomain** blank → **Add domain** (adds `d-tile.in`).
   - Click **`+ Add Domain`** again → click `<yourdomain> >` → type **`www`** only *(NOT `www.d-tile.in`, because `.d-tile.in` is appended automatically!)* → **Add domain** (adds `www.d-tile.in`).

---

## 5. Verification & Troubleshooting

### Verify DNS & Live HTTPS
```powershell
nslookup -type=NS d-tile.in 1.1.1.1
nslookup d-tile.in 1.1.1.1
nslookup www.d-tile.in 1.1.1.1
curl.exe -I https://d-tile.in
curl.exe -I https://www.d-tile.in
```

Expected:
- `1.1.1.1` shows Cloudflare nameservers (`betty.ns.cloudflare.com`, `zac.ns.cloudflare.com`) and Cloudflare edge IPs (`104.21.x.x` / `172.67.x.x`).
- `curl.exe -I https://d-tile.in` returns `HTTP/1.1 200 OK`, `Server: cloudflare`.

### Common Issues & Fixes
| Issue | Cause | Fix |
|---|---|---|
| `Changing nameservers is unavailable until you verify your email` | Hostinger ICANN domain email unverified | Check inbox/spam for Hostinger verification link (or resend in **Domain Overview**), verify, then refresh. |
| Domain stuck on `pending` in Cloudflare | `.in` registry still propagating, or DNSSEC is ON | Wait 15–60 min, confirm DNSSEC is OFF in Hostinger, and check `nslookup -type=NS <domain> 1.1.1.1`. |
| `already has externally managed DNS records (A, CNAME, etc)` | Old `A` or `CNAME` records exist in Cloudflare DNS | Delete the conflicting `A`/`CNAME` rows under **Cloudflare → Domains → `<domain>` → DNS → Records**, then re-add the custom domain. |
| Created `www.d-tile.in.d-tile.in` by mistake | Typed full domain into Subdomain field | Remove it and enter only `www` in the Subdomain field. |
| `Command "index.html" exited with 127` (if using Vercel) | `index.html` entered as Vercel Build Command | Include `vercel.json` with `"buildCommand": null`, `"framework": null`, `"outputDirectory": "."`. |

---

## 6. Alternative: Vercel Hobby (Personal / Non-Commercial Only)

If you ever host a personal/non-commercial project on **Vercel Hobby** (`$0/month`):
- Keep **Hobby** selected (do **not** click the 14-day Pro Trial **Upgrade**).
- Keep `vercel.json` in the repo root and leave Build/Output/Install commands **OFF** in Vercel.
- Add `www.<domain>` (with **Redirect apex domains to www**) in **Vercel → Project → Domains**, and set Hostinger `A` `@ -> 76.76.21.21` and `CNAME` `www -> cname.vercel-dns.com`.
- Note: Vercel Hobby prohibits commercial business use under Vercel's Terms of Service, whereas **Cloudflare Free** allows commercial websites.
