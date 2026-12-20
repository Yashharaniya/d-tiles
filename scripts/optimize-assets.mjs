import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC_ASSETS = path.join(ROOT, 'src', 'assets');
const LIFESTYLE_DIR = path.join(SRC_ASSETS, 'lifestyle');
const PUBLIC_ASSETS = path.join(ROOT, 'public', 'assets');

const ARTIFACT_DIR =
  process.env.ARTIFACT_DIR ||
  'C:\\Users\\i\\.gemini\\antigravity-cli\\brain\\d8558755-5ae2-4587-9f20-488af4d5737a';
const ZIP_EXTRACT_DIR = path.join(ARTIFACT_DIR, 'scratch', 'zip_extract');
const SLIDER_DIR = path.join(SRC_ASSETS, 'slider');
const LOOKBOOK_DIR = path.join(SRC_ASSETS, 'lookbook');
const COMPARATOR_DIR = path.join(SRC_ASSETS, 'comparator');

const LOOKBOOK_SOURCES = [
  { key: 'lookbook-01', file: 'lookbook_01_penthouse_1797748449516.jpg' },
  { key: 'lookbook-02', file: 'lookbook_02_spa_1797748445984.jpg' },
  { key: 'lookbook-03', file: 'lookbook_03_gallery_1797748456435.jpg' },
  { key: 'lookbook-04', file: 'lookbook_04_courtyard_1797748452349.jpg' },
];

const SLIDER_SOURCES = [
  { key: 'slide-01', file: 'slider_01_marble_1797746812727.jpg' },
  { key: 'slide-02', file: 'slider_02_nero_1797746813653.jpg' },
  { key: 'slide-03', file: 'slider_03_fluted_1797746814671.jpg' },
  { key: 'slide-04', file: 'slider_04_terrazzo_1797746814827.jpg' },
];

const LIFESTYLE_SOURCES = [
  { key: 'living-room', file: 'living_room_1797742915641.jpg' },
  { key: 'bathroom', file: 'bathroom_1797742923057.jpg' },
  { key: 'hotel-lobby', file: 'hotel_lobby_1797742922577.jpg' },
  { key: 'outdoor-terrace', file: 'outdoor_terrace_1797742914978.jpg' },
];

async function keyLogoAlpha(inputPath, outPng, outWebp, mode) {
  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const out = Buffer.from(data);
  for (let i = 0; i < out.length; i += 4) {
    const r = out[i];
    const g = out[i + 1];
    const b = out[i + 2];
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;

    if (mode === 'light-on-dark') {
      // Remove pure black background smoothly, keep crisp white strokes
      if (lum <= 18) {
        out[i + 3] = 0;
      } else if (lum < 210) {
        out[i + 3] = Math.round(((lum - 18) / (210 - 18)) * 255);
      }
      out[i] = 247;
      out[i + 1] = 245;
      out[i + 2] = 240;
    } else {
      // Remove pure white background smoothly, keep crisp dark ink strokes
      if (lum >= 238) {
        out[i + 3] = 0;
      } else if (lum > 45) {
        out[i + 3] = Math.round(((238 - lum) / (238 - 45)) * 255);
      }
      out[i] = 15;
      out[i + 1] = 19;
      out[i + 2] = 27;
    }
  }

  const trimmed = sharp(out, {
    raw: { width: info.width, height: info.height, channels: 4 },
  }).trim({ threshold: 5 });

  await trimmed
    .clone()
    .resize({ width: 560, withoutEnlargement: true })
    .png({ compressionLevel: 9, palette: false })
    .toFile(outPng);

  await trimmed
    .clone()
    .resize({ width: 560, withoutEnlargement: true })
    .webp({ quality: 90, alphaQuality: 100 })
    .toFile(outWebp);
}

