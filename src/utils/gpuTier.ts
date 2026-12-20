import { getGPUTier } from '@pmndrs/detect-gpu';
import { type MotionTier } from '../motion/tokens';

/**
 * Safe runtime GPU tier detection with deterministic local fallback so offline/CDN
 * failures never crash rendering or stall initialization.
 */
export async function detectRuntimeGpuTier(): Promise<MotionTier> {
  try {
    const result = await getGPUTier({
      failIfMajorPerformanceCaveat: false,
      mobileTiers: [0, 1, 2, 3],
      desktopTiers: [0, 1, 2, 3],
    });
    if (result && typeof result.tier === 'number') {
      const clamped = Math.min(3, Math.max(0, Math.round(result.tier))) as MotionTier;
      return clamped;
    }
  } catch {
    // Offline or blocked benchmark CDN — fall through to local heuristics.
  }

  return detectLocalFallbackTier();
}

export function detectLocalFallbackTier(): MotionTier {
  if (typeof window === 'undefined') return 1;

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return 0;

    const maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE) ?? 2048);
    const cores = navigator.hardwareConcurrency ?? 4;
    const isMobile =
      window.matchMedia('(max-width: 767px)').matches ||
      /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    const dpr = window.devicePixelRatio ?? 1;

    if (maxTextureSize < 2048) return 0;
    if (isMobile && (cores <= 4 || dpr <= 1.5)) return 1;
    if (!isMobile && cores >= 6 && maxTextureSize >= 8192) return 3;
    return isMobile ? 1 : 2;
  } catch {
    return 1;
  }
}

export function isPhoneViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(max-width: 767px)').matches;
}
