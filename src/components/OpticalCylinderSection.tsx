import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Expand,
  Minimize2,
  Sparkles,
} from 'lucide-react';
import { ATELIER_LENS_SLIDES, type AtelierLensSlide } from '../data/atelierSlides';
import { useStudioStore } from '../store/useStudioStore';
import { scrollToSection } from '../motion/useLenisGsap';
import { WebGLErrorBoundary } from '../three/WebGLErrorBoundary';
import {
  type OpticalCylinderHandle,
  type OpticalMode,
} from '../three/OpticalCylinderCanvas';

const OpticalCylinderCanvas = lazy(() => import('../three/OpticalCylinderCanvas'));

function SplitHeadline({ text, reduced }: { text: string; reduced: boolean }) {
  const [entered, setEntered] = useState(reduced);

  useEffect(() => {
    if (reduced) {
      setEntered(true);
      return;
    }
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setEntered(true)));
    return () => cancelAnimationFrame(id);
  }, [reduced]);

  const words = text.split(' ');
  let charCursor = 0;

  return (
    <span className="block overflow-hidden pb-1">
      {words.map((word, wIdx) => {
        const startOffset = charCursor;
        charCursor += word.length + 1;
        return (
          <span key={`${word}-${wIdx}`} className="mr-[0.22em] inline-block whitespace-nowrap last:mr-0">
            {word.split('').map((ch, cIdx) => (
              <span
                key={cIdx}
                className={`inline-block ${
                  reduced
                    ? 'opacity-100'
                    : 'transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]'
                }`}
                style={
                  reduced
                    ? undefined
                    : {
                        transform: entered ? 'translate3d(0,0,0) rotate(0deg)' : 'translate3d(0,105%,0) rotate(5deg)',
                        opacity: entered ? 1 : 0,
                        transitionDelay: `${60 + (startOffset + cIdx) * 22}ms`,
                      }
                }
              >
                {ch}
              </span>
            ))}
          </span>
        );
      })}
    </span>
  );
}

function pad2(num: number): string {
  return num < 10 ? `0${num}` : String(num);
}

function StaticFallbackStage({ slide }: { slide: AtelierLensSlide }) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-obsidian px-4 pb-44 pt-10 sm:pb-32">
      <div className="relative aspect-[4/5] w-[min(62vw,320px)] overflow-hidden rounded-2xl border border-champagne/40 shadow-2xl">
        <img
          src={slide.imageSrc}
          alt={slide.imageAlt}
          className="h-full w-full object-cover"
        />
      </div>
    </div>
  );
}

