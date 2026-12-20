import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'src', 'assets', 'renders');
const PUBLIC_OG = path.join(ROOT, 'public', 'assets', 'og-image.jpg');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer(async (req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      const safePath = path.normalize(reqPath === '/' ? '/index.html' : reqPath);
      let filePath = path.join(DIST, safePath);
      try {
        await fs.access(filePath);
      } catch {
        filePath = path.join(DIST, 'index.html');
      }
      try {
        const buf = await fs.readFile(filePath);
        const ext = path.extname(filePath);
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        res.end(buf);
      } catch {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

const PRESETS = [
  'statuario',
  'nero-marquina',
  'travertine',
  'terrazzo',
  'fluted-relief',
  'oak-timber',
];

const SHOTS = [
  { name: 'hero-landscape', shot: 'hero', preset: 'statuario', finish: 'gloss', size: '800x1600', w: 1600, h: 1000 },
  { name: 'hero-portrait', shot: 'hero', preset: 'statuario', finish: 'gloss', size: '800x1600', w: 960, h: 1200 },
  ...PRESETS.map((p) => ({
    name: `${p}-slab`,
    shot: 'slab',
    preset: p,
    finish: p === 'travertine' ? 'carving' : p === 'fluted-relief' || p === 'oak-timber' ? 'matte' : p === 'terrazzo' ? 'satin' : 'gloss',
    size: '800x1600',
    w: 1200,
    h: 900,
  })),
  ...PRESETS.map((p) => ({
    name: `${p}-grid`,
    shot: 'grid',
    preset: p,
    finish: 'gloss',
    size: '800x1600',
    w: 1200,
    h: 900,
  })),
  { name: 'macro-gloss', shot: 'macro-finish', preset: 'statuario', finish: 'gloss', size: '800x1600', w: 1200, h: 900 },
  { name: 'macro-satin', shot: 'macro-finish', preset: 'statuario', finish: 'satin', size: '800x1600', w: 1200, h: 900 },
  { name: 'macro-matte', shot: 'macro-finish', preset: 'statuario', finish: 'matte', size: '800x1600', w: 1200, h: 900 },
  { name: 'macro-carving', shot: 'macro-finish', preset: 'statuario', finish: 'carving', size: '800x1600', w: 1200, h: 900 },
  { name: 'edge-profile', shot: 'edge-profile', preset: 'statuario', finish: 'gloss', size: '1200x2400', w: 1200, h: 900 },
];

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const { server, port } = await startStaticServer();
  const baseUrl = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({
    headless: true,
    args: [
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--no-sandbox',
    ],
  });

  const manifest = {};

  try {
    const context = await browser.newContext({
      viewport: { width: 1600, height: 1200 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    for (const item of SHOTS) {
      await page.setViewportSize({ width: item.w, height: item.h });
      const url = `${baseUrl}/?render=1&shot=${item.shot}&preset=${item.preset}&finish=${item.finish}&size=${item.size}&w=${item.w}&h=${item.h}`;
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.__RENDER_READY__ === true, { timeout: 25000 });
      await page.waitForTimeout(300);

      const rawPng = await page.screenshot({ type: 'png' });
      const outWebp = path.join(OUT_DIR, `${item.name}.webp`);
      const outAvif = path.join(OUT_DIR, `${item.name}.avif`);

      await sharp(rawPng)
        .resize({ width: item.name.startsWith('hero-') ? 1200 : 768, withoutEnlargement: true })
        .sharpen({ sigma: 0.55 })
        .webp({ quality: 78 })
        .toFile(outWebp);

      await sharp(rawPng)
        .resize({ width: item.name.startsWith('hero-') ? 1200 : 768, withoutEnlargement: true })
        .sharpen({ sigma: 0.55 })
        .avif({ quality: 54, effort: 4 })
        .toFile(outAvif);

      const lqipBuf = await sharp(rawPng).resize(20).webp({ quality: 40 }).toBuffer();
      manifest[item.name] = {
        webp: `./assets/renders/${item.name}.webp`,
        avif: `./assets/renders/${item.name}.avif`,
        lqip: `data:image/webp;base64,${lqipBuf.toString('base64')}`,
      };

      if (item.name === 'hero-landscape') {
        // Composite real verified white D-Tile logo on top of the 3D rendered hero for og-image.jpg
        const logoLight = await sharp(path.join(ROOT, 'src', 'assets', 'logo-light.png'))
          .resize({ width: 420 })
          .toBuffer();
        const scrim = Buffer.from(
          `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
            <linearGradient id="s" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stop-color="#0D0F14" stop-opacity="0.92"/>
              <stop offset="60%" stop-color="#0D0F14" stop-opacity="0.45"/>
              <stop offset="100%" stop-color="#0D0F14" stop-opacity="0.1"/>
            </linearGradient>
            <rect width="1200" height="630" fill="url(#s)"/>
            <line x1="72" y1="438" x2="492" y2="438" stroke="#C8A96A" stroke-width="2" stroke-opacity="0.8"/>
            <text x="72" y="484" fill="#DFD0AE" font-family="Georgia, serif" font-size="28">Vitrified Tiles &amp; Sanitaryware</text>
            <text x="72" y="526" fill="#A6AEC0" font-family="sans-serif" font-size="18" letter-spacing="2">MORBI, GUJARAT • D-TILE.IN • +91 93279 53965</text>
          </svg>`,
        );
        await sharp(rawPng)
          .resize(1200, 630, { fit: 'cover' })
          .composite([
            { input: scrim, left: 0, top: 0 },
            { input: logoLight, left: 72, top: 185 },
          ])
          .jpeg({ quality: 84, mozjpeg: true })
          .toFile(PUBLIC_OG);
      }

      const wStat = await fs.stat(outWebp);
      console.log(`Rendered ${item.name}: webp=${(wStat.size / 1024).toFixed(1)}KB`);
    }

    await fs.writeFile(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
