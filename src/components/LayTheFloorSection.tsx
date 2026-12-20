import { Suspense, lazy, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useStudioStore } from '../store/useStudioStore';
import { CanvasPosterFallback } from './CanvasPosterFallback';

const LayTheFloorCanvas = lazy(() => import('../three/LayTheFloorCanvas'));

const BEATS = [
  {
    index: '01',
    title: 'Measure.',
    copy: 'Precision-rectified edges keep large-format joints tight and continuous across open plans.',
  },
  {
    index: '02',
    title: 'Lay.',
    copy: 'Dense vitrified porcelain lowers down slab by slab for seamless rhythm from wall to wall.',
  },
  {
    index: '03',
    title: 'Finish.',
    copy: 'Select High-Gloss, Satin, Matte, or R11 Carving finishes tuned to light and traffic.',
  },
] as const;

/**
 * Single additional pinned scroll moment (Section 5.5.2):
 * Tiles cascade down diagonally into a 5x5 desktop / 3x3 mobile floor grid.
 * Mobile / Tier <= 1 unpins gracefully and plays smoothly on scroll enter.
 */
export function LayTheFloorSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeBeat, setActiveBeat] = useState(0);
  const gpuTier = useStudioStore((s) => s.gpuTier);
  const reducedMotion = useStudioStore((s) => s.reducedMotion);
  const setFloorScrollProgress = useStudioStore((s) => s.setFloorScrollProgress);
  const selectedPreset = useStudioStore((s) => s.selectedPreset);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 1023px)').matches : false,
  );

  useGSAP(
    () => {
      const root = sectionRef.current;
      if (!root) return;

      const mobileQuery = window.matchMedia('(max-width: 1023px)');
      setIsMobile(mobileQuery.matches);

      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: reduce)', () => {
        setFloorScrollProgress(1);
        setActiveBeat(2);
        return () => {};
      });

      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        if (gpuTier <= 1) {
          const t = ScrollTrigger.create({
            trigger: root,
            start: 'top 75%',
            once: true,
            onEnter: () => {
              const obj = { p: 0 };
              gsap.to(obj, {
                p: 1,
                duration: 2.2,
                ease: 'power2.out',
                onUpdate: () => {
                  setFloorScrollProgress(obj.p);
                  setActiveBeat(obj.p < 0.33 ? 0 : obj.p < 0.7 ? 1 : 2);
                },
              });
            },
          });
          return () => t.kill();
        }

        const t = ScrollTrigger.create({
          trigger: root,
          start: 'top 78%',
          end: 'bottom 25%',
          scrub: 0.8,
          onUpdate: (self) => {
            setFloorScrollProgress(self.progress);
            setActiveBeat(self.progress < 0.34 ? 0 : self.progress < 0.72 ? 1 : 2);
          },
        });
        return () => t.kill();
      });

      mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
        const t = ScrollTrigger.create({
          trigger: root,
          start: 'top 78%',
          once: true,
          onEnter: () => {
            const obj = { p: 0 };
            gsap.to(obj, {
              p: 1,
              duration: 2.0,
              ease: 'power2.out',
              onUpdate: () => {
                setFloorScrollProgress(obj.p);
                setActiveBeat(obj.p < 0.33 ? 0 : obj.p < 0.7 ? 1 : 2);
              },
            });
          },
        });
        return () => t.kill();
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [gpuTier, reducedMotion] },
  );

  const beat = BEATS[activeBeat] ?? BEATS[0]!;

  return (
    <section
      ref={sectionRef}
      aria-label="Lay the Floor installation sequence"
      className="relative flex min-h-[78svh] items-center overflow-hidden bg-obsidian py-16 lg:min-h-[100svh] lg:py-20"
    >
      {!reducedMotion && gpuTier >= 2 && <div className="film-grain" aria-hidden="true" />}

      <div className="relative z-10 mx-auto grid w-full max-w-[1600px] items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-10">
        <div className="lg:col-span-4">
          <p className="eyebrow text-champagne">Installation Sequence</p>
          <div className="mt-4 h-px w-24 bg-gradient-to-r from-champagne to-transparent" />

          <div className="mt-6 min-h-[168px]">
            <span className="tabular-nums-mono text-xs tracking-[0.22em] text-cerulean">
              {beat.index} / 03
            </span>
            <h2 className="display-section mt-2 text-chalk transition-all duration-300">
              {beat.title}
            </h2>
            <p className="mt-4 max-w-[40ch] text-base leading-relaxed text-chalk-muted">
              {beat.copy}
            </p>
          </div>

          <div className="mt-6 flex items-center gap-2" role="tablist" aria-label="Sequence stages">
            {BEATS.map((item, idx) => (
              <button
                key={item.index}
                type="button"
                role="tab"
                aria-selected={idx === activeBeat}
                onClick={() => {
                  setActiveBeat(idx);
                  setFloorScrollProgress(idx === 0 ? 0.18 : idx === 1 ? 0.56 : 0.98);
                }}
                className={`min-h-[44px] rounded-full px-4 text-xs font-mono uppercase tracking-[0.14em] transition ${
                  idx === activeBeat
                    ? 'bg-champagne text-obsidian'
                    : 'border border-white/15 bg-obsidian-elevated text-chalk-muted hover:border-champagne/50'
                }`}
              >
                {item.title.replace('.', '')}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-8">
          <div className="aspect-[16/10] w-full sm:aspect-[16/9] lg:h-[min(68svh,600px)] lg:aspect-auto">
            <Suspense fallback={<CanvasPosterFallback presetId={selectedPreset} />}>
              <LayTheFloorCanvas gridDim={isMobile ? 3 : 5} />
            </Suspense>
          </div>
          <p className="mt-3 text-right font-mono text-[11px] uppercase tracking-[0.14em] text-chalk-muted">
            {isMobile ? '3×3' : '5×5'} interactive porcelain sequence — scrolls into place
          </p>
        </div>
      </div>
    </section>
  );
}
