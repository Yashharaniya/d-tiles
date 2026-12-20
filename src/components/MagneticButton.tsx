import { useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { MOTION_DISTANCES, MOTION_DURATIONS } from '../motion/tokens';
import { useStudioStore } from '../store/useStudioStore';

interface MagneticButtonProps {
  children: ReactNode;
  className?: string;
  href?: string;
  target?: string;
  rel?: string;
  type?: 'button' | 'submit' | 'reset';
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
  ariaLabel?: string;
  wipeColorClass?: string;
}

/**
 * Fine-pointer magnetic CTA (<= 8px pull via gsap.quickTo) with GPU-only fill wipe.
 * Touch devices, reduced motion, and keyboard focus remain completely native & stable.
 */
export function MagneticButton({
  children,
  className = '',
  href,
  target,
  rel,
  type = 'button',
  onClick,
  ariaLabel,
  wipeColorClass = 'bg-cerulean/25',
}: MagneticButtonProps) {
  const elRef = useRef<HTMLAnchorElement & HTMLButtonElement>(null);
  const reducedMotion = useStudioStore((s) => s.reducedMotion);

  const handleMove = (e: React.MouseEvent<HTMLElement>) => {
    if (reducedMotion) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const node = elRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 2 * MOTION_DISTANCES.magneticPullPx;
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 2 * MOTION_DISTANCES.magneticPullPx;
    gsap.to(node, {
      x: dx,
      y: dy,
      duration: MOTION_DURATIONS.micro,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  const handleLeave = () => {
    const node = elRef.current;
    if (!node) return;
    gsap.to(node, {
      x: 0,
      y: 0,
      duration: MOTION_DURATIONS.ui,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  };

  const inner = (
    <>
      <span className={`btn-wipe-bg ${wipeColorClass}`} aria-hidden="true" />
      <span className="relative z-10 inline-flex items-center justify-center gap-2">{children}</span>
    </>
  );

  const sharedProps = {
    className: `btn-wipe ${className}`,
    onMouseMove: handleMove,
    onMouseLeave: handleLeave,
    onClick,
    'aria-label': ariaLabel,
  };

  if (href) {
    return (
      <a ref={elRef} href={href} target={target} rel={rel} {...sharedProps}>
        {inner}
      </a>
    );
  }

  return (
    <button ref={elRef} type={type} {...sharedProps}>
      {inner}
    </button>
  );
}
