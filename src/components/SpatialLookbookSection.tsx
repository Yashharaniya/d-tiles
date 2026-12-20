import { useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { LOOKBOOK_SLIDES, type LookbookSlide } from '../assets/lookbookAssets';
import { useStudioStore } from '../store/useStudioStore';
import { scrollToSection } from '../motion/useLenisGsap';
import { useReveal } from '../motion/useReveal';

/**
 * Section B ("Spatial Lookbook"):
 * Desktop (>= 1024px): Sticky 250svh outer track scrubbing a smooth horizontal
 * panorama of 4 wide architectural spaces with differential kinetic backdrop typography.
 * Mobile / reduced-motion: Crisp native scroll-snap horizontal gallery with Prev/Next controls.
 */
export function SpatialLookbookSection() {
  const trackSectionRef = useRef<HTMLElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  const mobileScrollerRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);

  const [activeSlide, setActiveSlide] = useState(0);
  const reducedMotion = useStudioStore((s) => s.reducedMotion);
  const inspectInStudio = useStudioStore((s) => s.inspectInStudio);

  useReveal(trackSectionRef);

  useGSAP(
    () => {
      const root = trackSectionRef.current;
      const strip = stripRef.current;
      const words = wordsRef.current;
      if (!root || !strip) return;

      const mm = gsap.matchMedia();

      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        const getTravel = () => Math.max(0, strip.scrollWidth - window.innerWidth + 120);

        const tl = gsap.timeline();
        tl.to(
          strip,
          {
            x: () => -getTravel(),
            ease: 'none',
          },
          0,
        );

        if (words) {
          tl.to(
            words,
            {
              x: () => -(getTravel() * 0.45),
              ease: 'none',
            },
            0,
          );
        }

        const st = ScrollTrigger.create({
          trigger: root,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.65,
          invalidateOnRefresh: true,
          animation: tl,
          onUpdate: (self) => {
            setActiveSlide(Math.min(LOOKBOOK_SLIDES.length - 1, Math.floor(self.progress * 3.99)));
            if (fillRef.current) {
              fillRef.current.style.transform = `scaleX(${Math.max(0.15, self.progress).toFixed(4)})`;
            }
          },
        });

        return () => st.kill();
      });

      return () => mm.revert();
    },
    { scope: trackSectionRef, dependencies: [reducedMotion] },
  );

  const handlePairPreset = (slide: LookbookSlide) => {
    inspectInStudio(slide.pairedPreset);
    scrollToSection('#studio');
  };

  const scrollMobileBy = (dir: -1 | 1) => {
    const el = mobileScrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 360, behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  return (
    <section
      id="lookbook"
      ref={trackSectionRef}
      aria-label="Architectural Spatial Lookbook"
      className="relative bg-obsidian text-chalk lg:h-[250svh]"
      style={{ scrollMarginTop: '0px' }}
    >
      <div className="relative flex flex-col justify-center overflow-hidden py-20 lg:sticky lg:top-0 lg:h-[100svh] lg:py-0">
        {/* Background radial lighting */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_55%,rgba(200,169,106,0.10),transparent_65%),radial-gradient(ellipse_40%_40%_at_80%_20%,rgba(10,77,161,0.15),transparent_65%)]"
        />

        {/* Differential Parallax Oversized Typographic Backdrop (Desktop) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[18%] right-0 left-0 hidden overflow-hidden lg:block"
        >
          <div ref={wordsRef} className="flex w-max items-center gap-[32vw] px-[10vw]">
            {LOOKBOOK_SLIDES.map((s) => (
              <span
                key={`bg-${s.id}`}
                className="font-display text-[clamp(6rem,16vw,15rem)] leading-none font-medium tracking-[0.04em] whitespace-nowrap text-transparent uppercase select-none"
                style={{ WebkitTextStroke: '1px rgba(200, 169, 106, 0.14)' }}
              >
                {s.kineticWord}
              </span>
            ))}
          </div>
        </div>

        {/* Header Row */}
        <div className="relative z-10 mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p data-reveal="eyebrow" className="eyebrow text-champagne">
                Spatial Lookbook Panorama
              </p>
              <div className="split-line-mask mt-2">
                <h2 data-reveal="heading" className="display-section text-chalk">
                  Architecture in Full Scale
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-xs uppercase tracking-[0.18em] text-champagne-soft">
                0{activeSlide + 1} / 0{LOOKBOOK_SLIDES.length}
              </span>
              <div className="flex items-center gap-2 lg:hidden">
                <button
                  type="button"
                  onClick={() => scrollMobileBy(-1)}
                  aria-label="Scroll lookbook left"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-obsidian-elevated text-chalk"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollMobileBy(1)}
                  aria-label="Scroll lookbook right"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-obsidian-elevated text-chalk"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          <div className="mt-4 hidden h-px w-full overflow-hidden bg-white/10 lg:block">
            <div
              ref={fillRef}
              className="h-full w-full origin-left bg-gradient-to-r from-champagne to-cerulean"
              style={{ transform: 'scaleX(0.2)' }}
            />
          </div>
        </div>

        {/* Horizontal Panorama Track */}
        <div
          ref={mobileScrollerRef}
          className="relative z-10 mt-8 overflow-x-auto px-4 snap-x snap-mandatory no-scrollbar lg:mt-10 lg:overflow-visible lg:px-0"
        >
          <div
            ref={stripRef}
            className="flex w-max gap-6 lg:gap-10 lg:pl-[max(2.5rem,calc((100vw-1600px)/2+2.5rem))] lg:pr-[12vw]"
          >
            {LOOKBOOK_SLIDES.map((slide, idx) => (
              <article
                key={slide.id}
                className={`group flex w-[84vw] max-w-[440px] shrink-0 snap-start flex-col overflow-hidden rounded-3xl border border-white/12 bg-obsidian-elevated shadow-2xl sm:w-[70vw] sm:max-w-[540px] lg:w-[min(56vw,740px)] lg:max-w-none ${
                  idx % 2 === 1 ? 'lg:translate-y-4' : ''
                }`}
              >
                <figure className="relative overflow-hidden">
                  <div className="aspect-[16/9] w-full overflow-hidden bg-obsidian">
                    <picture>
                      <source type="image/avif" srcSet={slide.image.avif1200} />
                      <source
                        type="image/webp"
                        srcSet={`${slide.image.webp768} 768w, ${slide.image.webp1200} 1280w`}
                        sizes="(max-width: 767px) 85vw, (max-width: 1279px) 70vw, 56vw"
                      />
                      <img
                        src={slide.image.jpg1200}
                        alt={`Illustrative ${slide.title} architecture`}
                        width={slide.image.width}
                        height={slide.image.height}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                      />
                    </picture>
                  </div>
                  <span className="absolute top-4 left-4 rounded-full border border-champagne/40 bg-obsidian/78 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-champagne-soft backdrop-blur-md">
                    {slide.num} — {slide.spaceTag}
                  </span>
                  <figcaption className="border-b border-white/10 bg-obsidian/90 px-5 py-2 text-[11px] text-chalk-muted">
                    Illustrative visualization — not a D-Tile product photograph
                  </figcaption>
                </figure>

                <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:p-6">
                  <div>
                    <h3 className="display-card text-chalk">{slide.title}</h3>
                    <p className="mt-2 max-w-[54ch] text-sm leading-relaxed text-chalk-muted">
                      {slide.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-champagne-soft">
                      Studio Match: {slide.pairedLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => handlePairPreset(slide)}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-champagne/50 bg-cobalt px-5 text-xs font-semibold tracking-wide text-white transition hover:bg-cobalt-light"
                    >
                      <span>Pair in 3D Studio</span>
                      <ArrowUpRight className="h-4 w-4 text-cerulean" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