export function OpticalCylinderSection() {
  const engineRef = useRef<OpticalCylinderHandle>(null);
  const reducedMotion = useStudioStore((s) => s.reducedMotion);
  const inspectInStudio = useStudioStore((s) => s.inspectInStudio);

  const [activeIdx, setActiveIdx] = useState(0);
  const [focused, setFocused] = useState(false);
  const [mode, setMode] = useState<OpticalMode>('hybrid');
  const [webglUnsupported, setWebglUnsupported] = useState(false);

  const slides = ATELIER_LENS_SLIDES;
  const activeSlide = slides[activeIdx] ?? slides[0]!;
  const total = slides.length;

  const handlePrev = useCallback(() => {
    if (webglUnsupported) {
      setActiveIdx((prev) => (prev - 1 + total) % total);
      return;
    }
    engineRef.current?.previous();
  }, [total, webglUnsupported]);

  const handleNext = useCallback(() => {
    if (webglUnsupported) {
      setActiveIdx((prev) => (prev + 1) % total);
      return;
    }
    engineRef.current?.next();
  }, [total, webglUnsupported]);

  const handleJump = useCallback(
    (idx: number) => {
      if (webglUnsupported) {
        setActiveIdx(idx);
        return;
      }
      engineRef.current?.jumpTo(idx);
    },
    [webglUnsupported],
  );

  useEffect(() => {
    if (!focused) return;
    const onGlobalEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        engineRef.current?.closeFocus();
      }
    };
    window.addEventListener('keydown', onGlobalEsc);
    return () => window.removeEventListener('keydown', onGlobalEsc);
  }, [focused]);

  const handleStageKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrev();
    } else if (e.key === 'Enter' && !webglUnsupported) {
      e.preventDefault();
      engineRef.current?.toggleFocus();
    } else if (e.key === 'Escape' && focused) {
      e.preventDefault();
      engineRef.current?.closeFocus();
    }
  };

  const handleOpenInStudio = () => {
    inspectInStudio(activeSlide.presetId, activeSlide.finishId, activeSlide.sizeId);
    scrollToSection('#studio');
  };

  return (
    <section
      id="atelier"
      aria-labelledby="atelier-heading"
      className="relative overflow-hidden border-y border-obsidian-line bg-obsidian py-6 text-chalk sm:py-8"
    >
      {/* Atmospheric section intro & mode switcher */}
      <div className="mx-auto mb-4 max-w-[1600px] px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.22em] text-cerulean uppercase">
              <Sparkles className="h-3.5 w-3.5 text-champagne" aria-hidden="true" />
              Two-Pass WebGL • Curved Cylinder + Chromatic Liquid Glass
            </p>
            <h2
              id="atelier-heading"
              className="display-section mt-2 font-display text-chalk"
            >
              Optical Cylinder Atelier
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-chalk-muted">
              Eight architectural porcelain slabs orbit across a curved cylindrical field behind a
              16-sample spectral liquid-glass lens. Drag with momentum, click a centered slab to
              inspect, or switch optical shaders live.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="radiogroup"
              aria-label="Optical shader mode"
              className="inline-flex rounded-full border border-obsidian-line bg-obsidian-elevated p-1"
            >
              <button
                type="button"
                role="radio"
                aria-checked={mode === 'hybrid'}
                onClick={() => setMode('hybrid')}
                className={`min-h-[44px] rounded-full px-4 py-2 text-xs font-semibold transition ${
                  mode === 'hybrid'
                    ? 'bg-cobalt text-white shadow-sm'
                    : 'text-chalk-muted hover:text-chalk'
                }`}
              >
                Liquid Glass + Cylinder
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={mode === 'cylinder'}
                onClick={() => setMode('cylinder')}
                className={`min-h-[44px] rounded-full px-4 py-2 text-xs font-semibold transition ${
                  mode === 'cylinder'
                    ? 'bg-cobalt text-white shadow-sm'
                    : 'text-chalk-muted hover:text-chalk'
                }`}
              >
                Pure 3D Cylinder
              </button>
            </div>

            {!webglUnsupported && (
              <button
                type="button"
                aria-pressed={focused}
                onClick={() => engineRef.current?.toggleFocus()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-champagne/45 bg-obsidian-elevated px-4 py-2 text-xs font-semibold text-champagne-soft transition hover:border-champagne hover:text-chalk"
              >
                {focused ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Close Focus
                  </>
                ) : (
                  <>
                    <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                    Optical Focus
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main WebGL Two-Pass Interactive Stage */}
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="Optical Cylinder Surface Showcase"
        tabIndex={0}
        onKeyDown={handleStageKeyDown}
        className="relative mx-auto h-[clamp(470px,59svh,540px)] w-full max-w-[1920px] overflow-hidden border-y border-obsidian-line bg-obsidian outline-none focus-visible:ring-2 focus-visible:ring-cerulean"
      >
        <p className="sr-only" aria-live="polite">
          {activeSlide.title}, {pad2(activeIdx + 1)} of {pad2(total)}
          {focused ? ', focused optical inspection' : ''}
        </p>

        {/* Radial studio spotlight referencing design system tokens */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background:
              'radial-gradient(56% 48% at 50% 44%, color-mix(in srgb, var(--color-cerulean) 9%, transparent), color-mix(in srgb, var(--color-champagne) 5%, transparent) 45%, transparent 74%)',
          }}
        />

        {webglUnsupported ? (
          <StaticFallbackStage slide={activeSlide} />
        ) : (
          <WebGLErrorBoundary fallback={<StaticFallbackStage slide={activeSlide} />}>
            <Suspense fallback={<StaticFallbackStage slide={activeSlide} />}>
              <OpticalCylinderCanvas
                ref={engineRef}
                slides={slides}
                mode={mode}
                reducedMotion={reducedMotion}
                onActiveChange={setActiveIdx}
                onFocusChange={setFocused}
                onWebGLUnsupported={() => setWebglUnsupported(true)}
              />
            </Suspense>
          </WebGLErrorBoundary>
        )}

        {/* Top hairline optical telemetry bar */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between px-4 py-4 sm:px-8 lg:px-12">
          <span className="font-mono text-xs tracking-[0.18em] text-chalk-muted">
            {mode === 'hybrid' ? '16-Sample Dispersion • Active' : 'Cylindrical Bend 0.72 • Active'}
          </span>

          {focused ? (
            <button
              type="button"
              onClick={() => engineRef.current?.closeFocus()}
              aria-label="Exit focused surface view"
              className="pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-full border border-champagne/50 bg-obsidian/85 px-4 py-2 font-mono text-xs tracking-wider text-champagne-soft backdrop-blur-md transition hover:border-champagne hover:text-chalk"
            >
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              Close · Esc
            </button>
          ) : (
            <span className="hidden font-mono text-xs tracking-[0.18em] text-chalk-muted sm:inline">
              Drag • Click Slab to Focus
            </span>
          )}
        </div>

        {/* Contrast gradient scrim protecting editorial HUD over full-bleed cards */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-56 bg-gradient-to-t from-obsidian via-obsidian/85 to-transparent sm:h-48"
        />

        {/* Editorial split-character copy + Optical Dock */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col justify-between gap-4 px-4 pb-5 sm:flex-row sm:items-end sm:px-8 sm:pr-20 sm:pb-6 lg:px-12 lg:pr-24">
          <div className="max-w-xl">
            <p className="font-mono text-xs tracking-[0.2em] text-champagne-soft">
              {activeSlide.kicker}
            </p>
            <h3 className="display-section mt-1.5 font-display text-chalk">
              <SplitHeadline
                key={activeSlide.id}
                text={activeSlide.title}
                reduced={reducedMotion}
              />
            </h3>
            <p className="mt-2.5 max-w-md text-xs leading-relaxed text-chalk-muted sm:text-sm">
              {activeSlide.caption}
            </p>
            <p className="mt-2 font-mono text-xs tracking-[0.14em] text-chalk-muted/90">
              {activeSlide.formatLabel} · {activeSlide.finishLabel} · {activeSlide.visualizationNote}
            </p>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-3 sm:flex-col sm:items-end sm:gap-3.5">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs tracking-[0.18em] tabular-nums text-champagne-soft">
                {pad2(activeIdx + 1)}{' '}
                <span className="text-chalk-muted">/ {pad2(total)}</span>
              </span>
              <span
                aria-hidden="true"
                className="h-[2px] w-24 overflow-hidden rounded-full bg-obsidian-line sm:w-32"
              >
                <span
                  className="block h-full w-full origin-left bg-gradient-to-r from-champagne to-cerulean transition-transform duration-500 ease-out"
                  style={{ transform: `scaleX(${(activeIdx + 1) / total})` }}
                />
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous surface in optical cylinder"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-obsidian-elevated/80 text-chalk backdrop-blur-md transition hover:border-champagne hover:text-champagne-soft active:scale-95"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next surface in optical cylinder"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-obsidian-elevated/80 text-chalk backdrop-blur-md transition hover:border-champagne hover:text-champagne-soft active:scale-95"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleOpenInStudio}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-champagne/55 bg-cobalt px-4 py-2 text-xs font-semibold text-white transition hover:bg-cobalt-light"
              >
                Inspect in 3D Studio
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom quick-jump surface strip */}
      <div className="mx-auto mt-3 max-w-[1600px] px-4 sm:px-6 lg:px-10">
        <div
          role="tablist"
          aria-label="Jump to optical cylinder surface"
          className="flex flex-wrap items-center gap-2"
        >
          {slides.map((item, idx) => {
            const isSelected = idx === activeIdx;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleJump(idx)}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition ${
                  isSelected
                    ? 'border-champagne bg-cobalt/90 text-white'
                    : 'border-obsidian-line bg-obsidian-elevated text-chalk-muted hover:border-champagne/40 hover:text-chalk'
                }`}
              >
                <span className="font-mono text-xs opacity-75">{item.indexLabel}</span>
                <span>{item.title}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
