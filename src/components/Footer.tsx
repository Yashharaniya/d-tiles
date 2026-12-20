import { useRef } from 'react';
import { ArrowUp } from 'lucide-react';
import { InstagramIcon } from './InstagramIcon';
import { siteConfig } from '../config/siteConfig';
import { scrollToSection } from '../motion/useLenisGsap';
import { useReveal } from '../motion/useReveal';

interface FooterProps {
  logoLightSrc: string;
}

const FOOTER_LINKS = [
  { label: '3D Studio', href: '#studio' },
  { label: 'Collections', href: '#collections' },
  { label: 'Sanitaryware', href: '#sanitaryware' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
] as const;

export function Footer({ logoLightSrc }: FooterProps) {
  const footerRef = useRef<HTMLElement>(null);
  useReveal(footerRef);
  const year = new Date().getFullYear();

  return (
    <footer
      ref={footerRef}
      className="relative overflow-hidden border-t border-white/10 bg-obsidian text-chalk"
      style={{ paddingBottom: 'max(1.5rem, var(--safe-bottom))' }}
    >
      <div className="mx-auto max-w-[1600px] px-4 pt-14 pb-8 sm:px-6 lg:px-10">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <img
              src={logoLightSrc}
              alt={`${siteConfig.legalDisplayName} logo`}
              width={180}
              height={45}
              className="h-9 w-auto object-contain"
              loading="lazy"
            />
            <p className="mt-4 max-w-[44ch] text-sm leading-relaxed text-chalk-muted">
              {siteConfig.businessScope} — {siteConfig.address.full}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-champagne-soft">
              <a href={siteConfig.telHref} className="hover:text-white">
                {siteConfig.phoneDisplay}
              </a>
              <span aria-hidden="true" className="text-white/25">•</span>
              <a href={siteConfig.mailtoHref} className="break-all hover:text-white">
                {siteConfig.email}
              </a>
            </div>
          </div>

          <div className="md:col-span-4">
            <p className="eyebrow text-[10px] text-champagne">Explore</p>
            <ul className="mt-4 grid grid-cols-2 gap-2.5 text-sm">
              {FOOTER_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection(link.href);
                    }}
                    className="inline-flex min-h-[36px] items-center text-chalk-muted transition hover:text-champagne-soft"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              {siteConfig.instagramUrl && (
                <li>
                  <a
                    href={siteConfig.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1.5 text-chalk-muted transition hover:text-champagne-soft"
                  >
                    <InstagramIcon className="h-3.5 w-3.5" />
                    Instagram
                  </a>
                </li>
              )}
            </ul>
          </div>

          <div className="flex flex-col items-start justify-between gap-4 md:col-span-3 md:items-end">
            <button
              type="button"
              onClick={() => scrollToSection('#home')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/15 bg-obsidian-elevated px-5 text-xs font-semibold tracking-wide text-chalk transition hover:border-champagne hover:text-champagne-soft"
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
              Back to top
            </button>
          </div>
        </div>

        {/* Oversized D-Tile wordmark finale */}
        <div className="mt-12 overflow-hidden border-t border-white/10 pt-6">
          <div className="split-line-mask">
            <p
              data-reveal="heading"
              aria-hidden="true"
              className="select-none bg-gradient-to-r from-chalk/22 via-champagne/42 to-cerulean/26 bg-clip-text font-display text-[clamp(3.6rem,14vw,11.5rem)] leading-[0.86] font-semibold tracking-[0.06em] text-transparent uppercase"
            >
              {siteConfig.brandName}
            </p>
          </div>

          <div className="mt-6 flex flex-col justify-between gap-3 text-xs text-chalk-muted sm:flex-row sm:items-center sm:pr-20">
            <p>
              &copy; {year} {siteConfig.legalDisplayName} (
              <a
                href={siteConfig.canonicalUrl}
                className="text-chalk underline decoration-champagne/60 underline-offset-4 hover:text-champagne-soft"
              >
                {siteConfig.domain}
              </a>
              ). All rights reserved.
            </p>
            <p>{siteConfig.tagline}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
