import { type RefObject } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  MOTION_DISTANCES,
  MOTION_DURATIONS,
  MOTION_EASES,
  MOTION_STAGGER,
  getMotionScale,
  scaleDuration,
} from './tokens';
import { useStudioStore } from '../store/useStudioStore';

/**
 * Consistent reveal grammar across sections:
 * - [data-reveal="eyebrow"] fades in
 * - [data-reveal="heading"] slides up through mask
 * - [data-reveal="rule"] draws scaleX 0 -> 1
 * - [data-reveal="body"] rises gently
 * - [data-reveal="card"] staggers in
 * - [data-reveal="image"] reveals with clip-path inset + inner img scale
 *
 * Initial hidden states are applied by GSAP at init (never static CSS),
 * ensuring content stays readable if animations fail or reduced motion is active.
 */
export function useReveal(scopeRef: RefObject<HTMLElement | null>, deps: unknown[] = []) {
  const gpuTier = useStudioStore((s) => s.gpuTier);
  const reducedMotion = useStudioStore((s) => s.reducedMotion);

  useGSAP(
    () => {
      const root = scopeRef.current;
      if (!root) return;

      const scale = getMotionScale(gpuTier, reducedMotion);
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: reduce)', () => {
        // Leave all content immediately visible with zero motion.
        return () => {};
      });

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (scale === 0) return;

        const isMobile = window.matchMedia('(max-width: 767px)').matches;
        const travel = isMobile
          ? MOTION_DISTANCES.revealMobilePx
          : MOTION_DISTANCES.revealDesktopPx;

        const eyebrows = root.querySelectorAll<HTMLElement>('[data-reveal="eyebrow"]');
        const headings = root.querySelectorAll<HTMLElement>('[data-reveal="heading"]');
        const rules = root.querySelectorAll<HTMLElement>('[data-reveal="rule"]');
        const bodies = root.querySelectorAll<HTMLElement>('[data-reveal="body"]');
        const cards = root.querySelectorAll<HTMLElement>('[data-reveal="card"]');
        const imageFrames = root.querySelectorAll<HTMLElement>('[data-reveal="image"]');

        const tl = gsap.timeline({
          defaults: { ease: MOTION_EASES.slabSettleName },
          scrollTrigger: {
            trigger: root,
            start: 'top 82%',
            once: true,
          },
        });

        if (eyebrows.length) {
          tl.from(
            eyebrows,
            {
              opacity: 0,
              y: 12,
              duration: scaleDuration(MOTION_DURATIONS.ui, scale),
              clearProps: 'transform,opacity,willChange',
            },
            0,
          );
        }

        if (headings.length) {
          tl.from(
            headings,
            {
              opacity: 0,
              yPercent: 40,
              y: travel * 0.4,
              duration: scaleDuration(MOTION_DURATIONS.reveal, scale),
              stagger: MOTION_STAGGER.lines,
              clearProps: 'transform,opacity,willChange',
            },
            0.05,
          );
        }

        if (rules.length) {
          tl.from(
            rules,
            {
              scaleX: 0,
              transformOrigin: 'left center',
              duration: scaleDuration(MOTION_DURATIONS.ui + 0.25, scale),
              clearProps: 'transform,willChange',
            },
            0.12,
          );
        }

        if (bodies.length) {
          tl.from(
            bodies,
            {
              opacity: 0,
              y: travel * 0.75,
              duration: scaleDuration(MOTION_DURATIONS.reveal, scale),
              stagger: MOTION_STAGGER.lines,
              clearProps: 'transform,opacity,willChange',
            },
            0.16,
          );
        }

        if (cards.length) {
          tl.from(
            cards,
            {
              opacity: 0,
              y: travel,
              duration: scaleDuration(MOTION_DURATIONS.reveal, scale),
              stagger: MOTION_STAGGER.cards,
              clearProps: 'transform,opacity,willChange',
            },
            0.2,
          );
        }

        imageFrames.forEach((frame) => {
          const img = frame.querySelector('img');
          tl.from(
            frame,
            {
              clipPath: 'inset(14% 0% 0% 0%)',
              opacity: 0.25,
              duration: scaleDuration(MOTION_DURATIONS.section, scale),
              clearProps: 'clipPath,opacity,willChange',
            },
            0.14,
          );
          if (img) {
            tl.from(
              img,
              {
                scale: 1.12,
                duration: scaleDuration(MOTION_DURATIONS.section + 0.2, scale),
                clearProps: 'transform,willChange',
              },
              0.14,
            );
          }
        });
      });

      return () => mm.revert();
    },
    { scope: scopeRef, dependencies: [gpuTier, reducedMotion, ...deps] },
  );
}
