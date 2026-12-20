import slide01Webp from '../assets/slider/slide-01-1080.webp';
import slide02Webp from '../assets/slider/slide-02-1080.webp';
import slide03Webp from '../assets/slider/slide-03-1080.webp';
import slide04Webp from '../assets/slider/slide-04-1080.webp';
import lookbook01Webp from '../assets/lookbook/lookbook-01-1280.webp';
import lookbook03Webp from '../assets/lookbook/lookbook-03-1280.webp';
import lookbook04Webp from '../assets/lookbook/lookbook-04-1280.webp';
import oakSlabWebp from '../assets/renders/oak-timber-slab.webp';
import { type FinishId, type SizeId, type TilePresetId } from './catalog';

export interface AtelierLensSlide {
  id: string;
  indexLabel: string;
  kicker: string;
  title: string;
  caption: string;
  formatLabel: string;
  finishLabel: string;
  presetId: TilePresetId;
  finishId: FinishId;
  sizeId: SizeId;
  imageSrc: string;
  imageAlt: string;
  visualizationNote: string;
}

export const ATELIER_LENS_SLIDES: readonly AtelierLensSlide[] = [
  {
    id: 'statuario-atelier',
    indexLabel: '01',
    kicker: 'Statuario · High-Gloss Vitrified',
    title: 'Marble Vein Mirror',
    caption:
      'Cool graphite veining suspended across a luminous ivory body, captured inside a deep architectural bath alcove.',
    formatLabel: '1200×2400 mm',
    finishLabel: 'High-Gloss Glazed',
    presetId: 'statuario',
    finishId: 'gloss',
    sizeId: '1200x2400',
    imageSrc: slide01Webp,
    imageAlt: 'Statuario Royal Marble glazed porcelain paired with sculptural wash basin — illustrative architectural visualization',
    visualizationNote: '3D & architectural surface visualization',
  },
  {
    id: 'nero-atelier',
    indexLabel: '02',
    kicker: 'Nero Marquina · Champagne Gold',
    title: 'Obsidian Vein Relief',
    caption:
      'Deep charcoal porcelain traced with warm metallic-toned lightning veins against crisp mosaic relief.',
    formatLabel: '800×1600 mm',
    finishLabel: 'High-Gloss + Honed',
    presetId: 'nero-marquina',
    finishId: 'gloss',
    sizeId: '800x1600',
    imageSrc: slide02Webp,
    imageAlt: 'Nero Marquina Gold dark porcelain slab with champagne gold veins — illustrative architectural visualization',
    visualizationNote: '3D & architectural surface visualization',
  },
  {
    id: 'fluted-atelier',
    indexLabel: '03',
    kicker: 'Fluted Relief · Wall Sanctuary',
    title: 'Linear Fluted Wall',
    caption:
      'Architectural vertical ribs sculpted to rake directional light across private spa suites and feature elevations.',
    formatLabel: '600×1200 mm',
    finishLabel: 'Architectural Matte',
    presetId: 'fluted-relief',
    finishId: 'matte',
    sizeId: '600x1200',
    imageSrc: slide03Webp,
    imageAlt: 'Fluted linear architectural wall tiles above wall-hung ceramic basin — illustrative architectural visualization',
    visualizationNote: '3D & architectural surface visualization',
  },
  {
    id: 'terrazzo-atelier',
    indexLabel: '04',
    kicker: 'Morbi Terrazzo · Mineral Cast',
    title: 'Terrazzo Monolith',
    caption:
      'Dense charcoal matrix speckled with warm stone aggregates and brass-toned chips for museum-grade interiors.',
    formatLabel: '800×1600 mm',
    finishLabel: 'Silky Satin',
    presetId: 'terrazzo',
    finishId: 'satin',
    sizeId: '800x1600',
    imageSrc: slide04Webp,
    imageAlt: 'Morbi architectural terrazzo slab pairing in dark gallery light — illustrative architectural visualization',
    visualizationNote: '3D & architectural surface visualization',
  },
  {
    id: 'foyer-atelier',
    indexLabel: '05',
    kicker: 'Double-Height · Bookmatch',
    title: 'Skyline Residence Foyer',
    caption:
      'Seamless large-format slabs amplifying natural daylight reflections from staircase treads to atrium floors.',
    formatLabel: '1200×2400 mm',
    finishLabel: 'High-Gloss Glazed',
    presetId: 'statuario',
    finishId: 'gloss',
    sizeId: '1200x2400',
    imageSrc: lookbook01Webp,
    imageAlt: 'Double-height residence foyer paved with large-format Statuario porcelain slabs — illustrative visualization',
    visualizationNote: 'Illustrative spatial visualization',
  },
  {
    id: 'travertine-atelier',
    indexLabel: '06',
    kicker: 'Travertine · Linear Grain',
    title: 'Limestone Gallery Walk',
    caption:
      'Vein-cut ivory stone character engineered into ultra-low-porosity porcelain for serene long corridors.',
    formatLabel: '800×1600 mm',
    finishLabel: 'Silky Satin',
    presetId: 'travertine',
    finishId: 'satin',
    sizeId: '800x1600',
    imageSrc: lookbook03Webp,
    imageAlt: 'Sunlit architectural corridor clad in vein-cut ivory travertine porcelain — illustrative visualization',
    visualizationNote: 'Illustrative spatial visualization',
  },
  {
    id: 'courtyard-atelier',
    indexLabel: '07',
    kicker: 'Outdoor R11 · Anti-Skid',
    title: 'Dusk Water Courtyard',
    caption:
      'Micro-textured R11 carving surfaces uniting interior living terraces with open-air reflecting pools.',
    formatLabel: '800×1600 mm',
    finishLabel: 'R11 Carving Texture',
    presetId: 'terrazzo',
    finishId: 'carving',
    sizeId: '800x1600',
    imageSrc: lookbook04Webp,
    imageAlt: 'Outdoor courtyard and reflecting pool finished in slip-resistant textured porcelain — illustrative visualization',
    visualizationNote: 'Illustrative spatial visualization',
  },
  {
    id: 'oak-atelier',
    indexLabel: '08',
    kicker: 'Nordic Timber · Warm Grain',
    title: 'Synchronized Oak Plank',
    caption:
      'Warm brushed oak heartwood relief fired in moisture-proof vitrified body for humid baths and decks.',
    formatLabel: '600×1200 mm',
    finishLabel: 'R11 Carving Texture',
    presetId: 'oak-timber',
    finishId: 'carving',
    sizeId: '600x1200',
    imageSrc: oakSlabWebp,
    imageAlt: '3D procedural render of Nordic Oak Timber porcelain plank with synchronized wood grain relief',
    visualizationNote: '3D procedural surface render',
  },
];
