import { Suspense, lazy, useEffect, useRef } from 'react';
import {
  Grid3x3,
  Layers,
  MessageCircle,
  Minus,
  Plus,
  RotateCcw,
  Sun,
  Moon,
  Camera,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  CAMERA_PRESET_ORDER,
  FINISH_ORDER,
  FINISH_SPECS,
  SIZE_ORDER,
  SIZE_SPECS,
  TILE_PRESETS,
  getPresetById,
} from '../data/catalog';
import { buildWhatsAppUrl } from '../config/siteConfig';
import { useStudioStore } from '../store/useStudioStore';
import { useReveal } from '../motion/useReveal';
import { CanvasPosterFallback } from './CanvasPosterFallback';
import { MagneticButton } from './MagneticButton';

const StudioCanvas = lazy(() => import('../three/StudioCanvas'));

interface TileStudioSectionProps {
  posterMap?: Record<string, string>;
}

export function TileStudioSection({ posterMap }: TileStudioSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const pulseRef = useRef<HTMLDivElement>(null);
  useReveal(sectionRef);

  const selectedPreset = useStudioStore((s) => s.selectedPreset);
  const selectedFinish = useStudioStore((s) => s.selectedFinish);
  const selectedSize = useStudioStore((s) => s.selectedSize);
  const viewMode = useStudioStore((s) => s.viewMode);
  const lighting = useStudioStore((s) => s.lighting);
  const cameraPreset = useStudioStore((s) => s.cameraPreset);
  const studioHandoffNonce = useStudioStore((s) => s.studioHandoffNonce);

  const setPreset = useStudioStore((s) => s.setPreset);
  const setFinish = useStudioStore((s) => s.setFinish);
  const setSize = useStudioStore((s) => s.setSize);
  const setViewMode = useStudioStore((s) => s.setViewMode);
  const setLighting = useStudioStore((s) => s.setLighting);
  const setCameraPreset = useStudioStore((s) => s.setCameraPreset);
  const requestResetView = useStudioStore((s) => s.requestResetView);
  const requestZoom = useStudioStore((s) => s.requestZoom);

  const activePreset = getPresetById(selectedPreset);
  const activeFinish = FINISH_SPECS[selectedFinish];
  const activeSize = SIZE_SPECS[selectedSize];

  const whatsappUrl = buildWhatsAppUrl({
    collectionName: activePreset.name,
    finishName: activeFinish.name,
    sizeLabel: activeSize.label,
    viewModeLabel: viewMode === 'grid' ? '3×3 Floor Grid' : 'Single Slab',
  });

  // Subtle shared-element flash ring when jumping from Hero/Collections into Studio
  useEffect(() => {
    if (!studioHandoffNonce || !pulseRef.current) return;
    pulseRef.current.animate(
      [
        { boxShadow: '0 0 0 0 rgba(200,169,106,0.55)' },
        { boxShadow: '0 0 0 10px rgba(200,169,106,0)' },
      ],
      { duration: 750, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    );
  }, [studioHandoffNonce]);

  return (
    <section
      id="studio"
      ref={sectionRef}
      className="relative bg-obsidian-elevated py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10">
        {/* Section Heading */}
        <div className="mb-10 max-w-2xl lg:mb-12">
          <p data-reveal="eyebrow" className="eyebrow text-champagne">
            Interactive 3D Inspection Stage
          </p>
          <div className="split-line-mask mt-3">
            <h2 data-reveal="heading" className="display-section text-chalk">
              D-Tile Surface Studio
            </h2>
          </div>
          <div
            data-reveal="rule"
            className="mt-4 h-px w-28 bg-gradient-to-r from-champagne via-cerulean/70 to-transparent"
          />
          <p data-reveal="body" className="mt-4 text-base leading-relaxed text-chalk-muted">
            Rotate beveled slabs 360°, compare real-time physical glazes under warm showroom or
            cool daylight, and send your exact specification straight to our Morbi desk.
          </p>
        </div>

        {/* Split layout: sticky top canvas on mobile/tablet, side-by-side on lg+ */}
        <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Canvas Column */}
          <div className="sticky top-[68px] z-20 lg:static lg:col-span-7 xl:col-span-8">
            <div
              ref={pulseRef}
              className="relative h-[48svh] min-h-[290px] w-full rounded-2xl sm:h-[52svh] lg:sticky lg:top-[88px] lg:h-[min(76svh,680px)]"
            >
              <Suspense
                fallback={
                  <CanvasPosterFallback
                    presetId={selectedPreset}
                    finishId={selectedFinish}
                    sizeId={selectedSize}
                    posterSrc={posterMap?.[`${selectedPreset}-slab`]}
                    showCaption
                  />
                }
              >
                <StudioCanvas posterSrc={posterMap?.[`${selectedPreset}-slab`]} />
              </Suspense>

              {/* Floating Camera & Zoom Toolbar (accessible HTML buttons) */}
              <div className="absolute right-3 bottom-3 left-3 z-20 flex flex-wrap items-center justify-between gap-2">
                <div
                  className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/15 bg-obsidian/82 p-1 backdrop-blur-md no-scrollbar"
                  role="group"
                  aria-label="Camera presets"
                >
                  <Camera className="mr-1 ml-2 h-3.5 w-3.5 shrink-0 text-champagne" aria-hidden="true" />
                  {CAMERA_PRESET_ORDER.map((cid) => (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => setCameraPreset(cid)}
                      aria-pressed={cameraPreset === cid}
                      className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-full px-3 text-[11px] font-medium transition ${
                        cameraPreset === cid
                          ? 'bg-champagne text-obsidian'
                          : 'text-chalk-muted hover:bg-white/10 hover:text-chalk'
                      }`}
                    >
                      {CAMERA_PRESETS[cid].label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 rounded-full border border-white/15 bg-obsidian/82 p-1 backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() => requestZoom(-0.75)}
                    aria-label="Zoom in"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-chalk transition hover:bg-white/10"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => requestZoom(0.75)}
                    aria-label="Zoom out"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-chalk transition hover:bg-white/10"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={requestResetView}
                    aria-label="Reset camera view"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-champagne transition hover:bg-white/10"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Control Panel Column */}
          <div className="@container flex flex-col gap-5 rounded-2xl border border-white/10 bg-obsidian p-5 sm:p-6 lg:col-span-5 xl:col-span-4">
            {/* Selected Spec Summary */}
            <div className="border-b border-white/10 pb-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="eyebrow text-[10px] text-cerulean">
                    {activePreset.categoryLabel}
                  </span>
                  <h3 className="display-card mt-1 text-chalk">{activePreset.name}</h3>
                </div>
                <span className="shrink-0 rounded-full border border-champagne/35 bg-champagne/10 px-2.5 py-1 font-mono text-[10px] text-champagne-soft">
                  {activeSize.thicknessMm} mm
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-chalk-muted">
                {activePreset.subtitle} — {activeFinish.summary}
              </p>
            </div>

            {/* 1. Material Preset Selector */}
            <div>
              <p className="eyebrow mb-2.5 text-[10px] text-chalk-muted">Surface Material</p>
              <div
                className="flex gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-2 sm:overflow-visible no-scrollbar"
                role="radiogroup"
                aria-label="Select surface material"
              >
                {TILE_PRESETS.map((preset) => {
                  const active = preset.id === selectedPreset;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setPreset(preset.id)}
                      className={`flex min-h-[48px] shrink-0 items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition active:scale-[0.98] ${
                        active
                          ? 'border-champagne bg-champagne/14 text-chalk'
                          : 'border-white/10 bg-obsidian-elevated text-chalk-muted hover:border-white/25 hover:text-chalk'
                      }`}
                    >
                      <span
                        className="h-6 w-6 shrink-0 rounded-md border border-white/20 shadow-inner"
                        style={{
                          background: `linear-gradient(135deg, ${preset.baseHex} 30%, ${preset.accentHex} 100%)`,
                        }}
                        aria-hidden="true"
                      />
                      <span className="whitespace-nowrap text-xs font-medium sm:whitespace-normal">
                        {preset.shortName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Physical Finish Selector */}
            <div>
              <p className="eyebrow mb-2.5 text-[10px] text-chalk-muted">Physical Finish</p>
              <div
                className="grid grid-cols-2 gap-2"
                role="radiogroup"
                aria-label="Select physical finish"
              >
                {FINISH_ORDER.map((fid) => {
                  const finish = FINISH_SPECS[fid];
                  const active = fid === selectedFinish;
                  return (
                    <button
                      key={fid}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setFinish(fid)}
                      className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-medium transition active:scale-[0.98] ${
                        active
                          ? 'border-cerulean bg-cerulean/18 text-chalk'
                          : 'border-white/10 bg-obsidian-elevated text-chalk-muted hover:border-white/25 hover:text-chalk'
                      }`}
                    >
                      {finish.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Format Size Selector */}
            <div>
              <div className="mb-2.5 flex items-baseline justify-between gap-2">
                <p className="eyebrow text-[10px] text-chalk-muted">Format Size</p>
                <span className="tabular-nums-mono text-[11px] text-champagne-soft">
                  {activeSize.widthFt} × {activeSize.heightFt}
                </span>
              </div>
              <div
                className="grid grid-cols-3 gap-2"
                role="radiogroup"
                aria-label="Select tile format size"
              >
                {SIZE_ORDER.map((sid) => {
                  const size = SIZE_SPECS[sid];
                  const active = sid === selectedSize;
                  return (
                    <button
                      key={sid}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setSize(sid)}
                      className={`min-h-[44px] rounded-xl border px-2 py-2 text-center font-mono text-[11px] transition active:scale-[0.98] ${
                        active
                          ? 'border-champagne bg-champagne/14 text-champagne-soft'
                          : 'border-white/10 bg-obsidian-elevated text-chalk-muted hover:border-white/25 hover:text-chalk'
                      }`}
                    >
                      {size.widthMm}×{size.heightMm}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Display Mode & Lighting Sweep */}
            <div className="grid grid-cols-1 gap-3 @sm:grid-cols-2">
              <div>
                <p className="eyebrow mb-2 text-[10px] text-chalk-muted">View Mode</p>
                <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-obsidian-elevated p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('slab')}
                    aria-pressed={viewMode === 'slab'}
                    className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition ${
                      viewMode === 'slab'
                        ? 'bg-cobalt text-white'
                        : 'text-chalk-muted hover:text-chalk'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    Slab
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-pressed={viewMode === 'grid'}
                    className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition ${
                      viewMode === 'grid'
                        ? 'bg-cobalt text-white'
                        : 'text-chalk-muted hover:text-chalk'
                    }`}
                  >
                    <Grid3x3 className="h-3.5 w-3.5" aria-hidden="true" />
                    3×3 Grid
                  </button>
                </div>
              </div>

              <div>
                <p className="eyebrow mb-2 text-[10px] text-chalk-muted">Lighting</p>
                <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-obsidian-elevated p-1">
                  <button
                    type="button"
                    onClick={() => setLighting('warm')}
                    aria-pressed={lighting === 'warm'}
                    className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition ${
                      lighting === 'warm'
                        ? 'bg-champagne text-obsidian'
                        : 'text-chalk-muted hover:text-chalk'
                    }`}
                  >
                    <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                    3000K
                  </button>
                  <button
                    type="button"
                    onClick={() => setLighting('daylight')}
                    aria-pressed={lighting === 'daylight'}
                    className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition ${
                      lighting === 'daylight'
                        ? 'bg-cerulean text-obsidian'
                        : 'text-chalk-muted hover:text-chalk'
                    }`}
                  >
                    <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                    6000K
                  </button>
                </div>
              </div>
            </div>

            {/* Technical spec readout */}
            <dl className="grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-obsidian-elevated/70 p-3.5 text-xs">
              <div>
                <dt className="text-[10px] uppercase tracking-[0.14em] text-chalk-muted">
                  Water Absorption
                </dt>
                <dd className="mt-0.5 font-medium text-chalk">{activePreset.waterAbsorption}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.14em] text-chalk-muted">
                  Edge Profile
                </dt>
                <dd className="mt-0.5 font-medium text-chalk">{activePreset.edgeType}</dd>
              </div>
            </dl>

            {/* Primary WhatsApp CTA passing exact selected specs */}
            <MagneticButton
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              wipeColorClass="bg-cerulean/25"
              className="mt-auto inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-cobalt px-6 text-sm font-semibold text-white shadow-lg shadow-cobalt/20 transition hover:bg-cobalt-light"
            >
              <MessageCircle className="h-4 w-4 text-cerulean" aria-hidden="true" />
              <span>Request Quote on WhatsApp</span>
            </MagneticButton>
          </div>
        </div>
      </div>
    </section>
  );
}
