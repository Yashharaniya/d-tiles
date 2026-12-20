import { useRef } from 'react';
import { CheckCircle2, MapPin } from 'lucide-react';
import { siteConfig } from '../config/siteConfig';
import { useReveal } from '../motion/useReveal';

interface AboutLeadershipSectionProps {
  founderImageSrc: string;
}

const COMMITMENTS = [
  {
    title: 'Morbi Manufacturing Hub Supply',
    copy: 'Located directly on Jetpar Road in Morbi, Gujarat — giving architects and buyers direct access to current vitrified collections.',
  },
  {
    title: 'Rectified Format Precision',
    copy: 'Consistent 600×1200 mm, 800×1600 mm, and 1200×2400 mm sizing engineered for clean minimal grout lines.',
  },
  {
    title: 'Dense Low-Absorption Body',
    copy: 'Vitrified porcelain composition crafted for moisture-prone rooms, lobbies, terraces, and high-traffic commercial floors.',
  },
] as const;

export function AboutLeadershipSection({ founderImageSrc }: AboutLeadershipSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  useReveal(sectionRef);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative bg-obsidian py-20 text-chalk sm:py-24 lg:py-28"
    >
      <div className="mx-auto grid max-w-[1600px] items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:px-10">
        {/* Leadership / Showroom Portrait */}
        <div className="lg:col-span-5">
          <figure className="relative mx-auto max-w-[480px] lg:max-w-none">
            <div
              data-reveal="image"
              className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-champagne/35 bg-obsidian-elevated shadow-2xl"
            >
              <img
                src={founderImageSrc}
                alt={`${siteConfig.leadership.name}, ${siteConfig.leadership.role} at ${siteConfig.brandName}`}
                width={960}
                height={603}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-center"
              />
            </div>
            <figcaption className="mt-4 flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-obsidian-elevated p-4">
              <div>
                <p className="font-display text-2xl font-medium text-chalk">
                  {siteConfig.leadership.name}
                </p>
                <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.18em] text-champagne-soft">
                  {siteConfig.leadership.role}
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-cerulean/35 bg-cerulean/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-cerulean">
                <MapPin className="h-3 w-3" aria-hidden="true" />
                Morbi
              </span>
            </figcaption>
          </figure>
        </div>

        {/* Brand Story & Commitments */}
        <div className="lg:col-span-7">
          <p data-reveal="eyebrow" className="eyebrow text-champagne">
            About {siteConfig.brandName}
          </p>
          <div className="split-line-mask mt-3">
            <h2 data-reveal="heading" className="display-section text-chalk">
              Architectural Clarity from Morbi, Gujarat
            </h2>
          </div>
          <div
            data-reveal="rule"
            className="mt-4 h-px w-28 bg-gradient-to-r from-champagne via-cerulean/70 to-transparent"
          />
          <p data-reveal="body" className="mt-5 max-w-[62ch] text-base leading-relaxed text-chalk-muted sm:text-lg">
            {siteConfig.legalDisplayName} brings curated {siteConfig.businessScope.toLowerCase()} to
            homeowners, interior designers, builders, and project buyers directly from{' '}
            {siteConfig.address.city}, {siteConfig.address.state}. Every surface style balances
            dependable vitrified performance with calm architectural restraint.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            {COMMITMENTS.map((item) => (
              <div
                key={item.title}
                data-reveal="card"
                className="rounded-2xl border border-white/10 bg-obsidian-elevated p-5"
              >
                <CheckCircle2 className="h-5 w-5 text-champagne" aria-hidden="true" />
                <h3 className="mt-3 text-sm font-semibold text-chalk">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-chalk-muted">{item.copy}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
