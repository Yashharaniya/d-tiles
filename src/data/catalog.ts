export type TilePresetId =
  | 'statuario'
  | 'nero-marquina'
  | 'travertine'
  | 'terrazzo'
  | 'fluted-relief'
  | 'oak-timber';

export type FinishId = 'gloss' | 'satin' | 'matte' | 'carving';
export type SizeId = '600x1200' | '800x1600' | '1200x2400';
export type ViewMode = 'slab' | 'grid';
export type LightingId = 'daylight' | 'warm';
export type CameraPresetId = 'overview' | 'edge' | 'macro' | 'top';
export type CollectionCategoryId = 'all' | 'gvt' | 'slabs' | 'wall' | 'outdoor';

export interface TilePreset {
  id: TilePresetId;
  name: string;
  shortName: string;
  subtitle: string;
  category: Exclude<CollectionCategoryId, 'all'>;
  categoryLabel: string;
  defaultFinish: FinishId;
  defaultSize: SizeId;
  baseHex: string;
  accentHex: string;
  bodyHex: string;
  groutHex: string;
  surfaceNotes: string;
  applicationTags: readonly string[];
  recommendedSizes: readonly SizeId[];
  recommendedFinishes: readonly FinishId[];
  waterAbsorption: string;
  edgeType: string;
  description: string;
  parallaxStrength: number;
}

export interface FinishSpec {
  id: FinishId;
  name: string;
  shortLabel: string;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  bumpScale: number;
  envMapIntensity: number;
  summary: string;
}

export interface SizeSpec {
  id: SizeId;
  label: string;
  widthMm: number;
  heightMm: number;
  thicknessMm: number;
  widthFt: string;
  heightFt: string;
  aspectRatio: number; // width / height in world units
  worldWidth: number;
  worldHeight: number;
}

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
}

export interface SanitarywareCategory {
  id: string;
  title: string;
  illustration: 'wall-hung' | 'basin' | 'one-piece';
  summary: string;
  // TODO(client-confirm): Provide real sanitaryware product names, model numbers, and photos.
  photoSrc?: string;
}

export interface SpaceApplication {
  id: string;
  title: string;
  summary: string;
  keySurfaces: readonly string[];
  lifestyleKey: 'living-room' | 'bathroom' | 'hotel-lobby' | 'outdoor-terrace';
}

