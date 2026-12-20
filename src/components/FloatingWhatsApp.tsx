import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl, siteConfig } from '../config/siteConfig';
import { IDLE_TIMING } from '../motion/tokens';
import { useStudioStore } from '../store/useStudioStore';

const PULSE_SESSION_KEY = 'dtile_wa_pulsed_v1';

/**
 * Unobtrusive accessible floating WhatsApp action.
 * Pulses gently once after ~8s idle time per session, respects safe-area insets.
 */
export function FloatingWhatsApp() {
  const reducedMotion = useStudioStore((s) => s.reducedMotion);
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') return;
    try {
      if (sessionStorage.getItem(PULSE_SESSION_KEY) === '1') return;
    } catch {
      return;
    }

    const timer = window.setTimeout(() => {
      setPulse(true);
      try {
        sessionStorage.setItem(PULSE_SESSION_KEY, '1');
      } catch {
        // Ignore storage errors
      }
      window.setTimeout(() => setPulse(false), 1400);
    }, IDLE_TIMING.whatsappPulseDelayMs);

    return () => window.clearTimeout(timer);
  }, [reducedMotion]);

  return (
    <a
      href={buildWhatsAppUrl()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat with ${siteConfig.brandName} on WhatsApp`}
      className={`group fixed z-40 inline-flex min-h-[52px] min-w-[52px] items-center gap-2.5 rounded-full border border-champagne/45 bg-cobalt px-3.5 text-white shadow-xl shadow-black/40 transition-all duration-300 hover:bg-cobalt-light focus-visible:outline-cerulean ${
        pulse ? 'wa-attention-once' : ''
      }`}
      style={{
        right: 'max(1rem, var(--safe-right))',
        bottom: 'max(1rem, var(--safe-bottom))',
      }}
    >
      <MessageCircle className="h-5 w-5 shrink-0 text-cerulean" aria-hidden="true" />
      <span className="hidden max-w-0 overflow-hidden whitespace-nowrap text-xs font-semibold tracking-wide transition-all duration-300 group-hover:max-w-[140px] group-focus-visible:max-w-[140px] sm:inline">
        WhatsApp Us
      </span>
    </a>
  );
}
