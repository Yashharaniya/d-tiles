import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { MOTION_DURATIONS, MOTION_EASES } from '../motion/tokens';
import { useStudioStore } from '../store/useStudioStore';
import { siteConfig } from '../config/siteConfig';

const SESSION_KEY = 'dtile_preloader_seen_v1';

function hasSeenPreloader(): boolean {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function markPreloaderSeen() {
  try {
    sessionStorage.setItem(SESSION_KEY, '1');
  } catch {
    // Ignore storage errors (private browsing / restricted iframes).
  }
}

/**
 * First-visit-only, skippable, <= 1.2s intro overlay.
 * Hero HTML is already mounted beneath so LCP/SEO are never blocked.
 */
export function Preloader() {
  const reducedMotion = useStudioStore((s) => s.reducedMotion);
  const setPreloaderDone = useStudioStore((s) => s.setPreloaderDone);

  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const sp = new URLSearchParams(window.location.search);
    if (sp.get('render') === '1') return false;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
    return !hasSeenPreloader();
  });

  const rootRef = useRef<HTMLDivElement>(null);
  const topPanelRef = useRef<HTMLDivElement>(null);
  const bottomPanelRef = useRef<HTMLDivElement>(null);
  const wordmarkRef = useRef<HTMLDivElement>(null);
  const hairlineRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  const finish = () => {
    markPreloaderSeen();
    setVisible(false);
    setPreloaderDone(true);
  };

  useEffect(() => {
    if (!visible || reducedMotion) {
      setPreloaderDone(true);
      if (visible) finish();
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        tlRef.current?.progress(1);
        finish();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const tl = gsap.timeline({
      onComplete: finish,
    });
    tlRef.current = tl;

    if (wordmarkRef.current) {
      tl.fromTo(
        wordmarkRef.current,
        { clipPath: 'inset(0% 100% 0% 0%)', opacity: 0.4 },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          opacity: 1,
          duration: 0.48,
          ease: MOTION_EASES.slabSettleName,
        },
        0,
      );
    }

    if (hairlineRef.current) {
      tl.fromTo(
        hairlineRef.current,
        { scaleX: 0, transformOrigin: 'left center' },
        { scaleX: 1, duration: 0.45, ease: MOTION_EASES.glazeSweepName },
        0.16,
      );
    }

    if (topPanelRef.current && bottomPanelRef.current) {
      tl.to(
        [wordmarkRef.current, hairlineRef.current],
        { opacity: 0, duration: 0.16, ease: 'power2.out' },
        0.66,
      )
        .to(
          topPanelRef.current,
          { yPercent: -102, duration: 0.46, ease: MOTION_EASES.slabSettleName },
          0.7,
        )
        .to(
          bottomPanelRef.current,
          { yPercent: 102, duration: 0.46, ease: MOTION_EASES.slabSettleName },
          0.7,
        );
    }

    // Hard safety cap so the overlay can never linger
    const guard = window.setTimeout(() => {
      finish();
    }, MOTION_DURATIONS.preloaderMax * 1000 + 250);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(guard);
      tl.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, reducedMotion]);

  if (!visible) return null;

  return (
    <div
      ref={rootRef}
      onClick={() => {
        tlRef.current?.kill();
        finish();
      }}
      className="fixed inset-0 z-[100] flex cursor-pointer items-center justify-center"
      role="presentation"
      aria-hidden="true"
    >
      <div
        ref={topPanelRef}
        className="absolute inset-x-0 top-0 h-1/2 border-b border-champagne/20 bg-obsidian"
      />
      <div
        ref={bottomPanelRef}
        className="absolute inset-x-0 bottom-0 h-1/2 bg-[#0a0c10]"
      />
      <div className="relative z-10 flex flex-col items-center gap-4 px-6 text-center">
        <div
          ref={wordmarkRef}
          className="font-display text-4xl font-semibold tracking-[0.22em] text-chalk uppercase sm:text-5xl"
        >
          {siteConfig.brandName}
        </div>
        <div
          ref={hairlineRef}
          className="h-px w-44 bg-gradient-to-r from-champagne/20 via-champagne to-cerulean/70 sm:w-64"
        />
      </div>
    </div>
  );
}
