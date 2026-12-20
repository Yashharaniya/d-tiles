import { Suspense, lazy, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowDownRight, MessageCircle } from 'lucide-react';
import { siteConfig, buildWhatsAppUrl } from '../config/siteConfig';
import { type TilePresetId } from '../data/catalog';
import { useStudioStore } from '../store/useStudioStore';
import { MOTION_DURATIONS, MOTION_EASES, MOTION_STAGGER, getMotionScale, scaleDuration } from '../motion/tokens';
import { scrollToSection } from '../motion/useLenisGsap';
import { MagneticButton } from './MagneticButton';
import { CanvasPosterFallback } from './CanvasPosterFallback';

const HeroCanvas = lazy(() => import('../three/HeroCanvas'));

interface HeroSectionProps {
  heroPosterSrc?: string;
}

export function HeroSection({ heroPosterSrc }: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const gpuTier = useStudioStore((s) => s.gpuTier);
  const reducedMotion = useStudioStore((s) => s.reducedMotion);
  const inspectInStudio = useStudioStore((s) => s.inspectInStudio);
  const setHeroScrollProgress = useStudioStore((s) => s.setHeroScrollProgress);

  const handleSelectSlab = (presetId: TilePresetId) => {
    inspectInStudio(presetId);
    scrollToSection('#studio', MOTION_DURATIONS.anchorScroll);
  };

  useGSAP(
    () => {
      const root = sectionRef.current;
      const heading = headingRef.current;
      if (!root) return;

      const scale = getMotionScale(gpuTier, reducedMotion);
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (scale === 0) return;

        // SplitText line-by-line mask reveal (screen-reader safe aria: "auto")
        let split: SplitText | null = null;
        try {
          if (heading) {
            split = SplitText.create(heading, {
              type: 'lines',
              mask: 'lines',
              aria: 'auto',
            });
            gsap.from(split.lines, {
              yPercent: 108,
              duration: scaleDuration(MOTION_DURATIONS.hero * 0.72, scale),
              stagger: MOTION_STAGGER.lines,
              ease: MOTION_EASES.slabSettleName,
              delay: 0.08,
              clearProps: 'transform',
            });
          }
        } catch {
          if (heading) {
            gsap.from(heading, {
              y: 28,
              duration: scaleDuration(MOTION_DURATIONS.reveal, scale),
              ease: MOTION_EASES.slabSettleName,
            });
          }
        }

        // Spec numeric counter for verified value ("4 Surface Finishes")
        if (counterRef.current) {
          const obj = { val: 1 };
          gsap.to(obj, {
            val: 4,
            duration: scaleDuration(0.95, scale),
            delay: 0.3,
            ease: 'power2.out',
            snap: { val: 1 },
            onUpdate: () => {
              if (counterRef.current) {
                counterRef.current.textContent = String(Math.round(obj.val));
              }
            },
          });
        }

        // Hero secondary text stagger (never delay H1 behind opacity: 0)
        gsap.from(root.querySelectorAll('[data-hero-stagger]'), {
          y: 18,
          opacity: 0,
          duration: scaleDuration(MOTION_DURATIONS.reveal * 0.85, scale),
          stagger: 0.08,
          delay: 0.14,
          ease: MOTION_EASES.slabSettleName,
          clearProps: 'transform,opacity',
        });

        // Scroll exit coupling (unpinned so visitors enter the pinned Signature Slider smoothly)
        const trigger = ScrollTrigger.create({
          trigger: root,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.6,
          onUpdate: (self) => setHeroScrollProgress(self.progress),
        });

        return () => {
          trigger.kill();
          split?.revert();
        };
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [gpuTier, reducedMotion] },
  );

  // Ensure ScrollTrigger refreshes cleanly when lazy 3D hero hydrates
  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        ScrollTrigger.refresh();
      } catch {
        // Ignore in test environments
      }
    }, 600);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative flex min-h-screen min-h-[100svh] items-center overflow-hidden bg-obsidian pt-[84px] pb-10 lg:pt-[92px] lg:pb-12"
    >
      {/* Film grain overlay on dark hero */}
      {!reducedMotion && gpuTier >= 2 && <div className="film-grain" aria-hidden="true" />}

      {/* Subtle architectural radial lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_72%_42%,rgba(10,77,161,0.20),transparent_55%),radial-gradient(ellipse_at_15%_82%,rgba(200,169,106,0.10),transparent_48%)]"
      />

      <div className="relative z-10 mx-auto grid w-full max-w-[1600px] items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-10">
        {/* Copy Column */}
        <div className="flex flex-col lg:col-span-6">
          <div
            data-hero-stagger
            className="mb-5 inline-flex w-fit items-center gap-3 rounded-full border border-champagne/30 bg-obsidian-elevated/80 px-4 py-1.5 backdrop-blur-sm"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-cerulean" aria-hidden="true" />
            <span className="eyebrow text-champagne-soft">{siteConfig.tagline}</span>
          </div>

          <h1 ref={headingRef} className="display-hero text-chalk">
            Architectural Surfaces Built for Enduring Spaces
          </h1>

          <p
            data-hero-stagger
            className="mt-5 max-w-[54ch] text-base leading-relaxed text-chalk-muted sm:text-lg"
          >
            {siteConfig.businessScope} from Morbi, Gujarat. Inspect beveled porcelain slabs,
            switch real-time glazes, and compare architectural formats before visiting our showroom.
          </p>

          <div
            data-hero-stagger
            className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center"
          >
            <MagneticButton
              href="#studio"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('#studio');
              }}
              wipeColorClass="bg-cerulean/30"
              className="inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-cobalt px-7 text-sm font-semibold tracking-wide text-white shadow-lg shadow-cobalt/25 transition hover:bg-cobalt-light sm:w-auto"
            >
              <span>Explore 3D Studio</span>
              <ArrowDownRight className="h-4 w-4 text-cerulean" aria-hidden="true" />
            </MagneticButton>

            <MagneticButton
              href={buildWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              wipeColorClass="bg-champagne/20"
              className="inline-flex min-h-[52px] w-full items-center justify-center rounded-full border border-champagne/55 bg-transparent px-7 text-sm font-semibold tracking-wide text-champagne-soft transition hover:border-champagne sm:w-auto"
            >
              <MessageCircle className="h-4 w-4 text-champagne" aria-hidden="true" />
              <span>WhatsApp Catalogue</span>
            </MagneticButton>
          </div>

          {/* Verified Spec Bar */}
          <dl
            data-hero-stagger
            className="mt-10 grid grid-cols-2 gap-4 border-t border-white/12 pt-6 sm:grid-cols-3 sm:gap-6"
          >
            {siteConfig.heroSpecs.map((spec, idx) => (
              <div key={spec.label} className={idx === 2 ? 'col-span-2 sm:col-span-1' : ''}>
                <dt className="tabular-nums-mono text-lg font-semibold text-champagne-soft sm:text-xl">
                  {spec.numericTarget ? (
                    <span ref={counterRef}>{spec.value}</span>
                  ) : (
                    spec.value
                  )}
                </dt>
                <dd className="mt-1 text-xs uppercase tracking-[0.12em] text-chalk-muted">
                  {spec.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Interactive 3D Hero Canvas Column */}
        <div className="lg:col-span-6">
          <div className="relative mx-auto aspect-[4/5] w-full max-w-[520px] sm:aspect-[5/4] sm:max-w-[640px] lg:aspect-[5/4] lg:max-w-none xl:h-[min(74svh,680px)] xl:aspect-auto">
            <Suspense fallback={<CanvasPosterFallback presetId="statuario" posterSrc={heroPosterSrc} />}>
              <HeroCanvas onSelectSlab={handleSelectSlab} posterSrc={heroPosterSrc} />
            </Suspense>
            <p className="mt-3 text-center font-mono text-[11px] uppercase tracking-[0.16em] text-chalk-muted lg:text-left">
              3D surface visualization — click any slab to inspect in studio
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
