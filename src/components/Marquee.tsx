import { useEffect, useRef, useState } from 'react';
import { siteConfig } from '../config/siteConfig';
import { useStudioStore } from '../store/useStudioStore';
import { MOTION_DISTANCES, clamp } from '../motion/tokens';

/**
 * Verified-content infinite marquee band whose skew subtly reacts to Lenis velocity.
 * Pauses off-screen and renders as a crisp static readable strip under reduced motion.
 */
export function Marquee() {
  const reducedMotion = useStudioStore((s) => s.reducedMotion);
  const gpuTier = useStudioStore((s) => s.gpuTier);
  const containerRef = useRef<HTMLDivElement>(null);
  const trackWrapRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setInView(entries[0].isIntersecting);
      },
      { threshold: 0 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (reducedMotion || gpuTier <= 1) return;
    return useStudioStore.subscribe((state) => {
      if (!trackWrapRef.current || !inView) return;
      const skew = clamp(
        state.scrollVelocity * 0.08,
        -MOTION_DISTANCES.marqueeSkewMaxDeg,
        MOTION_DISTANCES.marqueeSkewMaxDeg,
      );
      trackWrapRef.current.style.transform = `skewX(${skew.toFixed(2)}deg)`;
    });
  }, [reducedMotion, gpuTier, inView]);

  const items = siteConfig.marqueeItems;

  if (reducedMotion) {
    return (
      <div
        className="border-y border-white/10 bg-obsidian-elevated py-4"
        aria-label="D-Tile verified specialties"
      >
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-center gap-x-6 gap-y-2 px-4 text-xs font-mono uppercase tracking-[0.18em] text-champagne-soft">
          {items.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden border-y border-white/10 bg-obsidian-elevated py-4"
      aria-label="D-Tile specialties marquee"
    >
      <div
        ref={trackWrapRef}
        className="transition-transform duration-300 ease-out"
      >
        <div
          className="marquee-track items-center gap-10"
          style={{ animationPlayState: inView ? 'running' : 'paused' }}
        >
          {[...items, ...items].map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className="inline-flex shrink-0 items-center gap-10 whitespace-nowrap font-mono text-xs uppercase tracking-[0.22em] text-chalk-muted"
            >
              <span className={idx % 2 === 0 ? 'text-champagne-soft' : 'text-chalk'}>
                {item}
              </span>
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rotate-45 bg-champagne/80"
              />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
