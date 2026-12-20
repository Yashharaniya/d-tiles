import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react';
import { SIGNATURE_SLIDES } from '../assets/sliderAssets';
import { useStudioStore } from '../store/useStudioStore';
import { getLenisInstance, scrollToSection } from '../motion/useLenisGsap';
import { MOTION_EASES } from '../motion/tokens';
import { MagneticButton } from './MagneticButton';

/**
 * Full-motion 4-image signature slider directly below the Hero.
 * Desktop (>= 1024px): Uses a rock-solid 340svh sticky scroll track + GSAP ScrollTrigger scrub
 * (zero DOM reparenting/pin-spacer glitches) with clip-path reveals, 3D perspective tilt,
 * parallax watermarks, floating SVG sanitaryware silhouette, drifting dark palette,
 * 01/04 vertical progress line, plus button/arrow/swipe controls.
 * Mobile / reduced-motion: smooth interactive slider without scroll locking.
 */
export function SignatureSliderSection() {
  const trackRef = useRef<HTMLElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const sanitaryRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const deckRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const copyRefs = useRef<(HTMLElement | null)[]>([]);
  const wmRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [isDesktopSticky, setIsDesktopSticky] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true,
  );

  const reducedMotion = useStudioStore((s) => s.reducedMotion);
  const gpuTier = useStudioStore((s) => s.gpuTier);
  const inspectInStudio = useStudioStore((s) => s.inspectInStudio);

  const activeSlide = SIGNATURE_SLIDES[activeIndex] ?? SIGNATURE_SLIDES[0]!;

  // Desktop sticky ScrollTrigger scrub choreography
  useGSAP(
    () => {
      const track = trackRef.current;
      if (!track) return;

      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: reduce)', () => {
        setIsDesktopSticky(false);
        triggerRef.current = null;
        return () => {};
      });

      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        setIsDesktopSticky(true);

        const cards = cardRefs.current.filter((el): el is HTMLElement => Boolean(el));
        const copies = copyRefs.current.filter((el): el is HTMLElement => Boolean(el));
        const wms = wmRefs.current.filter((el): el is HTMLSpanElement => Boolean(el));

        if (cards.length < 4 || copies.length < 4 || wms.length < 4) return;

        gsap.set(cards[0]!, {
          clipPath: 'inset(0% 0% 0% 0%)',
          scale: 1,
          rotateY: 0,
          rotateX: 0,
          opacity: 1,
          zIndex: 2,
        });
        gsap.set(cards.slice(1), {
          clipPath: 'inset(100% 0% 0% 0%)',
          scale: 1.08,
          rotateY: 14,
          rotateX: -6,
          opacity: 1,
        });
        gsap.set(copies[0]!, { opacity: 1, y: 0 });
        gsap.set(copies.slice(1), { opacity: 0, y: 38 });
        gsap.set(wms[0]!, { opacity: 1, y: 0, xPercent: 0 });
        gsap.set(wms.slice(1), { opacity: 0, y: 54, xPercent: 10 });

        const tl = gsap.timeline();

        if (glowRef.current) {
          tl.to(glowRef.current, { xPercent: -18, yPercent: 14, duration: 3, ease: 'none' }, 0);
        }
        if (ringRef.current) {
          tl.to(ringRef.current, { rotation: 115, scale: 1.18, xPercent: -10, duration: 3, ease: 'none' }, 0);
        }
        if (sanitaryRef.current) {
          tl.to(sanitaryRef.current, { x: -24, y: -135, rotation: -6, scale: 1.05, duration: 1, ease: 'power1.inOut' }, 0)
            .to(sanitaryRef.current, { x: 26, y: -250, rotation: 5, scale: 0.96, duration: 1, ease: 'power1.inOut' }, 1)
            .to(sanitaryRef.current, { x: -18, y: -70, rotation: -3, scale: 1.06, duration: 1, ease: 'power1.inOut' }, 2);
        }

        for (let i = 0; i < 3; i++) {
          const prevCard = cards[i]!;
          const nextCard = cards[i + 1]!;
          const prevArt = prevCard.querySelector<HTMLElement>('[data-slide-art]');
          const nextArt = nextCard.querySelector<HTMLElement>('[data-slide-art]');

          tl.to(copies[i]!, { opacity: 0, y: -38, duration: 0.42, ease: 'power2.in' }, i + 0.12)
            .to(wms[i]!, { opacity: 0, xPercent: -10, y: -50, duration: 0.55, ease: 'power2.inOut' }, i + 0.1)
            .to(prevCard, { scale: 0.88, rotateY: -14, rotateX: 5, opacity: 0.42, duration: 0.9, ease: 'power2.inOut' }, i + 0.08)
            .fromTo(
              nextCard,
              { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.08, rotateY: 14, rotateX: -6, opacity: 1, zIndex: i + 3 },
              { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, rotateY: 0, rotateX: 0, opacity: 1, duration: 0.88, ease: 'power3.inOut' },
              i + 0.08,
            )
            .fromTo(
              wms[i + 1]!,
              { opacity: 0, xPercent: 12, y: 54 },
              { opacity: 1, xPercent: 0, y: 0, duration: 0.65, ease: 'power3.out' },
              i + 0.25,
            )
            .fromTo(
              copies[i + 1]!,
              { opacity: 0, y: 40 },
              { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out' },
              i + 0.32,
            );

          if (prevArt) {
            tl.to(prevArt, { scale: 1.14, yPercent: -8, duration: 0.9, ease: 'power2.inOut' }, i + 0.08);
          }
          if (nextArt) {
            tl.fromTo(nextArt, { scale: 1.18, yPercent: 10 }, { scale: 1, yPercent: 0, duration: 0.92, ease: 'power3.out' }, i + 0.08);
          }
        }

        const st = ScrollTrigger.create({
          trigger: track,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.7,
          animation: tl,
          onUpdate: (self) => {
            const p = self.progress;
            const nextIdx = Math.min(3, Math.floor(p * 3.99));
            setActiveIndex(nextIdx);
            if (fillRef.current) {
              fillRef.current.style.transform = `scaleY(${Math.min(1, 0.25 + p * 0.75).toFixed(4)})`;
            }
          },
        });
        triggerRef.current = st;

        return () => {
          triggerRef.current = null;
          st.kill();
        };
      });

      mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
        setIsDesktopSticky(false);
        triggerRef.current = null;
        return () => {};
      });

      return () => mm.revert();
    },
    { scope: trackRef, dependencies: [reducedMotion, gpuTier] },
  );

  // Mobile/Tablet gentle auto-play slider when not paused
  useEffect(() => {
    if (isDesktopSticky || reducedMotion || !autoPlay) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SIGNATURE_SLIDES.length);
    }, 4400);
    return () => window.clearInterval(timer);
  }, [isDesktopSticky, reducedMotion, autoPlay]);

  // Animate mobile slide transition smoothly whenever activeIndex changes on mobile
  useEffect(() => {
    if (isDesktopSticky || reducedMotion) return;
    const card = cardRefs.current[activeIndex];
    const copy = copyRefs.current[activeIndex];
    if (card) {
      gsap.fromTo(
        card,
        { clipPath: 'inset(12% 0% 0% 0%)', opacity: 0.4, scale: 1.04 },
        { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, scale: 1, duration: 0.65, ease: MOTION_EASES.slabSettleName, clearProps: 'clipPath,transform' },
      );
    }
    if (copy) {
      gsap.fromTo(
        copy,
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.55, ease: MOTION_EASES.slabSettleName, clearProps: 'transform' },
      );
    }
    if (fillRef.current) {
      fillRef.current.style.transform = `scaleY(${(0.25 + (activeIndex / 3) * 0.75).toFixed(4)})`;
    }
  }, [activeIndex, isDesktopSticky, reducedMotion]);

  const goToSlide = (targetIdx: number) => {
    const clamped = ((targetIdx % SIGNATURE_SLIDES.length) + SIGNATURE_SLIDES.length) % SIGNATURE_SLIDES.length;
    const st = triggerRef.current;

    if (isDesktopSticky && st && !reducedMotion) {
      const targetY = st.start + (clamped / 3) * (st.end - st.start);
      const lenis = getLenisInstance();
      if (lenis) {
        lenis.scrollTo(targetY, { duration: 1.0 });
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
    } else {
      setActiveIndex(clamped);
    }
  };

  // Keyboard arrow control when showcase is on screen
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const sec = trackRef.current;
      if (!sec) return;
      const rect = sec.getBoundingClientRect();
      const inView = rect.top <= window.innerHeight * 0.4 && rect.bottom >= window.innerHeight * 0.4;
      if (!inView) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToSlide(activeIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToSlide(activeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, isDesktopSticky, reducedMotion]);

  // Pointer swipe support on card deck
  const dragStartX = useRef<number | null>(null);
  const handleDeckPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartX.current = e.clientX;
  };
  const handleDeckPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    const dx = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(dx) > 42) {
      goToSlide(dx < 0 ? activeIndex + 1 : activeIndex - 1);
    }
  };

  // Desktop 3D cursor-follow tilt + light-sheen sweep
  const handleCardMove = (e: React.MouseEvent<HTMLElement>) => {
    if (reducedMotion || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const card = e.currentTarget;
    const tilt = card.querySelector<HTMLElement>('[data-slide-tilt]');
    const sheen = card.querySelector<HTMLElement>('[data-slide-sheen]');
    const rect = card.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    if (tilt) {
      tilt.style.transform = `rotateY(${(nx * 12).toFixed(2)}deg) rotateX(${(-ny * 10).toFixed(2)}deg) translateZ(12px)`;
    }
    if (sheen) {
      sheen.style.opacity = '1';
      sheen.style.transform = `translate3d(${(nx * 240).toFixed(1)}%, 0, 0) skewX(-22deg)`;
    }
  };

  const handleCardLeave = (e: React.MouseEvent<HTMLElement>) => {
    const card = e.currentTarget;
    const tilt = card.querySelector<HTMLElement>('[data-slide-tilt]');
    const sheen = card.querySelector<HTMLElement>('[data-slide-sheen]');
    if (tilt) tilt.style.transform = '';
    if (sheen) {
      sheen.style.opacity = '0';
      sheen.style.transform = 'translate3d(180%, 0, 0) skewX(-22deg)';
    }
  };

  const handleInspectSlide = () => {
    inspectInStudio(activeSlide.presetId);
    scrollToSection('#studio');
  };

  return (
    <section
      id="showcase"
      ref={trackRef}
      aria-label="D-Tile 4-Edition Motion Showcase"
      className="relative bg-obsidian lg:h-[340svh]"
      style={{ scrollMarginTop: '0px' }}
    >
      <div className="relative flex min-h-[100svh] items-center overflow-hidden py-16 lg:sticky lg:top-0 lg:h-[100svh] lg:pt-[76px] lg:pb-8">
        {/* Drifting ambient background mood color */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-colors duration-700 ease-out"
          style={{ backgroundColor: activeSlide.bgTint }}
        />

        {/* Ambient radial lighting */}
        <div
          ref={glowRef}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[14%] bg-[radial-gradient(ellipse_48%_52%_at_64%_48%,rgba(200,169,106,0.14),transparent_68%),radial-gradient(ellipse_42%_45%_at_18%_76%,rgba(10,77,161,0.16),transparent_72%)]"
        />

        {/* Architectural parallax grid & ring */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute top-0 bottom-0 left-[6vw] hidden w-px bg-gradient-to-b from-transparent via-champagne/15 to-transparent lg:block" />
          <div className="absolute top-0 bottom-0 right-[6vw] hidden w-px bg-gradient-to-b from-transparent via-champagne/15 to-transparent lg:block" />
          <div
            ref={ringRef}
            className="absolute top-1/2 left-[58%] hidden h-[min(72vmin,680px)] w-[min(72vmin,680px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-champagne/10 lg:block"
          />
        </div>

        {/* Giant hollow outlined watermark title layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden items-center justify-center overflow-hidden lg:flex"
        >
          {SIGNATURE_SLIDES.map((slide, idx) => (
            <span
              key={slide.indexLabel}
              ref={(el) => {
                wmRefs.current[idx] = el;
              }}
              className="absolute font-display text-[clamp(5.5rem,17vw,17rem)] leading-none font-medium tracking-[0.04em] whitespace-nowrap text-transparent uppercase select-none"
              style={{ WebkitTextStroke: '1px rgba(200, 169, 106, 0.16)' }}
            >
              {slide.watermark}
            </span>
          ))}
        </div>

        {/* Floating inline SVG Sanitaryware silhouette gliding cleanly in open stage depth */}
        <div
          ref={sanitaryRef}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[8vh] left-[42%] z-20 hidden w-[clamp(120px,11vw,168px)] opacity-80 drop-shadow-[0_24px_40px_rgba(0,0,0,0.65)] lg:block"
        >
          <svg viewBox="0 0 220 190" fill="none">
            <defs>
              <linearGradient id="dtBasinShell" x1="25" y1="80" x2="185" y2="165" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#F6F3EC" stopOpacity="0.22" />
                <stop offset="55%" stopColor="#C8A96A" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#0D0F14" stopOpacity="0.38" />
              </linearGradient>
            </defs>
            <path d="M110 90V36C110 20 124 12 138 18C150 23 152 38 144 48L142 54" stroke="#C8A96A" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="110" cy="90" r="3" fill="#C8A96A" />
            <path d="M22 94H198L182 142C176 156 150 162 110 162C70 162 44 156 38 142L22 94Z" fill="url(#dtBasinShell)" stroke="#F3F1EC" strokeWidth="1.5" strokeOpacity="0.72" />
            <path d="M22 94H198" stroke="#C8A96A" strokeWidth="1.5" />
            <ellipse cx="110" cy="94" rx="88" ry="8" stroke="#DFD0AE" strokeWidth="0.9" strokeOpacity="0.45" />
            <path d="M8 170H212" stroke="#C8A96A" strokeWidth="1.1" strokeOpacity="0.55" />
          </svg>
        </div>

        {/* Main Stage */}
        <div className="relative z-10 mx-auto grid w-full max-w-[1600px] items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-10">
          {/* Left Editorial Typography Stack */}
          <div className="relative lg:col-span-6">
            <div className="relative min-h-[250px] sm:min-h-[270px] lg:h-[min(46vh,380px)]">
              {SIGNATURE_SLIDES.map((slide, idx) => {
                const isActive = idx === activeIndex;
                const visibleOnMobile = !isDesktopSticky ? isActive : true;
                return (
                  <article
                    key={slide.indexLabel}
                    ref={(el) => {
                      copyRefs.current[idx] = el;
                    }}
                    aria-hidden={!isActive}
                    className={`${
                      isDesktopSticky ? 'absolute inset-0 flex flex-col justify-center' : visibleOnMobile ? 'flex flex-col justify-center' : 'hidden'
                    } pointer-events-none`}
                  >
                    <span className="eyebrow text-champagne-soft">{slide.eyebrow}</span>

                    <div className="relative mt-4">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-[0.58em] left-0 hidden font-display text-[clamp(2.8rem,6vw,5.6rem)] leading-[0.9] font-medium whitespace-nowrap text-transparent select-none opacity-65 sm:block"
                        style={{ WebkitTextStroke: '1px rgba(200, 169, 106, 0.24)' }}
                      >
                        {slide.watermark}
                      </span>
                      <h2 className="display-section relative text-chalk">
                        <span className="block">{slide.titleLine1}</span>
                        <span className="block text-champagne-soft">{slide.titleLine2}</span>
                      </h2>
                    </div>

                    <p className="mt-4 max-w-[46ch] text-sm leading-relaxed text-chalk-muted sm:text-base">
                      {slide.description}
                    </p>

                    <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/10 pt-4 font-mono text-xs uppercase tracking-[0.14em] text-chalk/85">
                      <span>
                        <strong className="font-medium text-champagne">Size</strong> {slide.formatSpec}
                      </span>
                      <span>
                        <strong className="font-medium text-champagne">Finish</strong> {slide.finishSpec}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Anchored Accessible CTA & Slider Controls (zero focusable elements inside aria-hidden) */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <MagneticButton
                onClick={handleInspectSlide}
                wipeColorClass="bg-cerulean/25"
                className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-cobalt px-6 text-xs font-semibold tracking-wider text-white uppercase shadow-lg shadow-cobalt/25 transition hover:bg-cobalt-light"
              >
                <span>Inspect Surface in 3D</span>
                <ArrowUpRight className="h-4 w-4 text-cerulean" aria-hidden="true" />
              </MagneticButton>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => goToSlide(activeIndex - 1)}
                aria-label="Previous showcase slide"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-champagne/45 bg-obsidian-elevated/85 text-champagne-soft transition hover:bg-champagne hover:text-obsidian"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              <div
                className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-obsidian-elevated/85 p-1"
                role="tablist"
                aria-label="Showcase editions"
              >
                {SIGNATURE_SLIDES.map((slide, idx) => (
                  <button
                    key={slide.indexLabel}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeIndex}
                    onClick={() => goToSlide(idx)}
                    className={`min-h-[36px] min-w-[36px] rounded-full font-mono text-xs transition ${
                      idx === activeIndex
                        ? 'bg-champagne text-obsidian'
                        : 'text-chalk-muted hover:text-chalk'
                    }`}
                  >
                    {slide.indexLabel}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => goToSlide(activeIndex + 1)}
                aria-label="Next showcase slide"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-champagne/45 bg-obsidian-elevated/85 text-champagne-soft transition hover:bg-champagne hover:text-obsidian"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              {!isDesktopSticky && !reducedMotion && (
                <button
                  type="button"
                  onClick={() => setAutoPlay((p) => !p)}
                  aria-label={autoPlay ? 'Pause slider auto-play' : 'Play slider auto-play'}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-obsidian-elevated/85 text-chalk-muted transition hover:border-champagne hover:text-champagne-soft"
                >
                  {autoPlay ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </button>
              )}
            </div>
          </div>

          {/* Right 4-Image 3D Perspective Card Deck (Replace anytime via data-src="") */}
          <div className="lg:col-span-6">
            <div
              ref={deckRef}
              onPointerDown={handleDeckPointerDown}
              onPointerUp={handleDeckPointerUp}
              className="relative mx-auto h-[420px] w-full max-w-[460px] sm:h-[520px] sm:max-w-[500px] lg:h-[min(70vh,640px)] lg:max-w-[510px]"
              style={{ perspective: '1400px' }}
            >
              {SIGNATURE_SLIDES.map((slide, idx) => {
                const isActive = idx === activeIndex;
                const showOnMobile = isDesktopSticky || isActive;
                return (
                  <figure
                    key={slide.indexLabel}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    data-src={slide.customDataSrc}
                    onMouseMove={handleCardMove}
                    onMouseLeave={handleCardLeave}
                    className={`${showOnMobile ? 'block' : 'hidden'} absolute inset-0 m-0`}
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    <div
                      data-slide-tilt
                      className="h-full w-full rounded-[20px] bg-gradient-to-br from-champagne/40 via-white/10 to-champagne/15 p-[10px] shadow-[0_36px_90px_-20px_rgba(0,0,0,0.88)] transition-transform duration-300 ease-out"
                      style={{ transformStyle: 'preserve-3d' }}
                    >
                      <div className="relative h-full w-full overflow-hidden rounded-[14px] bg-obsidian">
                        <div data-slide-art className="h-full w-full">
                          {slide.customDataSrc ? (
                            <img
                              src={slide.customDataSrc}
                              alt={`${slide.titleLine1} ${slide.titleLine2}`}
                              width={1080}
                              height={1440}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <picture>
                              <source type="image/avif" srcSet={slide.avif1080} />
                              <source
                                type="image/webp"
                                srcSet={`${slide.webp720} 720w, ${slide.webp1080} 1080w`}
                                sizes="(max-width: 767px) 90vw, 500px"
                              />
                              <img
                                src={slide.jpg1080}
                                data-src={slide.customDataSrc}
                                alt={`Illustrative visualization of ${slide.titleLine1} ${slide.titleLine2}`}
                                width={1080}
                                height={1440}
                                loading={idx === 0 ? 'eager' : 'lazy'}
                                decoding="async"
                                className="h-full w-full object-cover"
                              />
                            </picture>
                          )}
                        </div>

                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/45 via-transparent to-white/10"
                        />
                        <div
                          data-slide-sheen
                          aria-hidden="true"
                          className="pointer-events-none absolute -top-1/3 -bottom-1/3 -left-1/2 w-1/2 opacity-0 transition-[opacity,transform] duration-500 ease-out"
                          style={{
                            background:
                              'linear-gradient(90deg, transparent, rgba(255,248,228,0.08) 25%, rgba(255,250,236,0.34) 50%, rgba(200,169,106,0.14) 75%, transparent)',
                            transform: 'translate3d(-120%, 0, 0) skewX(-22deg)',
                          }}
                        />

                        <span className="absolute top-3.5 right-3.5 rounded-full bg-obsidian/75 px-3 py-1 font-mono text-[11px] tracking-[0.14em] text-champagne-soft backdrop-blur-md">
                          {slide.indexLabel} / 04
                        </span>

                        <figcaption className="absolute right-3 bottom-3 left-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-champagne/25 bg-obsidian/80 px-3.5 py-2 backdrop-blur-md">
                          <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-champagne-soft">
                            {slide.badge}
                          </span>
                          <span className="text-[10px] text-chalk-muted">
                            Illustrative visualization
                          </span>
                        </figcaption>
                      </div>
                    </div>
                  </figure>
                );
              })}
            </div>
          </div>
        </div>

        {/* Vertical Scrubbed Progress Line & 01 / 04 Counter */}
        <aside
          aria-label="Showcase progress indicator"
          className="pointer-events-none absolute top-1/2 right-4 z-20 hidden -translate-y-1/2 flex-col items-center gap-3 xl:right-8 lg:flex"
        >
          <div
            className="font-mono text-xs tracking-[0.16em] text-champagne-soft"
            style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
          >
            <strong>{activeSlide.indexLabel}</strong> <span className="text-chalk-muted">/ 04</span>
          </div>
          <div className="relative h-40 w-[1.5px] overflow-hidden bg-white/15">
            <div
              ref={fillRef}
              className="h-full w-full origin-top bg-gradient-to-b from-champagne-soft to-champagne"
              style={{ transform: 'scaleY(0.25)' }}
            />
          </div>
        </aside>
      </div>
    </section>
  );
}
