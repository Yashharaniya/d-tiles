import { useEffect, useRef, useState } from 'react';
import { Menu, MessageCircle, X } from 'lucide-react';
import { siteConfig, buildWhatsAppUrl } from '../config/siteConfig';
import { useStudioStore } from '../store/useStudioStore';
import { scrollToSection } from '../motion/useLenisGsap';

const NAV_LINKS = [
  { id: 'showcase', label: 'Showcase', href: '#showcase' },
  { id: 'studio', label: '3D Studio', href: '#studio' },
  { id: 'atelier', label: 'Atelier', href: '#atelier' },
  { id: 'collections', label: 'Collections', href: '#collections' },
  { id: 'anatomy', label: 'Anatomy', href: '#anatomy' },
  { id: 'sanitaryware', label: 'Sanitaryware', href: '#sanitaryware' },
  { id: 'lookbook', label: 'Lookbook', href: '#lookbook' },
  { id: 'about', label: 'About', href: '#about' },
  { id: 'contact', label: 'Contact', href: '#contact' },
] as const;

interface NavbarProps {
  logoLightSrc: string;
}

export function Navbar({ logoLightSrc }: NavbarProps) {
  const activeSection = useStudioStore((s) => s.activeSection);
  const reducedMotion = useStudioStore((s) => s.reducedMotion);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);

  const navRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);
  const mobilePanelRef = useRef<HTMLDivElement>(null);
  const lastScrollY = useRef(0);

  // Hide on scroll-down, reveal on scroll-up (with backdrop blur once scrolled)
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      if (menuOpen || y < 120) {
        setHidden(false);
      } else if (y > lastScrollY.current + 8) {
        setHidden(true);
      } else if (y < lastScrollY.current - 6) {
        setHidden(false);
      }
      lastScrollY.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [menuOpen]);

  // Active section sliding underline (transform only)
  useEffect(() => {
    const navEl = navRef.current;
    const ind = indicatorRef.current;
    if (!navEl || !ind) return;

    const activeEl = navEl.querySelector<HTMLAnchorElement>(`[data-nav-id="${activeSection}"]`);
    if (!activeEl) {
      ind.style.opacity = '0';
      return;
    }
    const navRect = navEl.getBoundingClientRect();
    const linkRect = activeEl.getBoundingClientRect();
    const x = linkRect.left - navRect.left;
    const scaleX = linkRect.width / 100;
    ind.style.opacity = '1';
    ind.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) scaleX(${scaleX.toFixed(4)})`;
  }, [activeSection]);

  // Escape closes mobile drawer + simple focus trap inside mobile panel
  useEffect(() => {
    if (!menuOpen) return;
    const panel = mobilePanelRef.current;
    const focusables = panel?.querySelectorAll<HTMLElement>('a, button');
    focusables?.[0]?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        toggleBtnRef.current?.focus();
        return;
      }
      if (e.key === 'Tab' && focusables && focusables.length > 0) {
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMenuOpen(false);
    scrollToSection(href);
  };

  return (
    <header
      className={`fixed top-0 right-0 left-0 z-50 transition-transform duration-300 ${
        hidden ? '-translate-y-full' : 'translate-y-0'
      }`}
      style={{ paddingTop: 'var(--safe-top)' }}
    >
      <div
        className={`border-b transition-colors duration-300 ${
          scrolled || menuOpen
            ? 'border-white/10 bg-obsidian/88 backdrop-blur-xl'
            : 'border-transparent bg-obsidian/45 backdrop-blur-sm'
        }`}
      >
        <div className="mx-auto flex h-[68px] max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <a
            href="#home"
            onClick={(e) => handleNavClick(e, '#home')}
            className="flex shrink-0 items-center gap-3 whitespace-nowrap rounded-lg py-1 focus-visible:outline-cerulean"
            aria-label={`${siteConfig.brandName} — Return to top`}
          >
            <img
              src={logoLightSrc}
              alt={`${siteConfig.legalDisplayName} logo`}
              width={168}
              height={42}
              className="h-8 w-auto object-contain sm:h-9"
            />
          </a>

          <nav
            ref={navRef}
            aria-label="Primary navigation"
            className="relative hidden items-center gap-2.5 lg:flex xl:gap-5"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.id}
                  href={link.href}
                  data-nav-id={link.id}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className={`relative whitespace-nowrap py-2 text-xs xl:text-sm font-medium tracking-wide transition-colors ${
                    isActive ? 'text-champagne-soft' : 'text-chalk-muted hover:text-chalk'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
            <span
              ref={indicatorRef}
              aria-hidden="true"
              className={`pointer-events-none absolute bottom-0 left-0 h-[1.5px] w-[100px] origin-left bg-champagne ${
                reducedMotion ? '' : 'transition-[transform,opacity] duration-300 ease-out'
              }`}
              style={{ opacity: 0, transform: 'translate3d(0,0,0) scaleX(0)' }}
            />
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <a
              href={buildWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-champagne/50 bg-cobalt px-4 py-2 text-xs font-semibold tracking-wide text-white transition hover:bg-cobalt-light sm:inline-flex lg:px-5"
            >
              <MessageCircle className="h-4 w-4 text-cerulean" aria-hidden="true" />
              <span>WhatsApp Enquiry</span>
            </a>

            <button
              ref={toggleBtnRef}
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-panel"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-obsidian-elevated/90 text-chalk transition hover:border-champagne/60 lg:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile slide-down drawer */}
      <div
        id="mobile-nav-panel"
        ref={mobilePanelRef}
        hidden={!menuOpen}
        className={`border-b border-white/10 bg-obsidian/96 px-4 pt-3 pb-6 backdrop-blur-xl lg:hidden ${
          menuOpen ? 'block' : 'hidden'
        }`}
      >
        <div className="flex flex-col gap-1">
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={link.href}
              onClick={(e) => handleNavClick(e, link.href)}
              className={`flex min-h-[48px] items-center justify-between rounded-xl px-4 text-base font-medium transition ${
                activeSection === link.id
                  ? 'bg-white/10 text-champagne-soft'
                  : 'text-chalk hover:bg-white/5'
              }`}
            >
              <span>{link.label}</span>
              <span className="h-1.5 w-1.5 rounded-full bg-champagne/50" aria-hidden="true" />
            </a>
          ))}
        </div>
        <a
          href={buildWhatsAppUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-cobalt px-5 text-sm font-semibold text-white transition hover:bg-cobalt-light"
        >
          <MessageCircle className="h-4 w-4 text-cerulean" aria-hidden="true" />
          WhatsApp Enquiry ({siteConfig.phoneDisplay})
        </a>
      </div>
    </header>
  );
}
