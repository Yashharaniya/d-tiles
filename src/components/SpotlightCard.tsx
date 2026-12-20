import { useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { MOTION_DISTANCES } from '../motion/tokens';
import { useStudioStore } from '../store/useStudioStore';

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  enableTilt?: boolean;
  onClick?: () => void;
  dataReveal?: string;
  dataCategory?: string;
}

/**
 * Architectural card with transform-only moving spotlight sheen and subtle fine-pointer tilt (<= 4 deg).
 * Touch devices receive a calm static sheen with zero tilt or hover dependency.
 */
export function SpotlightCard({
  children,
  className = '',
  enableTilt = true,
  onClick,
  dataReveal,
  dataCategory,
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = useStudioStore((s) => s.reducedMotion);
  const gpuTier = useStudioStore((s) => s.gpuTier);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || reducedMotion) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;

    el.style.setProperty('--spot-x', `${(nx * rect.width * 0.55).toFixed(1)}px`);
    el.style.setProperty('--spot-y', `${(ny * rect.height * 0.55).toFixed(1)}px`);
    el.style.setProperty('--spot-opacity', '1');

    if (enableTilt && gpuTier >= 1) {
      const tilt = MOTION_DISTANCES.cardTiltMaxDeg;
      gsap.to(el, {
        rotateY: nx * tilt,
        rotateX: -ny * tilt,
        transformPerspective: 900,
        duration: 0.35,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    }
  };

  const handleLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--spot-opacity', '0');
    if (enableTilt) {
      gsap.to(el, {
        rotateX: 0,
        rotateY: 0,
        duration: 0.55,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    }
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      onClick={onClick}
      data-reveal={dataReveal}
      data-category={dataCategory}
      className={`spotlight-card ${className}`}
    >
      {children}
    </div>
  );
}
