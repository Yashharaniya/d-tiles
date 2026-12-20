import { useEffect, useRef } from 'react';
import { useStudioStore } from '../store/useStudioStore';

/** Thin Champagne scroll-progress hairline driven via GPU scaleX only. */
export function ScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return useStudioStore.subscribe((state) => {
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${state.scrollProgress.toFixed(4)})`;
      }
    });
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 right-0 z-[70] h-[2px] bg-transparent"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-gradient-to-r from-cobalt via-cerulean to-champagne"
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  );
}