export const TILE_PRESETS: readonly TilePreset[] = [
  {
    id: 'statuario',
    name: 'Statuario Royal Marble',
    shortName: 'Statuario',
    subtitle: 'White porcelain with flowing cool grey veins',
    category: 'slabs',
    categoryLabel: 'Large Porcelain Slabs',
    defaultFinish: 'gloss',
    defaultSize: '800x1600',
    baseHex: '#EFECE6',
    accentHex: '#7A7E86',
    bodyHex: '#D8D3C9',
    groutHex: '#C9C4BA',
    surfaceNotes: 'Book-match friendly visual vein flow with crisp porcelain clarity.',
    applicationTags: ['Living Rooms', 'Hotel Lobbies', 'Feature Walls'],
    recommendedSizes: ['600x1200', '800x1600', '1200x2400'],
    recommendedFinishes: ['gloss', 'satin', 'matte'],
    waterAbsorption: 'Low (< 0.5% vitrified body)',
    edgeType: 'Rectified micro-bevel',
    description:
      'High-definition marble-inspired vitrified surface balancing warm ivory porcelain ground with quiet graphite veining for seamless contemporary floors.',
    parallaxStrength: 0.0,
  },
  {
    id: 'nero-marquina',
    name: 'Nero Marquina Gold',
    shortName: 'Nero Gold',
    subtitle: 'Obsidian charcoal ground with warm champagne veins',
    category: 'gvt',
    categoryLabel: 'GVT / PGVT Vitrified',
    defaultFinish: 'gloss',
    defaultSize: '800x1600',
    baseHex: '#17191E',
    accentHex: '#C8A96A',
    bodyHex: '#25272E',
    groutHex: '#1C1E23',
    surfaceNotes: 'Deep obsidian contrast tuned for gallery foyers and dramatic islands.',
    applicationTags: ['Reception Lobbies', 'Showrooms', 'Statement Walls'],
    recommendedSizes: ['600x1200', '800x1600', '1200x2400'],
    recommendedFinishes: ['gloss', 'satin'],
    waterAbsorption: 'Low (< 0.5% vitrified body)',
    edgeType: 'Rectified micro-bevel',
    description:
      'Rich architectural black porcelain traced with delicate ivory and champagne mineral fractures that catch directional showroom lighting.',
    parallaxStrength: 0.0,
  },
  {
    id: 'travertine',
    name: 'Travertine Ivory Stone',
    shortName: 'Travertine',
    subtitle: 'Linear mineral strata with tactile porous grain',
    category: 'outdoor',
    categoryLabel: 'Heavy-Duty Outdoor',
    defaultFinish: 'carving',
    defaultSize: '600x1200',
    baseHex: '#DDD1BD',
    accentHex: '#A6957D',
    bodyHex: '#C8BBAA',
    groutHex: '#B6A894',
    surfaceNotes: 'Layered sedimentary relief engineered for grip and understated warmth.',
    applicationTags: ['Terraces', 'Spa Bathrooms', 'Courtyards'],
    recommendedSizes: ['600x1200', '800x1600'],
    recommendedFinishes: ['matte', 'carving', 'satin'],
    waterAbsorption: 'Low (< 0.5% vitrified body)',
    edgeType: 'Rectified R11 option',
    description:
      'Linear vein-cut stone styling with micro-pitted surface character, crafted for outdoor terraces, covered parking approaches, and calm bath suites.',
    parallaxStrength: 0.018,
  },
  {
    id: 'terrazzo',
    name: 'Morbi Architectural Terrazzo',
    shortName: 'Terrazzo',
    subtitle: 'Warm stone base with contrasting aggregate chips',
    category: 'gvt',
    categoryLabel: 'GVT / PGVT Vitrified',
    defaultFinish: 'satin',
    defaultSize: '600x1200',
    baseHex: '#E5DDD0',
    accentHex: '#6F695E',
    bodyHex: '#CBC2B4',
    groutHex: '#C0B7A9',
    surfaceNotes: 'Variable chip roughness creates subtle micro-reflections under grazing light.',
    applicationTags: ['Boutique Retail', 'Kitchens', 'Cafes'],
    recommendedSizes: ['600x1200', '800x1600'],
    recommendedFinishes: ['satin', 'matte'],
    waterAbsorption: 'Low (< 0.5% vitrified body)',
    edgeType: 'Rectified micro-bevel',
    description:
      'Modern architectural aggregate dispersion in warm chalk, basalt, ochre, and slate flecks for forgiving everyday traffic and tactile interest.',
    parallaxStrength: 0.0,
  },
  {
    id: 'fluted-relief',
    name: 'Fluted Linear Wall Relief',
    shortName: 'Fluted Wall',
    subtitle: 'Sculpted vertical ribs sculpted for shadow play',
    category: 'wall',
    categoryLabel: 'Elevation & Wall',
    defaultFinish: 'matte',
    defaultSize: '600x1200',
    baseHex: '#C8C1B6',
    accentHex: '#8E8577',
    bodyHex: '#B6AEA2',
    groutHex: '#9C9488',
    surfaceNotes: 'High-relief fluted ribs produce crisp shadow lines from 3000K or 6000K wash.',
    applicationTags: ['Feature Walls', 'Elevations', 'Reception Backdrops'],
    recommendedSizes: ['600x1200'],
    recommendedFinishes: ['matte', 'carving', 'satin'],
    waterAbsorption: 'Low (< 0.5% vitrified body)',
    edgeType: 'Rectified elevation edge',
    description:
      'Architectural linear flutes engineered to catch grazing wall-washer illumination on interiors, facade highlights, and hospitality backdrops.',
    parallaxStrength: 0.032,
  },
  {
    id: 'oak-timber',
    name: 'Natural Oak Timber Plank',
    shortName: 'Oak Timber',
    subtitle: 'Warm elongated grain with moisture-proof strength',
    category: 'outdoor',
    categoryLabel: 'Heavy-Duty Outdoor',
    defaultFinish: 'matte',
    defaultSize: '600x1200',
    baseHex: '#9C7552',
    accentHex: '#62452D',
    bodyHex: '#88684D',
    groutHex: '#6D523A',
    surfaceNotes: 'Fine wood-pore grain delivering timber warmth with zero warping or sealing.',
    applicationTags: ['Bedrooms', 'Balconies', 'Decks & Cafes'],
    recommendedSizes: ['600x1200', '800x1600'],
    recommendedFinishes: ['matte', 'carving'],
    waterAbsorption: 'Low (< 0.5% vitrified body)',
    edgeType: 'Rectified plank edge',
    description:
      'Quarter-sawn oak styling fused onto a dense vitrified body so humid bathrooms, shaded verandas, and residences enjoy natural warmth effortlessly.',
    parallaxStrength: 0.012,
  },
];

