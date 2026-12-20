import { useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { Layers, MoveHorizontal, Sparkles } from 'lucide-react';
import { COMPARATOR_ASSETS } from '../assets/lookbookAssets';
import { useReveal } from '../motion/useReveal';
import { useStudioStore } from '../store/useStudioStore';
import { clamp } from '../motion/tokens';

interface AnatomyLayer {
  index: string;
  name: string;
  tagline: string;
  description: string;
  topStyle: string;
  edgeColor: string;
}

const ANATOMY_LAYERS: readonly AnatomyLayer[] = [
  {
    index: '01',
    name: 'Glaze & Sheen Seal',
    tagline: 'High-Gloss • Satin • Matte • R11',
    description:
      'Fired vitreous top glaze calibrated for stain resistance, depth of clarity, or tactile slip grip.',
    topStyle: 'linear-gradient(135deg, rgba(255,255,255,0.92) 0%, rgba(200,169,106,0.42) 48%, rgba(29,181,232,0.22) 100%)',
    edgeColor: '#DFD0AE',
  },
  {
    index: '02',
    name: 'High-Definition Mineral Print',
    tagline: 'Natural Vein & Aggregate Detail',
    description:
      'Multi-layered marble veining, sedimentary stone strata, or terrazzo chip aesthetics rendered cleanly edge to edge.',
    topStyle: 'linear-gradient(135deg, #EFECE6 0%, #BEB8AE 45%, #8D8981 100%)',
    edgeColor: '#B8B0A3',
  },
  {
    index: '03',
    name: 'Dense Vitrified Porcelain Body',
    tagline: 'Low Water Absorption (< 0.5%)',
    description:
      'Compact 9–12 mm kiln-fired vitrified core engineered for high footfall, bathrooms, lobbies, and outdoor terraces.',
    topStyle: 'linear-gradient(135deg, #D2CAC0 0%, #ABA296 100%)',
    edgeColor: '#91877B',
  },
  {
    index: '04',
    name: 'Rectified Calibration & Grip Back',
    tagline: 'Precision Micro-Bevel Edge',
    description:
      'Machined 90° rectified edges enabling tight minimal grout joints alongside a ribbed adhesive anchor profile.',
    topStyle: 'linear-gradient(135deg, #353841 0%, #1C1F26 100%)',
    edgeColor: '#2B2F39',
  },
];

/**
 * Section A ("Material Alchemy & Anatomy"):
 * 1) Interactive pixel-aligned Before/After Finish & Lighting Curtain Comparator
 * 2) Animated 3D isometric exploded 4-layer porcelain cross-section stack
 */
export function MaterialAlchemySection() {
  const sectionRef = useRef<HTMLElement>(null);
  const compRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const [splitPct, setSplitPct] = useState(52);
  const [activeLayer, setActiveLayer] = useState(0);
  const [exploded, setExploded] = useState(false);

  const reducedMotion = useStudioStore((s) => s.reducedMotion);
  useReveal(sectionRef);

  // Auto-animate the 3D cross-section explosion and initial curtain glide on scroll enter
  useGSAP(
    () => {
      const root = sectionRef.current;
      if (!root || reducedMotion) {
        setExploded(true);
        return;
      }

      const st = ScrollTrigger.create({
        trigger: root,
        start: 'top 62%',
        once: true,
        onEnter: () => {
          setExploded(true);
          const obj = { p: 24 };
          gsap.to(obj, {
            p: 52,
            duration: 1.2,
            ease: 'power3.out',
            onUpdate: () => setSplitPct(Math.round(obj.p * 10) / 10),
          });
        },
      });

      return () => st.kill();
    },
    { scope: sectionRef, dependencies: [reducedMotion] },
  );

  const updateSplitFromClientX = (clientX: number) => {
    const el = compRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = clamp(((clientX - rect.left) / Math.max(1, rect.width)) * 100, 6, 94);
    setSplitPct(Math.round(pct * 10) / 10);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    updateSplitFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateSplitFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const handleSliderKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setSplitPct((v) => clamp(v - 5, 6, 94));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setSplitPct((v) => clamp(v + 5, 6, 94));
    }
  };

  const day = COMPARATOR_ASSETS.daylight;
  const dusk = COMPARATOR_ASSETS.twilight;
  const currentLayer = ANATOMY_LAYERS[activeLayer] ?? ANATOMY_LAYERS[0]!;

  return (
    <section
      id="anatomy"
      ref={sectionRef}
      className="relative overflow-hidden bg-porcelain py-20 text-ink-dark sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10">
        {/* Heading */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p data-reveal="eyebrow" className="eyebrow text-cobalt">
              Material Engineering &amp; Light Response
            </p>
            <div className="split-line-mask mt-3">
              <h2 data-reveal="heading" className="display-section text-ink-dark">
                Inside Every Vitrified Slab
              </h2>
            </div>
            <div
              data-reveal="rule"
              className="mt-4 h-px w-28 bg-gradient-to-r from-cobalt via-champagne to-transparent"
            />
            <p data-reveal="body" className="mt-4 text-base leading-relaxed text-ink-muted">
              Drag the curtain to inspect how glazed surfaces respond from sunlit morning to cool
              architectural twilight, then explore the four engineered porcelain layers below.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start lg:self-end">
            <button
              type="button"
              onClick={() => setSplitPct(22)}
              className="min-h-[44px] rounded-full border border-porcelain-line bg-white px-4 font-mono text-xs text-ink-dark transition hover:border-cobalt"
            >
              Twilight Bias
            </button>
            <button
              type="button"
              onClick={() => setSplitPct(50)}
              className="min-h-[44px] rounded-full border border-obsidian bg-obsidian px-4 font-mono text-xs text-porcelain transition hover:bg-cobalt hover:border-cobalt"
            >
              50 / 50 Split
            </button>
            <button
              type="button"
              onClick={() => setSplitPct(82)}
              className="min-h-[44px] rounded-full border border-porcelain-line bg-white px-4 font-mono text-xs text-ink-dark transition hover:border-cobalt"
            >
              Daylight Bias
            </button>
          </div>
        </div>

        {/* Main Dual Showcase Grid */}
        <div className="mt-12 grid items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
          {/* LEFT: Interactive Drag-Curtain Comparator */}
          <div className="flex flex-col lg:col-span-7">
            <figure className="relative overflow-hidden rounded-3xl border border-porcelain-line bg-obsidian shadow-xl">
              <div
                ref={compRef}
                role="slider"
                tabIndex={0}
                aria-label="Drag or use arrow keys to compare warm daylight versus cool architectural twilight lighting"
                aria-valuemin={6}
                aria-valuemax={94}
                aria-valuenow={Math.round(splitPct)}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onKeyDown={handleSliderKeyDown}
                className="relative aspect-[16/10] w-full cursor-ew-resize select-none overflow-hidden touch-pan-y"
              >
                {/* Base Layer: Cool Slate Twilight Grade */}
                <picture>
                  <source type="image/avif" srcSet={dusk.avif1200} />
                  <source
                    type="image/webp"
                    srcSet={`${dusk.webp768} 768w, ${dusk.webp1200} 1280w`}
                    sizes="(max-width: 1023px) 100vw, 58vw"
                  />
                  <img
                    src={dusk.jpg1200}
                    alt="Illustrative architectural gallery salon under cool slate twilight grading"
                    width={dusk.width}
                    height={dusk.height}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                </picture>

                {/* Top Layer: Warm Sunlit Daylight Gloss clipped dynamically */}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{ clipPath: `inset(0 ${(100 - splitPct).toFixed(2)}% 0 0)` }}
                >
                  <picture>
                    <source type="image/avif" srcSet={day.avif1200} />
                    <source
                      type="image/webp"
                      srcSet={`${day.webp768} 768w, ${day.webp1200} 1280w`}
                      sizes="(max-width: 1023px) 100vw, 58vw"
                    />
                    <img
                      src={day.jpg1200}
                      alt="Illustrative architectural gallery salon under warm morning sunlight"
                      width={day.width}
                      height={day.height}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="h-full w-full object-cover"
                    />
                  </picture>
                </div>

                {/* Corner Labels */}
                <span className="pointer-events-none absolute top-4 left-4 rounded-full border border-white/25 bg-obsidian/75 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-champagne-soft backdrop-blur-md">
                  Warm Daylight Gloss
                </span>
                <span className="pointer-events-none absolute top-4 right-4 rounded-full border border-white/25 bg-obsidian/75 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-cerulean backdrop-blur-md">
                  Cool Twilight Tone
                </span>

                {/* Precision Champagne Divider & Handle */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 bottom-0 z-20 w-[2px] -translate-x-1/2 bg-gradient-to-b from-champagne-soft via-champagne to-cerulean shadow-[0_0_18px_rgba(200,169,106,0.75)]"
                  style={{ left: `${splitPct}%` }}
                >
                  <div className="absolute top-1/2 left-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-champagne bg-obsidian/90 text-champagne-soft shadow-2xl backdrop-blur-md">
                    <MoveHorizontal className="h-5 w-5" />
                  </div>
                </div>
              </div>

              <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-obsidian px-5 py-3 text-xs text-chalk-muted">
                <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-champagne-soft">
                  <Sparkles className="h-3.5 w-3.5 text-champagne" aria-hidden="true" />
                  Drag divider across the room
                </span>
                <span>Illustrative visualization — lighting response comparison</span>
              </figcaption>
            </figure>
          </div>

          {/* RIGHT: 3D Isometric Exploded Porcelain Anatomy Stack */}
          <div className="flex flex-col justify-between rounded-3xl border border-porcelain-line bg-white p-6 shadow-sm sm:p-8 lg:col-span-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow text-[10px] text-cobalt">4-Layer Cross-Section</p>
                <h3 className="display-card mt-1 text-ink-dark">Porcelain Body Anatomy</h3>
              </div>
              <button
                type="button"
                onClick={() => setExploded((prev) => !prev)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-porcelain-line bg-porcelain px-3.5 font-mono text-[11px] text-ink-dark transition hover:border-cobalt"
              >
                <Layers className="h-3.5 w-3.5 text-cobalt" aria-hidden="true" />
                {exploded ? 'Stack' : 'Explode'}
              </button>
            </div>

            {/* 3D Isometric Layer Visual */}
            <div
              className="relative my-6 flex h-[220px] items-center justify-center overflow-hidden rounded-2xl border border-porcelain-line bg-obsidian"
              style={{ perspective: '1000px' }}
            >
              <div
                className="relative h-28 w-44"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: 'rotateX(56deg) rotateZ(-32deg)',
                }}
              >
                {ANATOMY_LAYERS.map((layer, idx) => {
                  const selected = idx === activeLayer;
                  const gapPx = exploded ? (1.5 - idx) * 32 : (1.5 - idx) * 7;
                  const lift = selected && exploded ? 10 : 0;
                  return (
                    <button
                      key={layer.index}
                      type="button"
                      onClick={() => setActiveLayer(idx)}
                      aria-label={`Inspect layer ${layer.index}: ${layer.name}`}
                      className="absolute inset-0 rounded-lg border transition-all duration-500 ease-out focus-visible:outline-cerulean"
                      style={{
                        background: layer.topStyle,
                        borderColor: selected ? '#C8A96A' : 'rgba(255,255,255,0.22)',
                        boxShadow: selected
                          ? `0 18px 34px rgba(0,0,0,0.65), 0 4px 0 ${layer.edgeColor}, 0 0 0 2px #C8A96A`
                          : `0 10px 22px rgba(0,0,0,0.45), 0 4px 0 ${layer.edgeColor}`,
                        transform: `translateZ(${gapPx + lift}px) ${selected ? 'scale(1.04)' : 'scale(1)'}`,
                      }}
                    >
                      <span className="sr-only">{layer.name}</span>
                    </button>
                  );
                })}
              </div>
              <span className="pointer-events-none absolute right-3 bottom-3 font-mono text-[10px] uppercase tracking-[0.14em] text-champagne-soft">
                Click any layer
              </span>
            </div>

            {/* Interactive Layer Selector & Details */}
            <div className="grid grid-cols-4 gap-1.5" role="tablist" aria-label="Select tile layer">
              {ANATOMY_LAYERS.map((layer, idx) => (
                <button
                  key={layer.index}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeLayer}
                  onClick={() => {
                    setActiveLayer(idx);
                    setExploded(true);
                  }}
                  className={`min-h-[42px] rounded-xl font-mono text-xs transition ${
                    idx === activeLayer
                      ? 'bg-obsidian text-champagne-soft'
                      : 'border border-porcelain-line bg-porcelain text-ink-muted hover:text-ink-dark'
                  }`}
                >
                  {layer.index}
                </button>
              ))}
            </div>

            <div className="mt-4 rounded-2xl border border-porcelain-line bg-porcelain p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-cobalt">
                Layer {currentLayer.index} — {currentLayer.tagline}
              </p>
              <h4 className="mt-1 font-display text-2xl font-medium text-ink-dark">
                {currentLayer.name}
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                {currentLayer.description}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
