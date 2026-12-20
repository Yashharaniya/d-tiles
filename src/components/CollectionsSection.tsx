import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { Draggable } from 'gsap/Draggable';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  COLLECTION_CATEGORIES,
  FINISH_SPECS,
  SIZE_SPECS,
  TILE_PRESETS,
  type CollectionCategoryId,
  type TilePreset,
} from '../data/catalog';
import { useStudioStore } from '../store/useStudioStore';
import { useReveal } from '../motion/useReveal';
import { scrollToSection } from '../motion/useLenisGsap';
import { MOTION_EASES } from '../motion/tokens';
import { SpotlightCard } from './SpotlightCard';

interface CollectionsSectionProps {
  posterMap?: Record<string, string>;
}

export function CollectionsSection({ posterMap }: CollectionsSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const stripTrackRef = useRef<HTMLDivElement>(null);
  const stripViewportRef = useRef<HTMLDivElement>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);

  useReveal(sectionRef);

  const activeCategory = useStudioStore((s) => s.activeCategory);
  const setActiveCategory = useStudioStore((s) => s.setActiveCategory);
  const inspectInStudio = useStudioStore((s) => s.inspectInStudio);
  const reducedMotion = useStudioStore((s) => s.reducedMotion);

  const filtered =
    activeCategory === 'all'
      ? TILE_PRESETS
      : TILE_PRESETS.filter((p) => p.category === activeCategory);

  const handleFilterChange = (next: CollectionCategoryId) => {
    if (next === activeCategory) return;
    if (gridRef.current && !reducedMotion) {
      try {
        flipStateRef.current = Flip.getState(gridRef.current.querySelectorAll('[data-flip-card]'));
      } catch {
        flipStateRef.current = null;
      }
    }
    setActiveCategory(next);
  };

  useEffect(() => {
    if (!flipStateRef.current || reducedMotion) return;
    const state = flipStateRef.current;
    flipStateRef.current = null;
    try {
      Flip.from(state, {
        duration: 0.55,
        ease: MOTION_EASES.slabSettleName,
        stagger: 0.04,
        scale: true,
        absolute: false,
        onEnter: (els) =>
          gsap.fromTo(
            els,
            { opacity: 0, scale: 0.94 },
            { opacity: 1, scale: 1, duration: 0.45, ease: MOTION_EASES.slabSettleName },
          ),
        onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.94, duration: 0.25 }),
      });
    } catch {
      // Safe fallback when Flip plugin is unavailable in jsdom tests.
    }
  }, [activeCategory, reducedMotion]);

  // Desktop inertia drag strip via GSAP Draggable + InertiaPlugin (touch uses native scroll-snap)
  useEffect(() => {
    const track = stripTrackRef.current;
    const viewport = stripViewportRef.current;
    if (!track || !viewport || reducedMotion) return;
    const isFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!isFine) return;

    let instance: Draggable[] = [];
    try {
      instance = Draggable.create(track, {
        type: 'x',
        bounds: viewport,
        edgeResistance: 0.65,
        inertia: true,
        dragClickables: false,
      });
    } catch {
      // Fallback to native scrolling if Draggable fails
    }

    return () => {
      instance.forEach((d) => d.kill());
    };
  }, [reducedMotion]);

  const scrollStripBy = (direction: -1 | 1) => {
    const vp = stripViewportRef.current;
    if (!vp) return;
    vp.scrollBy({ left: direction * 340, behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const handleInspect = (preset: TilePreset) => {
    inspectInStudio(preset.id, preset.defaultFinish, preset.defaultSize);
    scrollToSection('#studio');
  };

  return (
    <section
      id="collections"
      ref={sectionRef}
      className="relative bg-porcelain py-20 text-ink-dark sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10">
        {/* Header */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p data-reveal="eyebrow" className="eyebrow text-cobalt">
              Curated Surface Range
            </p>
            <div className="split-line-mask mt-3">
              <h2 data-reveal="heading" className="display-section text-ink-dark">
                Tile Collections
              </h2>
            </div>
            <div
              data-reveal="rule"
              className="mt-4 h-px w-28 bg-gradient-to-r from-cobalt via-champagne to-transparent"
            />
            <p data-reveal="body" className="mt-4 text-base leading-relaxed text-ink-muted">
              Architectural porcelain styles rendered directly from our 3D studio engine. Select
              any surface to inspect glazes, edge profile, and 3×3 grout layout in real time.
            </p>
          </div>

          {/* Filter Chips */}
          <div
            className="flex gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:justify-end lg:overflow-visible no-scrollbar"
            role="tablist"
            aria-label="Filter tile collections"
          >
            {COLLECTION_CATEGORIES.map((cat) => {
              const active = cat.id === activeCategory;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleFilterChange(cat.id)}
                  className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-full border px-4 text-xs font-semibold tracking-wide transition ${
                    active
                      ? 'border-obsidian bg-obsidian text-porcelain'
                      : 'border-porcelain-line bg-white/80 text-ink-muted hover:border-cobalt hover:text-ink-dark'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Responsive Grid: 1 -> 2 -> 3 -> 4 */}
        <div
          ref={gridRef}
          className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
        >
          {filtered.map((preset) => {
            const poster = posterMap?.[`${preset.id}-slab`];
            return (
              <div key={preset.id} data-flip-card>
                <SpotlightCard
                  enableTilt
                  className="group flex h-full flex-col rounded-2xl border border-porcelain-line bg-white shadow-sm transition-shadow duration-300 hover:shadow-xl"
                >
                  {/* Visual Preview */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-obsidian">
                    {poster ? (
                      <img
                        src={poster}
                        alt={`3D visualization of ${preset.name}`}
                        width={800}
                        height={600}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                      />
                    ) : (
                      <div
                        className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                        style={{
                          background: `radial-gradient(circle at 25% 20%, ${preset.baseHex} 0%, ${preset.accentHex}70 52%, ${preset.bodyHex} 100%)`,
                        }}
                      />
                    )}
                    <span className="absolute top-3 left-3 rounded-full bg-obsidian/82 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-champagne-soft backdrop-blur-sm">
                      {preset.categoryLabel}
                    </span>
                    <span className="sr-only">3D visualization of D-Tile surface style</span>
                  </div>

                  {/* Body */}
                  <div className="relative z-10 flex flex-1 flex-col p-5">
                    <h3 className="display-card text-ink-dark">{preset.name}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                      {preset.description}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {preset.recommendedSizes.map((sid) => (
                        <span
                          key={sid}
                          className="rounded-md border border-porcelain-line bg-porcelain px-2 py-0.5 font-mono text-[10px] text-ink-dark"
                        >
                          {SIZE_SPECS[sid].widthMm}×{SIZE_SPECS[sid].heightMm}
                        </span>
                      ))}
                      <span className="rounded-md border border-champagne/45 bg-champagne/10 px-2 py-0.5 font-mono text-[10px] text-ink-dark">
                        {FINISH_SPECS[preset.defaultFinish].shortLabel}
                      </span>
                    </div>

                    <div className="mt-5 border-t border-porcelain-line pt-4">
                      <button
                        type="button"
                        onClick={() => handleInspect(preset)}
                        className="inline-flex min-h-[44px] w-full items-center justify-between rounded-xl border border-obsidian/15 bg-porcelain px-4 text-xs font-semibold tracking-wide text-ink-dark transition hover:border-cobalt hover:bg-cobalt hover:text-white"
                      >
                        <span>Inspect in 3D</span>
                        <ArrowUpRight
                          className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>
                </SpotlightCard>
              </div>
            );
          })}
        </div>

        {/* Horizontal Quick-Browse Strip (Inertia Drag Desktop / Native Scroll-Snap Touch) */}
        <div className="mt-14 border-t border-porcelain-line pt-8">
          <div className="mb-4 flex items-center justify-between gap-4">
            <p className="eyebrow text-[11px] text-ink-muted">Quick Surface Strip</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollStripBy(-1)}
                aria-label="Scroll surfaces left"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-porcelain-line bg-white text-ink-dark transition hover:border-cobalt hover:text-cobalt"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollStripBy(1)}
                aria-label="Scroll surfaces right"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-porcelain-line bg-white text-ink-dark transition hover:border-cobalt hover:text-cobalt"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            ref={stripViewportRef}
            className="overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar"
          >
            <div ref={stripTrackRef} className="flex w-max gap-4">
              {TILE_PRESETS.map((preset) => (
                <button
                  key={`strip-${preset.id}`}
                  type="button"
                  onClick={() => handleInspect(preset)}
                  className="flex min-h-[68px] w-[260px] shrink-0 snap-start items-center gap-3.5 rounded-2xl border border-porcelain-line bg-white p-3 text-left transition hover:border-champagne hover:shadow-md"
                >
                  <span
                    className="h-12 w-12 shrink-0 rounded-xl border border-black/10"
                    style={{
                      background: `linear-gradient(145deg, ${preset.baseHex} 20%, ${preset.accentHex} 100%)`,
                    }}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink-dark">
                      {preset.shortName}
                    </span>
                    <span className="block truncate text-xs text-ink-muted">
                      {FINISH_SPECS[preset.defaultFinish].shortLabel} •{' '}
                      {SIZE_SPECS[preset.defaultSize].widthMm}×
                      {SIZE_SPECS[preset.defaultSize].heightMm} mm
                    </span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-cobalt" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
            3D visualizations of D-Tile surface styles
          </p>
        </div>
      </div>
    </section>
  );
}