export const COLLECTION_CATEGORIES: readonly { id: CollectionCategoryId; label: string }[] = [
  { id: 'all', label: 'All Surfaces' },
  { id: 'gvt', label: 'GVT / PGVT Vitrified' },
  { id: 'slabs', label: 'Large Porcelain Slabs' },
  { id: 'wall', label: 'Elevation & Wall' },
  { id: 'outdoor', label: 'Heavy-Duty Outdoor' },
];

export const FINISH_SPECS: Record<FinishId, FinishSpec> = {
  gloss: {
    id: 'gloss',
    name: 'High-Gloss Glazed',
    shortLabel: 'Gloss',
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    bumpScale: 0.008,
    envMapIntensity: 1.45,
    summary: 'Mirror-grade glazed clearcoat with crisp specular reflections.',
  },
  satin: {
    id: 'satin',
    name: 'Satin / Lappato',
    shortLabel: 'Satin',
    roughness: 0.28,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
    bumpScale: 0.016,
    envMapIntensity: 1.12,
    summary: 'Semi-polished architectural sheen softening glare across open rooms.',
  },
  matte: {
    id: 'matte',
    name: 'Matte Architectural',
    shortLabel: 'Matte',
    roughness: 0.68,
    clearcoat: 0.05,
    clearcoatRoughness: 0.58,
    bumpScale: 0.024,
    envMapIntensity: 0.78,
    summary: 'Calm low-sheen porcelain diffusing daylight naturally.',
  },
  carving: {
    id: 'carving',
    name: 'Carving / R11 Textured',
    shortLabel: 'R11 Carving',
    roughness: 0.78,
    clearcoat: 0.04,
    clearcoatRoughness: 0.65,
    bumpScale: 0.058,
    envMapIntensity: 0.72,
    summary: 'Pronounced micro-relief and grip-oriented texture for wet & exterior zones.',
  },
};

export const FINISH_ORDER: readonly FinishId[] = ['gloss', 'satin', 'matte', 'carving'];

export const SIZE_SPECS: Record<SizeId, SizeSpec> = {
  '600x1200': {
    id: '600x1200',
    label: '600 × 1200 mm',
    widthMm: 600,
    heightMm: 1200,
    thicknessMm: 9,
    widthFt: '2 ft',
    heightFt: '4 ft',
    aspectRatio: 0.5,
    worldWidth: 1.42,
    worldHeight: 2.84,
  },
  '800x1600': {
    id: '800x1600',
    label: '800 × 1600 mm',
    widthMm: 800,
    heightMm: 1600,
    thicknessMm: 10,
    widthFt: '2.6 ft',
    heightFt: '5.2 ft',
    aspectRatio: 0.5,
    worldWidth: 1.68,
    worldHeight: 3.36,
  },
  '1200x2400': {
    id: '1200x2400',
    label: '1200 × 2400 mm',
    widthMm: 1200,
    heightMm: 2400,
    thicknessMm: 12,
    widthFt: '4 ft',
    heightFt: '8 ft',
    aspectRatio: 0.5,
    worldWidth: 2.02,
    worldHeight: 4.04,
  },
};