async function optimizeFounderPortrait() {
  const input = path.join(ROOT, 'cutomerdata', 'WhatsApp Image 2026-12-19 at 10.12.32 PM.jpeg');
  const meta = await sharp(input).metadata();
  const w = meta.width || 1200;
  const h = meta.height || 1000;

  // Editorial crop: preserve founder face, shoulders, and iconic D-Tile wall signage,
  // cleanly trimming bottom 21% where the conflicting brass nameplate sits.
  const cropH = Math.round(h * 0.785);
  const outWebp = path.join(SRC_ASSETS, 'founder-showroom.webp');
  const outJpg = path.join(SRC_ASSETS, 'founder-showroom.jpg');

  await sharp(input)
    .extract({ left: 0, top: 0, width: w, height: cropH })
    .resize({ width: 960, withoutEnlargement: true })
    .modulate({ brightness: 1.01, saturation: 0.98 })
    .sharpen({ sigma: 0.5 })
    .webp({ quality: 82 })
    .toFile(outWebp);

  await sharp(input)
    .extract({ left: 0, top: 0, width: w, height: cropH })
    .resize({ width: 960, withoutEnlargement: true })
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(outJpg);

  const stat = await fs.stat(outWebp);
  console.log(`founder-showroom.webp: ${w}x${h} -> cropped ${w}x${cropH} -> ${(stat.size / 1024).toFixed(1)} KB`);
}

async function optimizeLifestyle() {
  await fs.mkdir(LIFESTYLE_DIR, { recursive: true });
  for (const item of LIFESTYLE_SOURCES) {
    const src = path.join(ARTIFACT_DIR, item.file);
    try {
      await fs.access(src);
    } catch {
      console.warn(`Missing lifestyle source: ${src}`);
      continue;
    }

    const base = path.join(LIFESTYLE_DIR, item.key);
    await sharp(src)
      .resize({ width: 1200, withoutEnlargement: true })
      .sharpen({ sigma: 0.5 })
      .avif({ quality: 58, effort: 5 })
      .toFile(`${base}-1200.avif`);

    await sharp(src)
      .resize({ width: 1200, withoutEnlargement: true })
      .sharpen({ sigma: 0.5 })
      .webp({ quality: 78 })
      .toFile(`${base}-1200.webp`);

    await sharp(src)
      .resize({ width: 768, withoutEnlargement: true })
      .webp({ quality: 74 })
      .toFile(`${base}-768.webp`);

    await sharp(src)
      .resize({ width: 1200, withoutEnlargement: true })
      .jpeg({ quality: 80, mozjpeg: true })
      .toFile(`${base}-1200.jpg`);

    const wStat = await fs.stat(`${base}-768.webp`);
    const aStat = await fs.stat(`${base}-1200.avif`);
    console.log(
      `lifestyle/${item.key}: 768.webp=${(wStat.size / 1024).toFixed(1)}KB, 1200.avif=${(aStat.size / 1024).toFixed(1)}KB`,
    );
  }
}

async function optimizeSlider() {
  await fs.mkdir(SLIDER_DIR, { recursive: true });
  for (const item of SLIDER_SOURCES) {
    const src = path.join(ARTIFACT_DIR, item.file);
    try {
      await fs.access(src);
    } catch {
      console.warn(`Missing slider source: ${src}`);
      continue;
    }

    const base = path.join(SLIDER_DIR, item.key);
    await sharp(src)
      .resize({ width: 1080, withoutEnlargement: true })
      .sharpen({ sigma: 0.5 })
      .avif({ quality: 58, effort: 5 })
      .toFile(`${base}-1080.avif`);

    await sharp(src)
      .resize({ width: 1080, withoutEnlargement: true })
      .sharpen({ sigma: 0.5 })
      .webp({ quality: 80 })
      .toFile(`${base}-1080.webp`);

    await sharp(src)
      .resize({ width: 720, withoutEnlargement: true })
      .webp({ quality: 76 })
      .toFile(`${base}-720.webp`);

    await sharp(src)
      .resize({ width: 1080, withoutEnlargement: true })
      .jpeg({ quality: 82, mozjpeg: true })
      .toFile(`${base}-1080.jpg`);

    const wStat = await fs.stat(`${base}-720.webp`);
    const aStat = await fs.stat(`${base}-1080.avif`);
    console.log(
      `slider/${item.key}: 720.webp=${(wStat.size / 1024).toFixed(1)}KB, 1080.avif=${(aStat.size / 1024).toFixed(1)}KB`,
    );
  }
}

