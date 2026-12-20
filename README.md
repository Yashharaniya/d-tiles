# D-Tile (`https://d-tile.in/`)

Architectural-grade, single-page 3D web experience for **D-Tile / D-TILE SANITARYWARE** (`Vitrified Tiles & Sanitaryware`, Morbi, Gujarat), built with **React 19 + TypeScript + Vite 6 + Three.js (`@react-three/fiber`, `drei`, `postprocessing`, `three-custom-shader-material`) + GSAP + Lenis + Tailwind CSS v4**, and deployed to **Cloudflare Workers Static Assets** via `wrangler.jsonc`.

## Key Features
- **Real WebGL 3D Hero (`HeroCanvas.tsx`)** — Spatial cluster of beveled porcelain slabs (`Statuario`, `Nero Marquina Gold`, `Fluted Relief`, `Travertine`) with procedural `RoomEnvironment` reflections, GLSL gloss-sweep & Fresnel rim shaders, dust motes (Tier >= 2), pointer parallax, scroll exit separation, and click-to-inspect handoff into the Studio.
- **Interactive 3D Surface Studio (`StudioCanvas.tsx`)** — 6 deterministic procedural PBR material presets (`1024px` desktop / `512px` low-tier), 4 real-time damped physical finishes (`Gloss`, `Satin`, `Matte`, `R11 Carving`), noise-dissolve texture switching with Champagne `#C8A96A` dissolve edge, 3 format sizes (`600×1200`, `800×1600`, `1200×2400 mm`), `Single Slab ↔ 3×3 Grid` animated split view, `3000K ↔ 6000K` lighting sweep, bounded `OrbitControls` with 4 camera presets (`Overview`, `Edge Profile`, `Macro Glaze`, `Top-Down`), and direct WhatsApp spec quoting.
- **Optical Cylinder & Liquid-Glass Atelier (`OpticalCylinderCanvas.tsx`)** — Two-pass WebGL stage combining 3D curved cylindrical mesh distortion (`ShaderMaterial`) with a `WebGLRenderTarget` 16-sample spectral chromatic dispersion liquid-glass lens pass, pointer lens tracking, click-to-focus staggered drop cascade, keyboard/drag/horizontal-swipe controls, and direct studio inspection. Adapted with attribution from 21st.dev ([`3d-curved-carousel`](https://21st.dev/@kedhareswer/components/3d-curved-carousel) and [`liquid-glass-carousel`](https://21st.dev/@harshjadhavconnect/components/liquid-glass-carousel)).
- **Lay the Floor Scroll Story (`LayTheFloorCanvas.tsx`)** — Single additional pinned moment (desktop Tier >= 2) dropping a `5×5` (`3×3` mobile) tile floor diagonally into place with a closing gloss sweep.
- **Collections, Sanitaryware & Leadership** — GSAP `Flip` filterable collections + inertia strip, `DrawSVGPlugin` sanitaryware silhouettes + captioned illustrative architectural spaces, verified Morbi leadership showcase, and static-friendly WhatsApp / Email / Copy enquiry form.
- **Motion & Accessibility Guardrails** — Full `prefers-reduced-motion: reduce` support, off-screen `frameloop="demand"` throttling, poster-first cross-fade loading, WebGL error boundary fallback, WCAG 2.1 AA (`0` serious/critical axe-core violations), and responsive verification across `320×568` to `2560×1440`.

## Scripts
- `npm run dev` — Start Vite dev server
- `npm run build` — Compile production SPA to `./dist`
- `npm run preview` — Preview `./dist` locally
- `npm run typecheck` — `tsc --noEmit` (strict mode)
- `npm run lint` — ESLint flat config verification
- `npm run test` — Vitest + Testing Library unit & component suite
- `npm run optimize:assets` — Optimize raw logos, portrait, and lifestyle assets via `sharp`
- `npm run render:posters` — Capture deterministic 3D renders via Playwright + `sharp`
- `npm run qa:verify` — 13-viewport Playwright responsive matrix, link audit, console/404 check, Escape menu test, reduced-motion check, and `axe-core` audit
- `npm run cf:dry-run` — Validate `wrangler.jsonc` and `./dist` packaging

## Known Deviations & Notes
1. **Verified Instagram Handle (`cutomerdata/IG.txt`):** The master prompt snapshot noted no Instagram URL existed, but `cutomerdata/IG.txt` was added to the local folder containing `https://www.instagram.com/d_tile_?knvt=...&utm_source=qr`. `siteConfig.ts` uses the clean canonical URL `https://www.instagram.com/d_tile_` (`@d_tile_`) while keeping conditional rendering so setting `instagramUrl: null` cleanly removes it everywhere.
2. **Leadership Conflict Toggle (`siteConfig.ts`):** Visiting card PDF lists `Dhruvin Patel (Managing Director)` while the showroom portrait desk nameplate reads `Dhruvin Chadasaniya (Founder & Owner)`. Default matches the printed visiting card (`Dhruvin Patel`), and the portrait is cleanly cropped above the nameplate with a one-line toggle documented in `src/config/siteConfig.ts`.
3. **Node `20.11.1` Exact Version Pins:** `@pmndrs/detect-gpu` is pinned to `^6.0.36` (`5.0.70` does not exist on npm), `wrangler` is pinned to `4.0.0` (later `4.x` requires Node `>=22.19`), and `@axe-core/playwright` is pinned to `4.10.2` (`4.14+` requires Node `>=22.12`).
4. **Optional Dev-Only Packages Skipped:** `leva`, `r3f-perf`, and `vite-plugin-image-optimizer` were skipped because `sharp` scripts handle deterministic optimization and Playwright verifies WebGL memory/rendering without bloating `node_modules`.
5. **Lighthouse:** Local offline sandbox runs cannot fetch `lighthouse@12` from npm unless executed with registry access; run `npx lighthouse@12 http://127.0.0.1:4173 --view` locally after `npm run preview` to capture live scores.
6. **Imagery Provenance:** See [`src/assets/PROVENANCE.md`](src/assets/PROVENANCE.md) for the source type of every shipped image.

## QA Summary (Latest Run)
- `npx tsc --noEmit`: **Pass** (0 errors)
- `npm run lint`: **Pass** (0 errors, 0 warnings)
- `npm run test`: **Pass** (`10/10` tests, 0 stderr warnings)
- `npm run build`: **Pass** (clean `./dist` output, `index` JS `~80.5 kB` gzipped)
- `npx wrangler deploy --dry-run`: **Pass**
- `npm run qa:verify`: **Pass** (`13/13` viewports zero overflow, `0` broken images, `0` console/page errors, `0` HTTP 404s, `reducedMotionOk: true`, `mobileMenuEscapeOk: true`, `0` serious/critical `axe-core` violations)
