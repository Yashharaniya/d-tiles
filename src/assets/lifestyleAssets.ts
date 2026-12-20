import livingRoomAvif1200 from './lifestyle/living-room-1200.avif';
import livingRoomWebp768 from './lifestyle/living-room-768.webp';
import livingRoomWebp1200 from './lifestyle/living-room-1200.webp';
import livingRoomJpg1200 from './lifestyle/living-room-1200.jpg';

import bathroomAvif1200 from './lifestyle/bathroom-1200.avif';
import bathroomWebp768 from './lifestyle/bathroom-768.webp';
import bathroomWebp1200 from './lifestyle/bathroom-1200.webp';
import bathroomJpg1200 from './lifestyle/bathroom-1200.jpg';

import hotelLobbyAvif1200 from './lifestyle/hotel-lobby-1200.avif';
import hotelLobbyWebp768 from './lifestyle/hotel-lobby-768.webp';
import hotelLobbyWebp1200 from './lifestyle/hotel-lobby-1200.webp';
import hotelLobbyJpg1200 from './lifestyle/hotel-lobby-1200.jpg';

import outdoorAvif1200 from './lifestyle/outdoor-terrace-1200.avif';
import outdoorWebp768 from './lifestyle/outdoor-terrace-768.webp';
import outdoorWebp1200 from './lifestyle/outdoor-terrace-1200.webp';
import outdoorJpg1200 from './lifestyle/outdoor-terrace-1200.jpg';

import { type ResponsiveImageAsset } from '../types/media';

export const LIFESTYLE_ASSETS: Record<string, ResponsiveImageAsset> = {
  'living-room': {
    avif1200: livingRoomAvif1200,
    webp768: livingRoomWebp768,
    webp1200: livingRoomWebp1200,
    jpg1200: livingRoomJpg1200,
    width: 1200,
    height: 675,
  },
  bathroom: {
    avif1200: bathroomAvif1200,
    webp768: bathroomWebp768,
    webp1200: bathroomWebp1200,
    jpg1200: bathroomJpg1200,
    width: 1200,
    height: 675,
  },
  'hotel-lobby': {
    avif1200: hotelLobbyAvif1200,
    webp768: hotelLobbyWebp768,
    webp1200: hotelLobbyWebp1200,
    jpg1200: hotelLobbyJpg1200,
    width: 1200,
    height: 675,
  },
  'outdoor-terrace': {
    avif1200: outdoorAvif1200,
    webp768: outdoorWebp768,
    webp1200: outdoorWebp1200,
    jpg1200: outdoorJpg1200,
    width: 1200,
    height: 675,
  },
};
