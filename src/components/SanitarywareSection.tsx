import { useRef } from 'react';
import gsap from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { useGSAP } from '@gsap/react';
import { SANITARYWARE_CATEGORIES, SPACE_APPLICATIONS } from '../data/catalog';
import { useReveal } from '../motion/useReveal';
import { useStudioStore } from '../store/useStudioStore';
import { MOTION_EASES } from '../motion/tokens';
import { SpotlightCard } from './SpotlightCard';
import { type ResponsiveImageAsset } from '../types/media';

interface SanitarywareSectionProps {
  lifestyleImages?: Record<string, ResponsiveImageAsset>;
}

function SanitaryLineArt({ type }: { type: 'wall-hung' | 'basin' | 'one-piece' }) {
  if (type === 'wall-hung') {
    return (
      <svg
        viewBox="0 0 180 120"
        className="h-28 w-full text-cobalt"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="porcelainFillA" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0A4DA1" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#1DB5E8" stopOpacity="0.04" />
          </linearGradient>
        </defs>
        <line data-draw x1="28" y1="16" x2="28" y2="104" stroke="#C8A96A" strokeWidth="1.6" />
        <path
          data-draw
          d="M28 46 H128 C142 46 146 58 140 72 C132 88 106 94 74 94 H28 Z"
          stroke="currentColor"
          strokeWidth="2"
          fill="url(#porcelainFillA)"
        />
        <line data-draw x1="28" y1="54" x2="132" y2="54" stroke="#1DB5E8" strokeWidth="1.4" />
        <rect data-draw x="42" y="24" width="22" height="14" rx="2" stroke="#C8A96A" strokeWidth="1.4" />
      </svg>
    );
  }

  if (type === 'basin') {
    return (
      <svg
        viewBox="0 0 180 120"
        className="h-28 w-full text-cobalt"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="porcelainFillB" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1DB5E8" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#0A4DA1" stopOpacity="0.03" />
          </linearGradient>
        </defs>
        <line data-draw x1="20" y1="88" x2="160" y2="88" stroke="#C8A96A" strokeWidth="1.8" />
        <path
          data-draw
          d="M36 52 H144 L132 82 C128 86 118 88 90 88 C62 88 52 86 48 82 Z"
          stroke="currentColor"
          strokeWidth="2"
          fill="url(#porcelainFillB)"
        />
        <path
          data-draw
          d="M90 50 V26 C90 20 100 18 104 24 C106 27 104 33 102 35"
          stroke="#1DB5E8"
          strokeWidth="2"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 180 120"
      className="h-28 w-full text-cobalt"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="porcelainFillC" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0A4DA1" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#C8A96A" stopOpacity="0.06" />
        </linearGradient>
      </defs>
      <line data-draw x1="20" y1="100" x2="160" y2="100" stroke="#C8A96A" strokeWidth="1.6" />
      <path
        data-draw
        d="M42 26 H76 V54 H134 C144 54 146 66 138 78 C128 90 108 94 98 100 H42 Z"
        stroke="currentColor"
        strokeWidth="2"
        fill="url(#porcelainFillC)"
      />
      <line data-draw x1="42" y1="36" x2="76" y2="36" stroke="#1DB5E8" strokeWidth="1.4" />
      <line data-draw x1="76" y1="62" x2="136" y2="62" stroke="#1DB5E8" strokeWidth="1.4" />
    </svg>
  );
}

export function SanitarywareSection({ lifestyleImages }: SanitarywareSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useStudioStore((s) => s.reducedMotion);
  useReveal(sectionRef);

  useGSAP(
    () => {
      const root = sectionRef.current;
      if (!root || reducedMotion) return;

      const paths = root.querySelectorAll('[data-draw]');
      if (!paths.length) return;

      try {
        gsap.registerPlugin(DrawSVGPlugin);
        gsap.fromTo(
          paths,
          { drawSVG: '0%' },
          {
            drawSVG: '100%',
            duration: 1.2,
            stagger: 0.08,
            ease: MOTION_EASES.slabSettleName,
            scrollTrigger: {
              trigger: root,
              start: 'top 76%',
              once: true,
            },
          },
        );
      } catch {
        // Leave strokes visible if DrawSVGPlugin cannot initialize in tests.
      }
    },
    { scope: sectionRef, dependencies: [reducedMotion] },
  );

  return (
    <section
      id="sanitaryware"
      ref={sectionRef}
      className="relative bg-porcelain-alt py-20 text-ink-dark sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10">
        <div className="max-w-2xl">
          <p data-reveal="eyebrow" className="eyebrow text-cobalt">
            Tiles • Sanitary • Design
          </p>
          <div className="split-line-mask mt-3">
            <h2 data-reveal="heading" className="display-section text-ink-dark">
              Sanitaryware &amp; Architectural Spaces
            </h2>
          </div>
          <div
            data-reveal="rule"
            className="mt-4 h-px w-28 bg-gradient-to-r from-cobalt via-champagne to-transparent"
          />
          <p data-reveal="body" className="mt-4 text-base leading-relaxed text-ink-muted">
            Coordinated vitrified tiles and sanitaryware silhouettes for calm residences,
            commercial interiors, boutique hospitality, and turnkey architectural projects.
          </p>
        </div>

        {/* Abstract SVG Line-Art Sanitaryware Categories (No fabricated model numbers) */}
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {SANITARYWARE_CATEGORIES.map((item) => (
            <SpotlightCard
              key={item.id}
              dataReveal="card"
              className="flex flex-col rounded-2xl border border-porcelain-line bg-white p-6 shadow-sm"
            >
              <div className="relative z-10 mb-4 rounded-xl border border-porcelain-line/80 bg-porcelain p-4">
                <SanitaryLineArt type={item.illustration} />
              </div>
              <h3 className="display-card relative z-10 text-ink-dark">{item.title}</h3>
              <p className="relative z-10 mt-2 text-sm leading-relaxed text-ink-muted">
                {item.summary}
              </p>
              <p className="relative z-10 mt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted/80">
                Abstract category illustration — contact showroom for current models
              </p>
            </SpotlightCard>
          ))}
        </div>

        {/* Architectural Space Applications with Illustrative Lifestyle Visuals */}
        <div className="mt-14">
          <p className="eyebrow mb-6 text-cobalt">Space Applications</p>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {SPACE_APPLICATIONS.map((space) => {
              const asset = lifestyleImages?.[space.lifestyleKey];
              return (
                <article
                  key={space.id}
                  data-reveal="card"
                  className="group flex flex-col overflow-hidden rounded-2xl border border-porcelain-line bg-white shadow-sm"
                >
                  <figure className="relative">
                    <div
                      data-reveal="image"
                      className="relative aspect-[16/10] w-full overflow-hidden bg-obsidian"
                    >
                      {asset ? (
                        <picture>
                          <source type="image/avif" srcSet={`${asset.avif1200} 1200w`} sizes="(max-width: 639px) 100vw, (max-width: 1279px) 50vw, 25vw" />
                          <source
                            type="image/webp"
                            srcSet={`${asset.webp768} 768w, ${asset.webp1200} 1200w`}
                            sizes="(max-width: 639px) 100vw, (max-width: 1279px) 50vw, 25vw"
                          />
                          <img
                            src={asset.jpg1200}
                            alt={`Illustrative ${space.title} architectural interior`}
                            width={asset.width}
                            height={asset.height}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                          />
                        </picture>
                      ) : (
                        <div className="h-full w-full bg-gradient-to-br from-obsidian via-obsidian-elevated to-cobalt/40" />
                      )}
                    </div>
                    <figcaption className="border-b border-porcelain-line bg-porcelain/90 px-3 py-1.5 text-[10px] font-medium text-ink-muted">
                      Illustrative visualization — not a D-Tile product photograph
                    </figcaption>
                  </figure>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="display-card text-ink-dark">{space.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">{space.summary}</p>
                    <div className="mt-4 flex flex-wrap gap-1.5 pt-2">
                      {space.keySurfaces.map((s) => (
                        <span
                          key={s}
                          className="rounded-md border border-porcelain-line bg-porcelain px-2.5 py-1 font-mono text-[10px] text-ink-dark"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
