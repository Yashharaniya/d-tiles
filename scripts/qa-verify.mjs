import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const SHOT_DIR = path.join(ROOT, 'qa', 'screenshots');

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
  '.woff': 'font/woff',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain',
  '.xml': 'application/xml',
};

function startServer() {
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
        const data = await fs.readFile(filePath);
        res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

const VIEWPORTS = [
  { name: '320x568', w: 320, h: 568, hasTouch: true },
  { name: '360x800', w: 360, h: 800, hasTouch: true },
  { name: '375x812', w: 375, h: 812, hasTouch: true, shot: true },
  { name: '390x844', w: 390, h: 844, hasTouch: true },
  { name: '414x896', w: 414, h: 896, hasTouch: true },
  { name: '768x1024', w: 768, h: 1024, hasTouch: true, shot: true },
  { name: '1024x768', w: 1024, h: 768, hasTouch: true, shot: true },
  { name: '812x375-land', w: 812, h: 375, hasTouch: true },
  { name: '820x1180', w: 820, h: 1180, hasTouch: true },
  { name: '1280x800', w: 1280, h: 800, hasTouch: false },
  { name: '1440x900', w: 1440, h: 900, hasTouch: false, shot: true },
  { name: '1920x1080', w: 1920, h: 1080, hasTouch: false },
  { name: '2560x1440', w: 2560, h: 1440, hasTouch: false },
];

async function main() {
  await fs.mkdir(SHOT_DIR, { recursive: true });
  const { server, port } = await startServer();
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

  const report = {
    viewports: [],
    consoleErrors: [],
    pageErrors: [],
    http404s: [],
    reducedMotionOk: false,
    mobileMenuEscapeOk: false,
    axeViolations: [],
    linksCheck: [],
  };

  try {
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({
        viewport: { width: vp.w, height: vp.h },
        hasTouch: vp.hasTouch,
        reducedMotion: vp.shot ? 'no-preference' : 'reduce',
      });
      await ctx.addInitScript(() => {
        try {
          sessionStorage.setItem('dtile_preloader_seen_v1', '1');
        } catch {
          // ignore
        }
      });
      const page = await ctx.newPage();

      if (vp.name === '1440x900' || vp.name === '375x812') {
        page.on('console', (msg) => {
          if (msg.type() === 'error') report.consoleErrors.push(`[${vp.name}] ${msg.text()}`);
        });
        page.on('pageerror', (err) => report.pageErrors.push(`[${vp.name}] ${err.message}`));
        page.on('response', (res) => {
          if (res.status() >= 400 && !res.url().includes('fonts.googleapis')) {
            report.http404s.push(`[${vp.name}] ${res.status()} ${res.url()}`);
          }
        });
      }

      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await page.waitForTimeout(vp.shot ? 1400 : 250);

      const metrics = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
        const imgs = Array.from(document.querySelectorAll('img')).map((i) => ({
          alt: i.alt,
          complete: i.complete,
          naturalWidth: i.naturalWidth,
        }));
        const brokenImgs = imgs.filter((i) => i.complete && i.naturalWidth === 0).length;
        const canvases = document.querySelectorAll('canvas').length;
        const h1Count = document.querySelectorAll('h1').length;
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          overflow,
          brokenImgs,
          totalImgs: imgs.length,
          canvases,
          h1Count,
        };
      });

      report.viewports.push({ viewport: vp.name, ...metrics });

      if (vp.shot) {
        await page.screenshot({ path: path.join(SHOT_DIR, `${vp.name}-hero.png`) });
        if (vp.name === '1440x900') {
          // Scroll to Signature Slider (Slide 01) and capture screenshot
          await page.evaluate(() => {
            document.getElementById('showcase')?.scrollIntoView({ behavior: 'instant' });
          });
          await page.waitForTimeout(800);
          await page.screenshot({ path: path.join(SHOT_DIR, '1440x900-showcase.png') });

          // Advance into Slide 02 via scroll and capture screenshot
          await page.evaluate(() => {
            const el = document.getElementById('showcase');
            if (el) window.scrollTo({ top: el.offsetTop + 950, behavior: 'instant' });
          });
          await page.waitForTimeout(800);
          await page.screenshot({ path: path.join(SHOT_DIR, '1440x900-showcase-slide2.png') });

          // Scroll to Studio and take screenshot
          await page.evaluate(() => {
            document.getElementById('studio')?.scrollIntoView({ behavior: 'instant' });
          });
          await page.waitForTimeout(1400);
          await page.screenshot({ path: path.join(SHOT_DIR, '1440x900-studio.png') });

          // Scroll to Optical Cylinder & Liquid-Glass Atelier and capture screenshot
          await page.evaluate(() => {
            document.getElementById('atelier')?.scrollIntoView({ behavior: 'instant' });
          });
          await page.waitForTimeout(1300);
          await page.screenshot({ path: path.join(SHOT_DIR, '1440x900-atelier.png') });

          // Run Collections screenshot
          await page.evaluate(() => {
            document.getElementById('collections')?.scrollIntoView({ behavior: 'instant' });
          });
          await page.waitForTimeout(800);
          await page.screenshot({ path: path.join(SHOT_DIR, '1440x900-collections.png') });

          // Contact screenshot
          await page.evaluate(() => {
            document.getElementById('contact')?.scrollIntoView({ behavior: 'instant' });
          });
          await page.waitForTimeout(800);
          await page.screenshot({ path: path.join(SHOT_DIR, '1440x900-contact.png') });

          // Sanitaryware, Anatomy, Lookbook, About screenshots
          await page.evaluate(() => {
            document.getElementById('anatomy')?.scrollIntoView({ behavior: 'instant' });
          });
          await page.waitForTimeout(800);
          await page.screenshot({ path: path.join(SHOT_DIR, '1440x900-anatomy.png') });

          await page.evaluate(() => {
            document.getElementById('sanitaryware')?.scrollIntoView({ behavior: 'instant' });
          });
          await page.waitForTimeout(900);
          await page.screenshot({ path: path.join(SHOT_DIR, '1440x900-sanitaryware.png') });

          await page.evaluate(() => {
            document.getElementById('lookbook')?.scrollIntoView({ behavior: 'instant' });
          });
          await page.waitForTimeout(800);
          await page.screenshot({ path: path.join(SHOT_DIR, '1440x900-lookbook.png') });

          await page.evaluate(() => {
            document.getElementById('about')?.scrollIntoView({ behavior: 'instant' });
          });
          await page.waitForTimeout(900);
          await page.screenshot({ path: path.join(SHOT_DIR, '1440x900-about.png') });

          // Footer screenshot
          await page.evaluate(() => {
            window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' });
          });
          await page.waitForTimeout(800);
          await page.screenshot({ path: path.join(SHOT_DIR, '1440x900-footer.png') });

          // Audit links
          report.linksCheck = await page.evaluate(() =>
            Array.from(document.querySelectorAll('a[href]')).map((a) => a.getAttribute('href')),
          );

          // Audit built SEO tags, HTTP endpoints, & Schema.org JSON-LD in DOM
          report.seoMetaOk = await page.evaluate(async () => {
            const title = document.title;
            const desc = document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '';
            const kw = document.querySelector('meta[name="keywords"]')?.getAttribute('content') ?? '';
            const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '';
            const robotsMeta = document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? '';
            const ld = document.querySelector('script[type="application/ld+json"]')?.textContent ?? '';
            let ldValid = false;
            try {
              const parsed = JSON.parse(ld);
              const graph = parsed['@graph'];
              const org = Array.isArray(graph)
                ? graph.find((n) => n['@id'] === 'https://d-tile.in/#organization')
                : null;
              ldValid =
                Array.isArray(graph) &&
                graph.length >= 4 &&
                org?.email === 'dtilesanitry@gmail.com' &&
                Array.isArray(org?.alternateName) &&
                ['D Tiles', 'D Tile', 'D-Tiles', 'DTile', 'DTiles'].every((v) =>
                  org.alternateName.includes(v),
                );
            } catch {
              ldValid = false;
            }
            const [robotsTxt, sitemapXml, manifestJson] = await Promise.all([
              fetch('/robots.txt').then((r) => (r.ok ? r.text() : '')),
              fetch('/sitemap.xml').then((r) => (r.ok ? r.text() : '')),
              fetch('/manifest.webmanifest').then((r) => (r.ok ? r.json() : null)),
            ]);
            return (
              title.includes('D-Tile') &&
              title.includes('D Tiles') &&
              title.includes('DTile') &&
              desc.includes('DTiles') &&
              desc.includes('D Tiles Sanitaryware') &&
              ['D Tiles', 'D Tile', 'D-Tiles', 'DTile', 'DTiles'].every((v) => kw.includes(v)) &&
              canonical === 'https://d-tile.in/' &&
              robotsMeta.includes('index, follow') &&
              ldValid &&
              robotsTxt.includes('Sitemap: https://d-tile.in/sitemap.xml') &&
              sitemapXml.includes('<loc>https://d-tile.in/</loc>') &&
              sitemapXml.includes('https://d-tile.in/assets/og-image.jpg') &&
              manifestJson?.short_name === 'D-Tile'
            );
          });

          // Axe accessibility check on desktop full page
          const axeResults = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa'])
            .analyze();
          report.axeViolations = axeResults.violations
            .filter((v) => v.impact === 'serious' || v.impact === 'critical')
            .map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length }));
        }

        if (vp.name === '1024x768') {
          report.navSingleRowOk = await page.evaluate(() => {
            const links = Array.from(document.querySelectorAll('header nav a'));
            if (links.length === 0) return false;
            const heights = links.map((a) => Math.round(a.getBoundingClientRect().height));
            const tops = links.map((a) => Math.round(a.getBoundingClientRect().top));
            return Math.max(...tops) - Math.min(...tops) <= 4 && Math.max(...heights) <= 44;
          });
        }

        if (vp.name === '375x812') {
          await page.evaluate(() => {
            document.getElementById('showcase')?.scrollIntoView({ behavior: 'instant' });
          });
          await page.waitForTimeout(600);
          await page.screenshot({ path: path.join(SHOT_DIR, '375x812-showcase.png') });

          await page.evaluate(() => {
            const stage = document.querySelector('#atelier [role="region"]');
            if (stage) stage.scrollIntoView({ behavior: 'instant', block: 'center' });
          });
          await page.waitForTimeout(900);
          await page.screenshot({ path: path.join(SHOT_DIR, '375x812-atelier.png') });
          await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));

          // Check mobile menu open & Escape close
          await page.getByRole('button', { name: /Open navigation menu/i }).click();
          const expanded = await page
            .getByRole('button', { name: /Close navigation menu/i })
            .getAttribute('aria-expanded');
          await page.keyboard.press('Escape');
          const closed = await page
            .getByRole('button', { name: /Open navigation menu/i })
            .getAttribute('aria-expanded');
          report.mobileMenuEscapeOk = expanded === 'true' && closed === 'false';
        }
      }

      await ctx.close();
    }

    // Reduced-motion verification
    const rmCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    const rmPage = await rmCtx.newPage();
    await rmPage.goto(baseUrl, { waitUntil: 'networkidle' });
    await rmPage.waitForTimeout(300);
    const h1Opacity = await rmPage.evaluate(() => {
      const h1 = document.querySelector('h1');
      return h1 ? Number(getComputedStyle(h1).opacity) : 0;
    });
    report.reducedMotionOk = h1Opacity === 1;
    await rmCtx.close();

    // Save JSON report
    await fs.writeFile(path.join(ROOT, 'qa', 'report.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
