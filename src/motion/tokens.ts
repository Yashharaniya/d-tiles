/**
 * Single source of truth for all motion timing, easing, stagger, and velocity clamps.
 * Components must import from here rather than hardcoding durations or curves.
 */

export type MotionTier = 0 | 1 | 2 | 3;

export const MOTION_DURATIONS = {
  micro: 0.2,
  ui: 0.45,
  reveal: 0.9,
  section: 1.1,
  hero: 1.4,
  preloaderMax: 1.15,
  finishDamp: 0.4,
  dissolve: 0.72,
  glossSweep: 1.15,
  anchorScroll: 1.4,
} as const;

/** Bezier strings for GSAP CustomEase and CSS fallback transitions. */
export const MOTION_EASES = {
  slabSettleBezier: '0.16, 1, 0.3, 1',
  glazeSweepBezier: '0.65, 0, 0.35, 1',
  slabSettleName: 'slabSettle',
  glazeSweepName: 'glazeSweep',
  slabSettleCss: 'cubic-bezier(0.16, 1, 0.3, 1)',
  glazeSweepCss: 'cubic-bezier(0.65, 0, 0.35, 1)',
  micro: 'power2.out',
} as const;

export const MOTION_STAGGER = {
  lines: 0.06,
  cards: 0.06,
  gridTiles: 0.04,
} as const;

export const MOTION_DISTANCES = {
  revealDesktopPx: 32,
  revealMobilePx: 20,
  magneticPullPx: 8,
  cardTiltMaxDeg: 4,
  velocityTiltMaxDeg: 2,
  marqueeSkewMaxDeg: 4,
} as const;

export const VELOCITY_CLAMPS = {
  scrollVelocityMax: 45,
  heroSwayMaxRad: 0.08,
  marqueeBoostMax: 2.2,
  parallaxShiftMaxPx: 28,
} as const;

export const IDLE_TIMING = {
  studioAutoRotateDelayMs: 4000,
  heroHoverSweepCooldownMs: 4000,
  whatsappPulseDelayMs: 8000,
} as const;

/**
 * Returns the global duration multiplier for the active GPU tier and reduced-motion state.
 * Tier >= 2 -> 1, Tier <= 1 -> 0.7, Reduced Motion -> 0.
 */
export function getMotionScale(tier: MotionTier, reducedMotion: boolean): number {
  if (reducedMotion) return 0;
  return tier >= 2 ? 1 : 0.7;
}

export function scaleDuration(baseSeconds: number, motionScale: number): number {
  if (motionScale <= 0) return 0;
  return Number((baseSeconds * motionScale).toFixed(3));
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
