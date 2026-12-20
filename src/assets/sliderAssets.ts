import slide01Avif from './slider/slide-01-1080.avif';
import slide01Webp1080 from './slider/slide-01-1080.webp';
import slide01Webp720 from './slider/slide-01-720.webp';
import slide01Jpg from './slider/slide-01-1080.jpg';

import slide02Avif from './slider/slide-02-1080.avif';
import slide02Webp1080 from './slider/slide-02-1080.webp';
import slide02Webp720 from './slider/slide-02-720.webp';
import slide02Jpg from './slider/slide-02-1080.jpg';

import slide03Avif from './slider/slide-03-1080.avif';
import slide03Webp1080 from './slider/slide-03-1080.webp';
import slide03Webp720 from './slider/slide-03-720.webp';
import slide03Jpg from './slider/slide-03-1080.jpg';

import slide04Avif from './slider/slide-04-1080.avif';
import slide04Webp1080 from './slider/slide-04-1080.webp';
import slide04Webp720 from './slider/slide-04-720.webp';
import slide04Jpg from './slider/slide-04-1080.jpg';

import { type TilePresetId } from '../data/catalog';

export interface SignatureSlideAsset {
  indexLabel: string;
  eyebrow: string;
  watermark: string;
  titleLine1: string;
  titleLine2: string;
  description: string;
  formatSpec: string;
  finishSpec: string;
  presetId: TilePresetId;
  bgTint: string;
  badge: string;
  /** Optional custom photo URL override — drop a path here to replace the generated visual. */
  customDataSrc: string;
  avif1080: string;
  webp1080: string;
  webp720: string;
  jpg1080: string;
}

export const SIGNATURE_SLIDES: readonly SignatureSlideAsset[] = [
  {
    indexLabel: '01',
    eyebrow: 'Edition 01 — Marble & Vessel',
    watermark: 'Statuario',
    titleLine1: 'Statuario',
    titleLine2: 'Sculptural Slab',
    description:
      'Luminous warm ivory marble-vein porcelain paired with a sculptural ceramic basin against deep architectural slate.',
    formatSpec: '1200×2400 mm',
    finishSpec: 'High-Gloss Glazed',
    presetId: 'statuario',
    bgTint: '#0D0F14',
    badge: 'Marble Veins • Vessel Pairing',
    customDataSrc: '',
    avif1080: slide01Avif,
    webp1080: slide01Webp1080,
    webp720: slide01Webp720,
    jpg1080: slide01Jpg,
  },
  {
    indexLabel: '02',
    eyebrow: 'Edition 02 — Obsidian & Mosaic',
    watermark: 'Nero Gold',
    titleLine1: 'Nero Marquina',
    titleLine2: 'Geometric Inlay',
    description:
      'Obsidian porcelain traced with warm champagne veins alongside crisp dark basalt geometric mosaic relief.',
    formatSpec: '800×1600 mm',
    finishSpec: 'Gloss + Honed Mosaic',
    presetId: 'nero-marquina',
    bgTint: '#0A1019',
    badge: 'Obsidian Gold • Mosaic',
    customDataSrc: '',
    avif1080: slide02Avif,
    webp1080: slide02Webp1080,
    webp720: slide02Webp720,
    jpg1080: slide02Jpg,
  },
  {
    indexLabel: '03',
    eyebrow: 'Edition 03 — Fluted Bath Suite',
    watermark: 'Fluted 3D',
    titleLine1: 'Fluted Relief',
    titleLine2: 'Wall Sanctuary',
    description:
      'Sculpted architectural wall ribs catching warm gallery sunlight above a calm wall-hung ceramic basin silhouette.',
    formatSpec: '600×1200 mm',
    finishSpec: 'Architectural Matte',
    presetId: 'fluted-relief',
    bgTint: '#14100B',
    badge: '3D Fluted • Wall-Hung Suite',
    customDataSrc: '',
    avif1080: slide03Avif,
    webp1080: slide03Webp1080,
    webp720: slide03Webp720,
    jpg1080: slide03Jpg,
  },
  {
    indexLabel: '04',
    eyebrow: 'Edition 04 — Terrazzo & Stone',
    watermark: 'Terrazzo',
    titleLine1: 'Terrazzo &',
    titleLine2: 'Travertine Monolith',
    description:
      'Charcoal brass-chip terrazzo slabs paired with linear vein-cut travertine in dramatic museum gallery proportion.',
    formatSpec: '800×1600 mm',
    finishSpec: 'Satin / R11 Carving',
    presetId: 'terrazzo',
    bgTint: '#0E0D13',
    badge: 'Terrazzo • Travertine',
    customDataSrc: '',
    avif1080: slide04Avif,
    webp1080: slide04Webp1080,
    webp720: slide04Webp720,
    jpg1080: slide04Jpg,
  },
];