async function optimizeLookbookAndComparator() {
  await fs.mkdir(LOOKBOOK_DIR, { recursive: true });
  await fs.mkdir(COMPARATOR_DIR, { recursive: true });

  for (const item of LOOKBOOK_SOURCES) {
    const src = path.join(ARTIFACT_DIR, item.file);
    try {
      await fs.access(src);
    } catch {
      console.warn(`Missing lookbook source: ${src}`);
      continue;
    }

    const base = path.join(LOOKBOOK_DIR, item.key);
    await sharp(src)
      .resize({ width: 1280, withoutEnlargement: true })
      .sharpen({ sigma: 0.5 })
      .avif({ quality: 58, effort: 5 })
      .toFile(`${base}-1280.avif`);

    await sharp(src)
      .resize({ width: 1280, withoutEnlargement: true })
      .sharpen({ sigma: 0.5 })
      .webp({ quality: 80 })
      .toFile(`${base}-1280.webp`);

    await sharp(src)
      .resize({ width: 768, withoutEnlargement: true })
      .webp({ quality: 76 })
      .toFile(`${base}-768.webp`);

    await sharp(src)
      .resize({ width: 1280, withoutEnlargement: true })
      .jpeg({ quality: 82, mozjpeg: true })
      .toFile(`${base}-1280.jpg`);

    const wStat = await fs.stat(`${base}-768.webp`);
    const aStat = await fs.stat(`${base}-1280.avif`);
    console.log(
      `lookbook/${item.key}: 768.webp=${(wStat.size / 1024).toFixed(1)}KB, 1280.avif=${(aStat.size / 1024).toFixed(1)}KB`,
    );
  }

  const compareSrc = path.join(ARTIFACT_DIR, 'compare_gloss_1797748450222.jpg');
  const dayBase = path.join(COMPARATOR_DIR, 'compare-daylight');
  const duskBase = path.join(COMPARATOR_DIR, 'compare-twilight');

  await sharp(compareSrc)
    .resize({ width: 1280, withoutEnlargement: true })
    .sharpen({ sigma: 0.5 })
    .avif({ quality: 58, effort: 5 })
    .toFile(`${dayBase}-1280.avif`);
  await sharp(compareSrc)
    .resize({ width: 1280, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(`${dayBase}-1280.webp`);
  await sharp(compareSrc)
    .resize({ width: 768, withoutEnlargement: true })
    .webp({ quality: 76 })
    .toFile(`${dayBase}-768.webp`);
  await sharp(compareSrc)
    .resize({ width: 1280, withoutEnlargement: true })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(`${dayBase}-1280.jpg`);

  // Pixel-aligned cool slate twilight architectural grade for zero-shift curtain comparison
  const twilightPipe = sharp(compareSrc)
    .resize({ width: 1280, withoutEnlargement: true })
    .modulate({ brightness: 0.56, saturation: 0.48, hue: 195 })
    .linear(1.24, -14)
    .tint({ r: 175, g: 196, b: 224 })
    .sharpen({ sigma: 0.5 });

  await twilightPipe.clone().avif({ quality: 58, effort: 5 }).toFile(`${duskBase}-1280.avif`);
  await twilightPipe.clone().webp({ quality: 80 }).toFile(`${duskBase}-1280.webp`);
  await twilightPipe.clone().resize({ width: 768 }).webp({ quality: 76 }).toFile(`${duskBase}-768.webp`);
  await twilightPipe.clone().jpeg({ quality: 82, mozjpeg: true }).toFile(`${duskBase}-1280.jpg`);

  const dStat = await fs.stat(`${dayBase}-1280.avif`);
  const tStat = await fs.stat(`${duskBase}-1280.avif`);
  console.log(
    `comparator: daylight-1280.avif=${(dStat.size / 1024).toFixed(1)}KB, twilight-1280.avif=${(tStat.size / 1024).toFixed(1)}KB`,
  );
}

async function buildFaviconsAndOg() {
  await fs.mkdir(PUBLIC_ASSETS, { recursive: true });

  // Clean geometric D-Tile Cobalt & Cerulean SVG mark (mirrors official visiting card color scheme)
  const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#0D0F14"/>
  <path d="M16 12h16c12.5 0 21 8.5 21 20s-8.5 20-21 20H16V12zm9 8v24h7c7.6 0 12.2-4.6 12.2-12S39.6 20 32 20h-7z" fill="#0A4DA1"/>
  <rect x="27" y="27" width="10" height="10" transform="rotate(45 32 32)" fill="#1DB5E8"/>
</svg>`;
  await fs.writeFile(path.join(PUBLIC_ASSETS, 'favicon.svg'), faviconSvg, 'utf8');

  await sharp(Buffer.from(faviconSvg)).resize(32, 32).png().toFile(path.join(PUBLIC_ASSETS, 'favicon-32.png'));
  await sharp(Buffer.from(faviconSvg)).resize(192, 192).png().toFile(path.join(PUBLIC_ASSETS, 'favicon-192.png'));
  await sharp(Buffer.from(faviconSvg)).resize(180, 180).png().toFile(path.join(PUBLIC_ASSETS, 'apple-touch-icon.png'));

  // Initial OG image (1200x630 <= 180KB) using verified white logo over architectural gradient
  const ogBgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <defs>
      <radialGradient id="g1" cx="78%" cy="38%" r="60%">
        <stop offset="0%" stop-color="#0A4DA1" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#0D0F14" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="g2" cx="20%" cy="80%" r="55%">
        <stop offset="0%" stop-color="#C8A96A" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#0D0F14" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1200" height="630" fill="#0D0F14"/>
    <rect width="1200" height="630" fill="url(#g1)"/>
    <rect width="1200" height="630" fill="url(#g2)"/>
    <line x1="90" y1="452" x2="540" y2="452" stroke="#C8A96A" stroke-width="2" stroke-opacity="0.7"/>
    <text x="90" y="498" fill="#DFD0AE" font-family="Georgia, serif" font-size="30" letter-spacing="1.5">Vitrified Tiles &amp; Sanitaryware</text>
    <text x="90" y="540" fill="#A6AEC0" font-family="sans-serif" font-size="20" letter-spacing="3">MORBI, GUJARAT  •  D-TILE.IN  •  +91 93279 53965</text>
  </svg>`;

  const logoLightPng = path.join(SRC_ASSETS, 'logo-light.png');
  const logoBuf = await sharp(logoLightPng).resize({ width: 520 }).toBuffer();

  await sharp(Buffer.from(ogBgSvg))
    .composite([{ input: logoBuf, left: 90, top: 155 }])
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(path.join(PUBLIC_ASSETS, 'og-image.jpg'));

  const ogStat = await fs.stat(path.join(PUBLIC_ASSETS, 'og-image.jpg'));
  console.log(`og-image.jpg: ${(ogStat.size / 1024).toFixed(1)} KB`);
}

async function main() {
  const onlySlider = process.argv.includes('--only-slider');
  const onlyExtras = process.argv.includes('--only-extras');
  await fs.mkdir(SRC_ASSETS, { recursive: true });
  if (onlySlider) {
    await optimizeSlider();
    console.log('Slider asset optimization complete.');
    return;
  }
  if (onlyExtras) {
    await optimizeLookbookAndComparator();
    console.log('Lookbook & comparator asset optimization complete.');
    return;
  }
  await keyLogoAlpha(
    path.join(ZIP_EXTRACT_DIR, 'D-TILES.png'),
    path.join(SRC_ASSETS, 'logo-light.png'),
    path.join(SRC_ASSETS, 'logo-light.webp'),
    'light-on-dark',
  );
  await keyLogoAlpha(
    path.join(ZIP_EXTRACT_DIR, 'D-TILES_2.png'),
    path.join(SRC_ASSETS, 'logo-dark.png'),
    path.join(SRC_ASSETS, 'logo-dark.webp'),
    'dark-on-light',
  );

  for (const name of ['logo-light.webp', 'logo-light.png', 'logo-dark.webp', 'logo-dark.png']) {
    const s = await fs.stat(path.join(SRC_ASSETS, name));
    console.log(`${name}: ${(s.size / 1024).toFixed(1)} KB`);
  }

  await optimizeFounderPortrait();
  await optimizeLifestyle();
  await optimizeSlider();
  await buildFaviconsAndOg();
  console.log('Asset optimization complete.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
