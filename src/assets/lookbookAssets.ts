import dayAvif from './comparator/compare-daylight-1280.avif';
import dayWebp1280 from './comparator/compare-daylight-1280.webp';
import dayWebp768 from './comparator/compare-daylight-768.webp';
import dayJpg from './comparator/compare-daylight-1280.jpg';

import duskAvif from './comparator/compare-twilight-1280.avif';
import duskWebp1280 from './comparator/compare-twilight-1280.webp';
import duskWebp768 from './comparator/compare-twilight-768.webp';
import duskJpg from './comparator/compare-twilight-1280.jpg';

import lb01Avif from './lookbook/lookbook-01-1280.avif';
import lb01Webp1280 from './lookbook/lookbook-01-1280.webp';
import lb01Webp768 from './lookbook/lookbook-01-768.webp';
import lb01Jpg from './lookbook/lookbook-01-1280.jpg';

import lb02Avif from './lookbook/lookbook-02-1280.avif';
import lb02Webp1280 from './lookbook/lookbook-02-1280.webp';
import lb02Webp768 from './lookbook/lookbook-02-768.webp';
import lb02Jpg from './lookbook/lookbook-02-1280.jpg';

import lb03Avif from './lookbook/lookbook-03-1280.avif';
import lb03Webp1280 from './lookbook/lookbook-03-1280.webp';
import lb03Webp768 from './lookbook/lookbook-03-768.webp';
import lb03Jpg from './lookbook/lookbook-03-1280.jpg';

import lb04Avif from './lookbook/lookbook-04-1280.avif';
import lb04Webp1280 from './lookbook/lookbook-04-1280.webp';
import lb04Webp768 from './lookbook/lookbook-04-768.webp';
import lb04Jpg from './lookbook/lookbook-04-1280.jpg';

import { type TilePresetId } from '../data/catalog';
import { type ResponsiveImageAsset } from '../types/media';

export const COMPARATOR_ASSETS: {
  daylight: ResponsiveImageAsset;
  twilight: ResponsiveImageAsset;
} = {
  daylight: {
    avif1200: dayAvif,
    webp768: dayWebp768,
    webp1200: dayWebp1280,
    jpg1200: dayJpg,
    width: 1280,
    height: 720,
  },
  twilight: {
    avif1200: duskAvif,
    webp768: duskWebp768,
    webp1200: duskWebp1280,
    jpg1200: duskJpg,
    width: 1280,
    height: 720,
  },
};

export interface LookbookSlide {
  id: string;
  num: string;
  kineticWord: string;
  title: string;
  spaceTag: string;
  description: string;
  pairedPreset: TilePresetId;
  pairedLabel: string;
  image: ResponsiveImageAsset;
}

export const LOOKBOOK_SLIDES: readonly LookbookSlide[] = [
  {
    id: 'penthouse',
    num: '01',
    kineticWord: 'Scale',
    title: 'Double-Height Residence Foyer',
    spaceTag: '1200×2400 mm Porcelain Slabs',
    description:
      'Continuous floor-to-staircase Statuario marble porcelain amplifying natural daylight reflection with minimal rectified grout seams.',
    pairedPreset: 'statuario',
    pairedLabel: 'Statuario Royal Marble',
    image: {
      avif1200: lb01Avif,
      webp768: lb01Webp768,
      webp1200: lb01Webp1280,
      jpg1200: lb01Jpg,
      width: 1280,
      height: 720,
    },
  },
  {
    id: 'spa',
    num: '02',
    kineticWord: 'Serenity',
    title: 'Monolithic Bath Sanctuary',
    spaceTag: 'Fluted Limestone + Basin Suite',
    description:
      'Warm vertical fluted ceramic wall texture juxtaposed with calm dark slate flooring and sculptural freestanding sanitaryware.',
    pairedPreset: 'fluted-relief',
    pairedLabel: 'Fluted Linear Wall Relief',
    image: {
      avif1200: lb02Avif,
      webp768: lb02Webp768,
      webp1200: lb02Webp1280,
      jpg1200: lb02Jpg,
      width: 1280,
      height: 720,
    },
  },
  {
    id: 'gallery',
    num: '03',
    kineticWord: 'Permanence',
    title: 'Travertine Architectural Corridor',
    spaceTag: 'Linear Stone + Matte Glaze',
    description:
      'Floor-to-ceiling vein-cut travertine slabs carving serene sunlit geometry across residential and commercial passageways.',
    pairedPreset: 'travertine',
    pairedLabel: 'Travertine Ivory Stone',
    image: {
      avif1200: lb03Avif,
      webp768: lb03Webp768,
      webp1200: lb03Webp1280,
      jpg1200: lb03Jpg,
      width: 1280,
      height: 720,
    },
  },
  {
    id: 'courtyard',
    num: '04',
    kineticWord: 'Horizon',
    title: 'Dusk Courtyard & Reflecting Pool',
    spaceTag: 'Heavy-Duty R11 Terrazzo',
    description:
      'Weather-resilient textured aggregate porcelain paving uniting covered verandas with open-sky water courts.',
    pairedPreset: 'terrazzo',
    pairedLabel: 'Morbi Architectural Terrazzo',
    image: {
      avif1200: lb04Avif,
      webp768: lb04Webp768,
      webp1200: lb04Webp1280,
      jpg1200: lb04Jpg,
      width: 1280,
      height: 720,
    },
  },
];
