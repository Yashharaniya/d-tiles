import { Layers } from 'lucide-react';
import { getPresetById, FINISH_SPECS, SIZE_SPECS, type FinishId, type SizeId, type TilePresetId } from '../data/catalog';

interface CanvasPosterFallbackProps {
  presetId: TilePresetId;
  finishId?: FinishId;
  sizeId?: SizeId;
  label?: string;
  posterSrc?: string;
  className?: string;
  showCaption?: boolean;
}

/**
 * Poster-first visual & WebGL-failure fallback so canvases never show a blank flash
 * and remain completely usable when WebGL is disabled or lost.
 */
export function CanvasPosterFallback({
  presetId,
  finishId = 'gloss',
  sizeId = '800x1600',
  label,
  posterSrc,
  className = '',
  showCaption = false,
}: CanvasPosterFallbackProps) {
  const preset = getPresetById(presetId);
  const finish = FINISH_SPECS[finishId];
  const size = SIZE_SPECS[sizeId];

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-obsidian ${className}`}
      role="img"
      aria-label={label ?? `3D surface visualization preview of ${preset.name} in ${finish.name} finish`}
    >
      {posterSrc ? (
        <img
          src={posterSrc}
          alt={`3D visualization of ${preset.name}`}
          className="h-full w-full object-cover"
          width={1200}
          height={900}
        />
      ) : (
        <div
          className="relative flex h-[74%] aspect-[1/2] max-h-[420px] items-end overflow-hidden rounded-sm border border-champagne/30 p-4 shadow-2xl"
          style={{
            background: `linear-gradient(145deg, ${preset.baseHex} 0%, ${preset.accentHex}55 48%, ${preset.baseHex} 100%)`,
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-tr from-black/45 via-transparent to-white/25" />
          <div className="relative z-10 flex items-center gap-2 rounded-full bg-obsidian/75 px-3 py-1.5 text-[11px] font-medium text-chalk backdrop-blur-sm">
            <Layers className="h-3.5 w-3.5 text-champagne" aria-hidden="true" />
            <span>{preset.shortName}</span>
          </div>
        </div>
      )}

      {showCaption && (
        <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-2 rounded-full border border-white/10 bg-obsidian/80 px-3 py-1 text-[11px] text-chalk-muted backdrop-blur-md">
          <span className="font-medium text-chalk">{preset.shortName}</span>
          <span>•</span>
          <span>{finish.shortLabel}</span>
          <span>•</span>
          <span className="tabular-nums-mono">{size.label}</span>
        </div>
      )}
    </div>
  );
}