export const SIZE_ORDER: readonly SizeId[] = ['600x1200', '800x1600', '1200x2400'];

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPreset> = {
  overview: {
    id: 'overview',
    label: 'Overview',
    position: [2.85, 1.5, 5.45],
    target: [0, 0, 0],
    fov: 32,
  },
  edge: {
    id: 'edge',
    label: 'Edge Profile',
    position: [2.6, 0.25, 0.95],
    target: [0.55, 0, 0],
    fov: 28,
  },
  macro: {
    id: 'macro',
    label: 'Macro Glaze',
    position: [0.85, 0.65, 1.75],
    target: [0.1, 0.15, 0],
    fov: 26,
  },
  top: {
    id: 'top',
    label: 'Top-Down',
    position: [0.01, 4.8, 0.55],
    target: [0, 0, 0],
    fov: 34,
  },
};

export const CAMERA_PRESET_ORDER: readonly CameraPresetId[] = ['overview', 'edge', 'macro', 'top'];

// TODO(client-confirm): No sanitaryware model numbers, photos, or specifications were supplied.
// Replace/augment with real sanitaryware catalog data and photography once provided by D-Tile.
export const SANITARYWARE_CATEGORIES: readonly SanitarywareCategory[] = [
  {
    id: 'wall-hung-closets',
    title: 'Wall-Hung Closets',
    illustration: 'wall-hung',
    summary:
      'Clean-lined floating ceramic forms designed to keep contemporary bath floors open, uncluttered, and easy to maintain.',
  },
  {
    id: 'countertop-basins',
    title: 'Countertop Basins',
    illustration: 'basin',
    summary:
      'Architectural vessel silhouettes crafted to pair harmoniously with large-format stone and travertine vanity slabs.',
  },
  {
    id: 'one-piece-suites',
    title: 'One-Piece Suites',
    illustration: 'one-piece',
    summary:
      'Seamless ceramic profiles uniting bowl and cistern silhouette for refined residential and hospitality washrooms.',
  },
];

export const SPACE_APPLICATIONS: readonly SpaceApplication[] = [
  {
    id: 'residential',
    title: 'Residential',
    summary:
      'Seamless large-format porcelain floors, calm bedrooms, and serene spa bathrooms built for everyday living.',
    keySurfaces: ['Large Porcelain Slabs', 'Oak Timber Plank'],
    lifestyleKey: 'living-room',
  },
  {
    id: 'commercial',
    title: 'Commercial & Retail',
    summary:
      'Dense vitrified surfaces combining rectified precision edges with low-maintenance stain resistance for high-footfall interiors.',
    keySurfaces: ['GVT / PGVT Vitrified', 'Terrazzo'],
    lifestyleKey: 'outdoor-terrace',
  },
  {
    id: 'hospitality',
    title: 'Hospitality',
    summary:
      'Expressive book-matched lobbies, fluted feature backdrops, and calm sanitaryware suites tuned for guest impressions.',
    keySurfaces: ['Statuario', 'Nero Marquina Gold'],
    lifestyleKey: 'hotel-lobby',
  },
  {
    id: 'turnkey',
    title: 'Turnkey Projects',
    summary:
      'Coordinated tiles and sanitaryware supply from Morbi, Gujarat for architects, builders, and interior studios.',
    keySurfaces: ['Full Format Range', 'Sanitaryware Pairing'],
    lifestyleKey: 'bathroom',
  },
];

export function getPresetById(id: TilePresetId): TilePreset {
  const found = TILE_PRESETS.find((preset) => preset.id === id);
  return found ?? TILE_PRESETS[0]!;
}
