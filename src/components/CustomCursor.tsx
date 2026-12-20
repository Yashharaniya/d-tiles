import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useStudioStore } from '../store/useStudioStore';

/**
 * Optional soft cursor ring shown ONLY on fine-pointer non-reduced-motion devices.
 * Never replaces native cursor inside form fields, displays "Drag" over 3D canvases.
 */
export function CustomCursor() {
  const reducedMotion = useStudioStore((s) => s.reducedMotion);
  const gpuTier = useStudioStore((s) => s.gpuTier);
  const ringRef = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState('');
  const [active, setActive] = useState(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (reducedMotion || gpuTier <= 1 || typeof window === 'undefined') {
      setEnabled(false);
      return;
    }
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    setEnabled(fine);
    if (!fine) return;

    const ring = ringRef.current;
    if (!ring) return;

    const moveX = gsap.quickTo(ring, 'x', { duration: 0.28, ease: 'power3.out' });
    const moveY = gsap.quickTo(ring, 'y', { duration: 0.28, ease: 'power3.out' });

    const onMove = (e: MouseEvent) => {
      moveX(e.clientX);
      moveY(e.clientY);
      const target = e.target as HTMLElement | null;
      if (!target) return;

      if (target.closest('input, textarea, select')) {
        setActive(false);
        return;
      }

      setActive(true);
      if (target.closest('canvas')) {
        setLabel('Drag');
      } else if (target.closest('a, button')) {
        setLabel('View');
      } else {
        setLabel('');
      }
    };

    const onLeave = () => setActive(false);

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [reducedMotion, gpuTier]);

  if (!enabled) return null;

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      className={`pointer-events-none fixed top-0 left-0 z-[90] -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full border transition-[opacity,transform,width,height,background-color] duration-200 ${
        active ? 'opacity-100' : 'opacity-0'
      } ${
        label === 'Drag'
          ? 'h-14 w-14 border-champagne bg-obsidian/70 text-[10px] font-mono uppercase tracking-[0.18em] text-champagne backdrop-blur-sm'
          : label === 'View'
            ? 'h-9 w-9 border-cerulean/80 bg-cerulean/10'
            : 'h-6 w-6 border-champagne/45 bg-transparent'
      }`}
    >
      {label === 'Drag' && <span>Drag</span>}
    </div>
  );
}
