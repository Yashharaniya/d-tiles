import {
  type FinishId,
  type SizeId,
  type TilePresetId,
  type ViewMode,
  FINISH_SPECS,
  SIZE_SPECS,
  TILE_PRESETS,
} from '../data/catalog';

export type RenderShot =
  | 'hero'
  | 'slab'
  | 'grid'
  | 'macro-finish'
  | 'edge-profile'
  | 'og';

export interface RenderParams {
  active: boolean;
  shot: RenderShot;
  preset: TilePresetId;
  finish: FinishId;
  size: SizeId;
  mode: ViewMode;
  width: number;
  height: number;
}

const VALID_PRESETS = new Set<string>(TILE_PRESETS.map((p) => p.id));
const VALID_SHOTS = new Set<RenderShot>([
  'hero',
  'slab',
  'grid',
  'macro-finish',
  'edge-profile',
  'og',
]);

export function parseRenderParams(): RenderParams {
  if (typeof window === 'undefined') {
    return {
      active: false,
      shot: 'slab',
      preset: 'statuario',
      finish: 'gloss',
      size: '800x1600',
      mode: 'slab',
      width: 1600,
      height: 1000,
    };
  }

  const sp = new URLSearchParams(window.location.search);
  const active = sp.get('render') === '1';
  const rawShot = (sp.get('shot') ?? 'slab') as RenderShot;
  const shot: RenderShot = VALID_SHOTS.has(rawShot) ? rawShot : 'slab';

  const rawPreset = sp.get('preset') ?? 'statuario';
  const preset: TilePresetId = VALID_PRESETS.has(rawPreset)
    ? (rawPreset as TilePresetId)
    : 'statuario';

  const rawFinish = sp.get('finish') ?? 'gloss';
  const finish: FinishId = rawFinish in FINISH_SPECS ? (rawFinish as FinishId) : 'gloss';

  const rawSize = sp.get('size') ?? '800x1600';
  const size: SizeId = rawSize in SIZE_SPECS ? (rawSize as SizeId) : '800x1600';

  const rawMode = sp.get('mode') === 'grid' ? 'grid' : 'slab';
  const width = Math.min(3200, Math.max(320, Number(sp.get('w')) || 1600));
  const height = Math.min(3200, Math.max(320, Number(sp.get('h')) || 1000));

  return { active, shot, preset, finish, size, mode: rawMode, width, height };
}

declare global {
  interface Window {
    __RENDER_READY__?: boolean;
  }
}

export function signalRenderReady() {
  if (typeof window !== 'undefined') {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.__RENDER_READY__ = true;
      });
    });
  }
}
