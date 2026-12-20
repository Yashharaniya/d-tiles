import * as THREE from 'three';
import { type TilePresetId } from '../data/catalog';

export interface TileTextureSet {
  key: string;
  presetId: TilePresetId;
  resolution: number;
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

const TEXTURE_CACHE = new Map<string, TileTextureSet>();
let cachedBiscuitTexture: THREE.CanvasTexture | null = null;
let cachedBiscuitBump: THREE.CanvasTexture | null = null;

function hash2D(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function valueNoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = smoothstep(x - xi);
  const yf = smoothstep(y - yi);

  const v00 = hash2D(xi, yi, seed);
  const v10 = hash2D(xi + 1, yi, seed);
  const v01 = hash2D(xi, yi + 1, seed);
  const v11 = hash2D(xi + 1, yi + 1, seed);

  const a = v00 + (v10 - v00) * xf;
  const b = v01 + (v11 - v01) * xf;
  return a + (b - a) * yf;
}

function fbm(x: number, y: number, seed: number, octaves = 5): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    value += amp * valueNoise(x * freq, y * freq, seed + i * 37);
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return value / norm;
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function buildNormalCanvas(heightField: Float32Array, size: number, strength: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const sample = (x: number, y: number): number => {
    const cx = Math.min(size - 1, Math.max(0, x));
    const cy = Math.min(size - 1, Math.max(0, y));
    return heightField[cy * size + cx] ?? 0.5;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      const nx = -dx;
      const ny = dy;
      const nz = 1.0;
      const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      const idx = (y * size + x) * 4;
      data[idx] = clampByte((nx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = clampByte((ny * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = clampByte((nz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

function buildGrayscaleCanvas(values: Float32Array, size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;
  for (let i = 0; i < size * size; i++) {
    const v = clampByte((values[i] ?? 0.5) * 255);
    const idx = i * 4;
    data[idx] = v;
    data[idx + 1] = v;
    data[idx + 2] = v;
    data[idx + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function configureTexture(canvas: HTMLCanvasElement, isColor: boolean): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function generateStatuario(size: number) {
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const i = y * size + x;

      const warpX = fbm(u * 4.2 + 1.3, v * 4.2 + 0.7, 11, 5);
      const warpY = fbm(u * 4.2 + 5.1, v * 4.2 + 3.2, 29, 5);
      const baseCloud = fbm(u * 2.8 + warpX * 0.65, v * 2.8 + warpY * 0.65, 7, 4);

      const phase1 = (u * 2.1 + v * 1.45) * Math.PI + (warpX - 0.5) * 4.4;
      const primaryVein = Math.pow(Math.max(0, 1 - Math.abs(Math.sin(phase1))), 18);

      const phase2 = (u * 3.6 - v * 0.9 + 0.4) * Math.PI + (warpY - 0.5) * 5.2;
      const secondaryVein = Math.pow(Math.max(0, 1 - Math.abs(Math.sin(phase2))), 28);

      const softBand = Math.pow(Math.max(0, 1 - Math.abs(Math.sin(phase1 + 0.14))), 4.5) * 0.35;
      const microGrain = valueNoise(u * 90, v * 90, 99) * 0.025;

      const darkness = Math.min(1, primaryVein * 0.68 + secondaryVein * 0.48 + softBand * 0.32);

      // Warm ivory Statuario ground fading toward cool architectural graphite veins.
      const baseR = lerp(242, 232, baseCloud) - microGrain * 22;
      const baseG = lerp(239, 229, baseCloud) - microGrain * 20;
      const baseB = lerp(234, 225, baseCloud) - microGrain * 18;

      const r = lerp(baseR, 108, darkness);
      const g = lerp(baseG, 112, darkness);
      const b = lerp(baseB, 121, darkness);

      const idx = i * 4;
      d[idx] = clampByte(r);
      d[idx + 1] = clampByte(g);
      d[idx + 2] = clampByte(b);
      d[idx + 3] = 255;

      height[i] = 0.72 - primaryVein * 0.18 - secondaryVein * 0.09 + microGrain * 1.1;
      rough[i] = 0.22 + primaryVein * 0.22 + secondaryVein * 0.14 + baseCloud * 0.06;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { albedo, height, rough, normalStrength: 3.4 };
}

function generateNeroMarquina(size: number) {
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const i = y * size + x;

      const w1 = fbm(u * 4.5, v * 4.5, 43, 5);
      const w2 = fbm(u * 6.0 + 3.2, v * 6.0 + 1.8, 71, 5);
      const stoneCloud = fbm(u * 3.0 + w1 * 0.4, v * 3.0 + w2 * 0.4, 5, 4);

      const pGold = (u * 1.85 - v * 2.25 + 0.35) * Math.PI + (w1 - 0.5) * 5.2;
      const goldVein = Math.pow(Math.max(0, 1 - Math.abs(Math.sin(pGold))), 34);

      const pIvory = (u * 3.1 + v * 1.55 + 0.72) * Math.PI + (w2 - 0.5) * 6.0;
      const ivoryVein = Math.pow(Math.max(0, 1 - Math.abs(Math.sin(pIvory))), 42);

      const fine = Math.pow(Math.max(0, 1 - Math.abs(Math.sin((u * 5.2 + v * 2.4) * Math.PI + w1 * 4.6))), 60) * 0.65;

      const base = lerp(16, 36, stoneCloud);
      let r = base;
      let g = base + 1;
      let b = base + 5;

      // Champagne gold mineral vein
      r = lerp(r, 206, Math.min(1, goldVein * 0.95));
      g = lerp(g, 174, Math.min(1, goldVein * 0.95));
      b = lerp(b, 112, Math.min(1, goldVein * 0.95));

      // Crisp ivory calcite vein
      const whiteAmt = Math.min(1, ivoryVein * 0.88 + fine * 0.55);
      r = lerp(r, 232, whiteAmt);
      g = lerp(g, 227, whiteAmt);
      b = lerp(b, 218, whiteAmt);

      const idx = i * 4;
      d[idx] = clampByte(r);
      d[idx + 1] = clampByte(g);
      d[idx + 2] = clampByte(b);
      d[idx + 3] = 255;

      height[i] = 0.68 - goldVein * 0.16 - ivoryVein * 0.12 + stoneCloud * 0.08;
      rough[i] = 0.16 + goldVein * 0.25 + ivoryVein * 0.18 + stoneCloud * 0.08;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { albedo, height, rough, normalStrength: 3.8 };
}

function generateTravertine(size: number) {
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const i = y * size + x;

      const wobble = fbm(u * 3.2, v * 12.0, 101, 4);
      const strata = fbm(u * 1.4 + wobble * 0.18, v * 18.0 + wobble * 0.35, 131, 5);
      const microBand = Math.sin((v * 26.0 + wobble * 1.6) * Math.PI) * 0.5 + 0.5;
      const tone = strata * 0.72 + microBand * 0.28;

      // Elongated natural travertine pores aligned horizontally.
      const poreNoise = fbm(u * 16.0, v * 64.0, 211, 3);
      const poreMask = poreNoise < 0.31 ? (0.31 - poreNoise) / 0.31 : 0;
      const pit = Math.min(1, Math.pow(poreMask, 1.4) * 1.8);

      let r = lerp(228, 184, tone);
      let g = lerp(216, 169, tone);
      let b = lerp(196, 146, tone);

      r = lerp(r, 128, pit * 0.65);
      g = lerp(g, 113, pit * 0.65);
      b = lerp(b, 94, pit * 0.65);

      const idx = i * 4;
      d[idx] = clampByte(r);
      d[idx + 1] = clampByte(g);
      d[idx + 2] = clampByte(b);
      d[idx + 3] = 255;

      height[i] = 0.74 + (tone - 0.5) * 0.18 - pit * 0.48;
      rough[i] = 0.54 + tone * 0.18 + pit * 0.24;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { albedo, height, rough, normalStrength: 6.2 };
}

function generateTerrazzo(size: number) {
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;

  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const hctx = heightCanvas.getContext('2d')!;

  // Warm stone matrix base
  ctx.fillStyle = '#e6ded1';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = 'rgb(142,142,142)';
  rctx.fillRect(0, 0, size, size);
  hctx.fillStyle = 'rgb(172,172,172)';
  hctx.fillRect(0, 0, size, size);

  const rand = mulberry32(42071);

  // Subtle base mineral mottling
  for (let i = 0; i < 650; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = (0.008 + rand() * 0.025) * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(205, 196, 180, 0.18)' : 'rgba(250, 246, 238, 0.18)';
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Aggregate chip palette: obsidian, warm ochre, champagne, ivory quartz, slate, muted sandstone
  const chipPalette = [
    { color: '#2b2d34', rough: 92, height: 196 },
    { color: '#6b655c', rough: 120, height: 185 },
    { color: '#c8a96a', rough: 74, height: 205 },
    { color: '#b5906a', rough: 138, height: 188 },
    { color: '#f3f0e8', rough: 62, height: 210 },
    { color: '#8f939a', rough: 112, height: 192 },
    { color: '#453e37', rough: 118, height: 184 },
  ];

  const chipCount = Math.round(size * 0.85);
  for (let i = 0; i < chipCount; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const baseR = (rand() < 0.18 ? 0.015 + rand() * 0.022 : 0.005 + rand() * 0.012) * size;
    const verts = 4 + Math.floor(rand() * 4);
    const chip = chipPalette[Math.floor(rand() * chipPalette.length)]!;

    const pts: [number, number][] = [];
    for (let v = 0; v < verts; v++) {
      const ang = (v / verts) * Math.PI * 2 + (rand() - 0.5) * 0.5;
      const dist = baseR * (0.55 + rand() * 0.72);
      pts.push([x + Math.cos(ang) * dist, y + Math.sin(ang) * dist]);
    }

    const drawPoly = (target: CanvasRenderingContext2D, ox: number, oy: number) => {
      target.beginPath();
      target.moveTo(pts[0]![0] + ox, pts[0]![1] + oy);
      for (let v = 1; v < pts.length; v++) {
        target.lineTo(pts[v]![0] + ox, pts[v]![1] + oy);
      }
      target.closePath();
      target.fill();
    };

    // Wrap across edges for seamless tiling
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        if (x + ox < -baseR * 2 || x + ox > size + baseR * 2) continue;
        if (y + oy < -baseR * 2 || y + oy > size + baseR * 2) continue;

        ctx.fillStyle = chip.color;
        drawPoly(ctx, ox, oy);
        rctx.fillStyle = `rgb(${chip.rough},${chip.rough},${chip.rough})`;
        drawPoly(rctx, ox, oy);
        hctx.fillStyle = `rgb(${chip.height},${chip.height},${chip.height})`;
        drawPoly(hctx, ox, oy);
      }
    }
  }

  const hData = hctx.getImageData(0, 0, size, size).data;
  const rData = rctx.getImageData(0, 0, size, size).data;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    height[i] = (hData[i * 4] ?? 172) / 255;
    rough[i] = (rData[i * 4] ?? 140) / 255;
  }

  return { albedo, height, rough, normalStrength: 4.5 };
}

function generateFlutedRelief(size: number) {
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  const fluteCount = 14;
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const i = y * size + x;

      // Sculpted architectural concave/convex rib profile
      const phase = u * fluteCount;
      const local = phase - Math.floor(phase);
      const ridge = Math.sin(local * Math.PI);
      const groove = Math.pow(ridge, 0.58);
      const stoneGrain = fbm(u * 18.0, v * 10.0, 313, 4);
      const microPore = valueNoise(u * 96, v * 96, 353) * 0.04;

      // Subtle architectural AO darkening in flute valleys
      const ao = 0.62 + 0.38 * groove;
      const baseTone = lerp(196, 214, stoneGrain) * ao;

      const idx = i * 4;
      d[idx] = clampByte(baseTone + 2);
      d[idx + 1] = clampByte(baseTone - 4);
      d[idx + 2] = clampByte(baseTone - 12);
      d[idx + 3] = 255;

      height[i] = groove * 0.85 + stoneGrain * 0.1 + microPore;
      rough[i] = 0.64 + (1 - groove) * 0.22 + stoneGrain * 0.08;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { albedo, height, rough, normalStrength: 10.5 };
}

function generateOakTimber(size: number) {
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const i = y * size + x;

      const warp = fbm(u * 6.5, v * 1.8, 509, 4);
      const ringCoord = u * 16.0 + Math.sin(v * Math.PI * 2.0) * 0.45 + (warp - 0.5) * 2.2;
      const rings = Math.sin(ringCoord * Math.PI * 2.0) * 0.5 + 0.5;
      const fineFiber = fbm(u * 90.0, v * 8.0, 521, 3);
      const pores = valueNoise(u * 140.0, v * 18.0, 541);
      const poreDip = pores < 0.22 ? (0.22 - pores) / 0.22 : 0;

      const grainMix = rings * 0.48 + fineFiber * 0.52;
      let r = lerp(176, 118, grainMix);
      let g = lerp(136, 86, grainMix);
      let b = lerp(96, 57, grainMix);

      // Subtle darker plank edge tone for authenticity
      const edgeFade = Math.min(u, 1 - u);
      const bevelDark = edgeFade < 0.015 ? 0.85 + (edgeFade / 0.015) * 0.15 : 1;
      r *= bevelDark;
      g *= bevelDark;
      b *= bevelDark;

      r = lerp(r, 72, poreDip * 0.35);
      g = lerp(g, 52, poreDip * 0.35);
      b = lerp(b, 36, poreDip * 0.35);

      const idx = i * 4;
      d[idx] = clampByte(r);
      d[idx + 1] = clampByte(g);
      d[idx + 2] = clampByte(b);
      d[idx + 3] = 255;

      height[i] = 0.65 - grainMix * 0.18 - poreDip * 0.28;
      rough[i] = 0.58 + fineFiber * 0.18 + poreDip * 0.16;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { albedo, height, rough, normalStrength: 5.2 };
}

export function getTileTextureSet(presetId: TilePresetId, resolution = 512): TileTextureSet {
  const safeRes = resolution >= 1024 ? 1024 : 512;
  const key = `${presetId}:${safeRes}`;
  const existing = TEXTURE_CACHE.get(key);
  if (existing) return existing;

  let generated: {
    albedo: HTMLCanvasElement;
    height: Float32Array;
    rough: Float32Array;
    normalStrength: number;
  };

  switch (presetId) {
    case 'statuario':
      generated = generateStatuario(safeRes);
      break;
    case 'nero-marquina':
      generated = generateNeroMarquina(safeRes);
      break;
    case 'travertine':
      generated = generateTravertine(safeRes);
      break;
    case 'terrazzo':
      generated = generateTerrazzo(safeRes);
      break;
    case 'fluted-relief':
      generated = generateFlutedRelief(safeRes);
      break;
    case 'oak-timber':
      generated = generateOakTimber(safeRes);
      break;
  }

  const normalCanvas = buildNormalCanvas(generated.height, safeRes, generated.normalStrength);
  const roughnessCanvas = buildGrayscaleCanvas(generated.rough, safeRes);
  const bumpCanvas = buildGrayscaleCanvas(generated.height, safeRes);

  const map = configureTexture(generated.albedo, true);
  const normalMap = configureTexture(normalCanvas, false);
  const roughnessMap = configureTexture(roughnessCanvas, false);
  const bumpMap = configureTexture(bumpCanvas, false);

  const set: TileTextureSet = {
    key,
    presetId,
    resolution: safeRes,
    map,
    normalMap,
    roughnessMap,
    bumpMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
      TEXTURE_CACHE.delete(key);
    },
  };

  TEXTURE_CACHE.set(key, set);
  return set;
}

/** Fired porcelain biscuit side-edge textures for inspecting slab thickness & glaze lip. */
export function getBiscuitEdgeTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  if (cachedBiscuitTexture && cachedBiscuitBump) {
    return { map: cachedBiscuitTexture, bumpMap: cachedBiscuitBump };
  }

  const w = 256;
  const h = 64;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const bc = document.createElement('canvas');
  bc.width = w;
  bc.height = h;
  const bctx = bc.getContext('2d')!;
  const bimg = bctx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const speck = hash2D(x, y, 777);
      const grain = fbm(u * 24, v * 8, 79, 3);
      const idx = (y * w + x) * 4;
      const base = lerp(196, 166, grain) + (speck - 0.5) * 18;
      // Glaze lip shimmer near the top edge
      const lip = v < 0.14 ? 26 : 0;
      img.data[idx] = clampByte(base + lip);
      img.data[idx + 1] = clampByte(base - 4 + lip);
      img.data[idx + 2] = clampByte(base - 11 + lip);
      img.data[idx + 3] = 255;

      const b = clampByte(115 + grain * 80 + (speck - 0.5) * 55);
      bimg.data[idx] = b;
      bimg.data[idx + 1] = b;
      bimg.data[idx + 2] = b;
      bimg.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  bctx.putImageData(bimg, 0, 0);

  cachedBiscuitTexture = configureTexture(c, true);
  cachedBiscuitBump = configureTexture(bc, false);
  return { map: cachedBiscuitTexture, bumpMap: cachedBiscuitBump };
}

export function disposeAllTileTextures() {
  for (const set of TEXTURE_CACHE.values()) {
    set.map.dispose();
    set.normalMap.dispose();
    set.roughnessMap.dispose();
    set.bumpMap.dispose();
  }
  TEXTURE_CACHE.clear();
  if (cachedBiscuitTexture) {
    cachedBiscuitTexture.dispose();
    cachedBiscuitTexture = null;
  }
  if (cachedBiscuitBump) {
    cachedBiscuitBump.dispose();
    cachedBiscuitBump = null;
  }
}
