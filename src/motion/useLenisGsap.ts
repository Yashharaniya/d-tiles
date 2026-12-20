import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CustomEase } from 'gsap/CustomEase';
import { SplitText } from 'gsap/SplitText';
import { Flip } from 'gsap/Flip';
import { Draggable } from 'gsap/Draggable';
import { InertiaPlugin } from 'gsap/InertiaPlugin';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import Lenis from 'lenis';
import { MOTION_EASES, MOTION_DURATIONS, VELOCITY_CLAMPS, clamp } from './tokens';
import { useStudioStore } from '../store/useStudioStore';

let pluginsRegistered = false;
let activeLenis: Lenis | null = null;

export function registerGsapPlugins() {
  if (pluginsRegistered) return;
  pluginsRegistered = true;

  try {
    gsap.registerPlugin(
      ScrollTrigger,
      CustomEase,
      SplitText,
      Flip,
      Draggable,
      InertiaPlugin,
      DrawSVGPlugin,
    );
    CustomEase.create(MOTION_EASES.slabSettleName, MOTION_EASES.slabSettleBezier);
    CustomEase.create(MOTION_EASES.glazeSweepName, MOTION_EASES.glazeSweepBezier);
    ScrollTrigger.config({ ignoreMobileResize: true });
    gsap.ticker.lagSmoothing(0);
  } catch {
    // Minimal fallback in test/headless environments without full plugin hooks.
    try {
      gsap.registerPlugin(ScrollTrigger);
    } catch {
      // Ignore in non-DOM test contexts.
    }
  }
}

export function getLenisInstance(): Lenis | null {
  return activeLenis;
}

export function scrollToSection(selector: string, duration = MOTION_DURATIONS.anchorScroll) {
  const target = document.querySelector<HTMLElement>(selector);
  if (!target) return;

  const reduced = useStudioStore.getState().reducedMotion;
  if (activeLenis && !reduced) {
    activeLenis.scrollTo(target, {
      offset: -68,
      duration,
      easing: (t: number) => 1 - Math.pow(1 - t, 4),
    });
  } else {
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }

  // Highlight target heading briefly so users see where they landed
  if (!reduced) {
    const heading = target.querySelector<HTMLElement>('[data-reveal="heading"]');
    const rule = target.querySelector<HTMLElement>('[data-reveal="rule"]');
    if (rule) {
      gsap.fromTo(
        rule,
        { scaleX: 0.25, transformOrigin: 'left center' },
        { scaleX: 1, duration: 0.75, ease: MOTION_EASES.slabSettleName, clearProps: 'transform' },
      );
    }
    if (heading) {
      gsap.fromTo(
        heading,
        { opacity: 0.65, y: 10 },
        { opacity: 1, y: 0, duration: 0.65, ease: MOTION_EASES.slabSettleName, clearProps: 'transform,opacity' },
      );
    }
  }
}

const SECTION_IDS = [
  'home',
  'showcase',
  'studio',
  'atelier',
  'collections',
  'anatomy',
  'sanitaryware',
  'lookbook',
  'about',
  'contact',
] as const;

export function useLenisGsap(enabled: boolean) {
  const reducedMotion = useStudioStore((s) => s.reducedMotion);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    registerGsapPlugins();
    if (!enabled) return;

    const setScrollMetrics = useStudioStore.getState().setScrollMetrics;
    const setActiveSection = useStudioStore.getState().setActiveSection;

    let velocityEma = 0;

    // Track active section via ScrollTrigger
    const sectionTriggers = SECTION_IDS.map((id) => {
      const el = document.getElementById(id);
      if (!el) return null;
      return ScrollTrigger.create({
        trigger: el,
        start: 'top 45%',
        end: 'bottom 45%',
        onEnter: () => setActiveSection(id),
        onEnterBack: () => setActiveSection(id),
      });
    }).filter((t): t is ScrollTrigger => t !== null);

    // Global progress tracker (works with or without Lenis)
    const docTrigger = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        const rawVel = reducedMotion ? 0 : self.getVelocity() / 120;
        velocityEma = velocityEma * 0.75 + rawVel * 0.25;
        setScrollMetrics(
          self.progress,
          clamp(velocityEma, -VELOCITY_CLAMPS.scrollVelocityMax, VELOCITY_CLAMPS.scrollVelocityMax),
        );
      },
    });

    if (reducedMotion) {
      activeLenis = null;
      lenisRef.current = null;
      return () => {
        sectionTriggers.forEach((t) => t.kill());
        docTrigger.kill();
      };
    }

    const lenis = new Lenis({
      duration: 1.1,
      smoothWheel: true,
      touchMultiplier: 1.5,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });
    activeLenis = lenis;
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);

    // Refresh after fonts settle
    document.fonts?.ready.then(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
      activeLenis = null;
      lenisRef.current = null;
      sectionTriggers.forEach((t) => t.kill());
      docTrigger.kill();
    };
  }, [enabled, reducedMotion]);
}
