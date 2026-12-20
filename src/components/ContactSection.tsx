import { useRef, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { InstagramIcon } from './InstagramIcon';
import { buildMailtoUrl, buildWhatsAppUrl, siteConfig } from '../config/siteConfig';
import { FINISH_SPECS, SIZE_SPECS, getPresetById } from '../data/catalog';
import { useStudioStore } from '../store/useStudioStore';
import { useReveal } from '../motion/useReveal';
import { MagneticButton } from './MagneticButton';

export function ContactSection() {
  const sectionRef = useRef<HTMLElement>(null);
  useReveal(sectionRef);

  const selectedPreset = useStudioStore((s) => s.selectedPreset);
  const selectedFinish = useStudioStore((s) => s.selectedFinish);
  const selectedSize = useStudioStore((s) => s.selectedSize);
  const activePreset = getPresetById(selectedPreset);
  const activeFinish = FINISH_SPECS[selectedFinish];
  const activeSize = SIZE_SPECS[selectedSize];

  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  const buildSummary = () => ({
    name,
    contact,
    message,
    collectionName: activePreset.name,
    finishName: activeFinish.name,
    sizeLabel: activeSize.label,
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!name.trim() || !contact.trim() || !message.trim()) {
      setError('Please complete your name, phone or email, and requirement details.');
      return;
    }
    setError('');
    setSubmitted(true);
    const url = buildWhatsAppUrl(buildSummary());
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleCopyEnquiry = async () => {
    const text = [
      `D-Tile Enquiry`,
      `Name: ${name || 'Not provided'}`,
      `Contact: ${contact || 'Not provided'}`,
      `Studio Selection: ${activePreset.name} | ${activeFinish.name} | ${activeSize.label}`,
      `Requirement: ${message || 'Catalogue & pricing request'}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // Clipboard API may be unavailable on non-HTTPS previews; email link remains active.
    }
  };

  return (
    <section
      id="contact"
      ref={sectionRef}
      className="relative bg-porcelain py-20 text-ink-dark sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10">
        <div className="mb-12 max-w-2xl">
          <p data-reveal="eyebrow" className="eyebrow text-cobalt">
            Showroom &amp; Project Desk
          </p>
          <div className="split-line-mask mt-3">
            <h2 data-reveal="heading" className="display-section text-ink-dark">
              Visit or Enquire with{' '}
              <span className="whitespace-nowrap">{siteConfig.brandName}</span>
            </h2>
          </div>
          <div
            data-reveal="rule"
            className="mt-4 h-px w-28 bg-gradient-to-r from-cobalt via-champagne to-transparent"
          />
          <p data-reveal="body" className="mt-4 text-base leading-relaxed text-ink-muted">
            Reach our Morbi showroom directly for sample dispatches, format availability, and
            project quotations. No automated bots — enquiries go straight to WhatsApp or email.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Verified Contact Details Column */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            <a
              href={siteConfig.telHref}
              className="flex min-h-[68px] items-start gap-4 rounded-2xl border border-porcelain-line bg-white p-5 transition hover:border-cobalt hover:shadow-md"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cobalt/10 text-cobalt">
                <Phone className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                  Phone / WhatsApp
                </span>
                <span className="mt-0.5 block text-base font-semibold text-ink-dark">
                  {siteConfig.phoneDisplay}
                </span>
              </span>
            </a>

            <a
              href={siteConfig.mailtoHref}
              className="flex min-h-[68px] items-start gap-4 rounded-2xl border border-porcelain-line bg-white p-5 transition hover:border-cobalt hover:shadow-md"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cobalt/10 text-cobalt">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                  Email
                </span>
                <span className="mt-0.5 block break-all text-base font-semibold text-ink-dark">
                  {siteConfig.email}
                </span>
              </span>
            </a>

            <a
              href={siteConfig.address.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[68px] items-start gap-4 rounded-2xl border border-porcelain-line bg-white p-5 transition hover:border-cobalt hover:shadow-md"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-champagne/20 text-ink-dark">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                  <span>Showroom Address</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-cobalt" aria-hidden="true" />
                </span>
                <span className="mt-1 block break-words text-sm leading-relaxed font-medium text-ink-dark">
                  {siteConfig.address.full}
                </span>
              </span>
            </a>

            <div className="flex min-h-[64px] items-start gap-4 rounded-2xl border border-porcelain-line bg-white/75 p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-porcelain-alt text-ink-dark">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                  Showroom Hours
                </span>
                <span className="mt-0.5 block text-sm font-medium text-ink-dark">
                  {siteConfig.hours}
                </span>
              </div>
            </div>

            {/* Conditional Instagram slot — renders live link only when siteConfig.instagramUrl is set */}
            {siteConfig.instagramUrl ? (
              <a
                href={siteConfig.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[64px] items-center justify-between gap-4 rounded-2xl border border-porcelain-line bg-white p-5 transition hover:border-cobalt hover:shadow-md"
              >
                <span className="flex items-center gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-obsidian text-champagne-soft">
                    <InstagramIcon className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                      Instagram
                    </span>
                    <span className="mt-0.5 block text-sm font-semibold text-ink-dark">
                      {siteConfig.instagramHandle ?? siteConfig.instagramUrl}
                    </span>
                  </span>
                </span>
                <ExternalLink className="h-4 w-4 shrink-0 text-cobalt" aria-hidden="true" />
              </a>
            ) : (
              <div className="flex min-h-[60px] items-center gap-4 rounded-2xl border border-dashed border-porcelain-line bg-white/60 p-5 text-sm text-ink-muted">
                <InstagramIcon className="h-5 w-5 shrink-0" />
                <span>Instagram — Official handle coming soon</span>
              </div>
            )}
          </div>

          {/* Static-Friendly WhatsApp & Email Enquiry Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="flex flex-col gap-5 rounded-3xl border border-porcelain-line bg-white p-6 shadow-sm sm:p-8 lg:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-porcelain-line pb-4">
              <div>
                <h3 className="display-card text-ink-dark">Quick Project Enquiry</h3>
                <p className="mt-1 text-xs text-ink-muted">
                  Pre-filled with your current 3D Studio choice.
                </p>
              </div>
              <span className="rounded-full border border-champagne/45 bg-champagne/12 px-3 py-1 font-mono text-[11px] text-ink-dark">
                {activePreset.shortName} • {activeFinish.shortLabel} • {activeSize.widthMm}×
                {activeSize.heightMm}
              </span>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="group relative">
                <label
                  htmlFor="enquiry-name"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
                >
                  Full Name
                </label>
                <input
                  id="enquiry-name"
                  name="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  required
                  className="min-h-[48px] w-full border-b-2 border-porcelain-line bg-porcelain/45 px-3.5 py-2.5 text-ink-dark placeholder:text-ink-muted/65 focus:border-cobalt focus:outline-none"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] origin-left scale-x-0 bg-champagne transition-transform duration-300 group-focus-within:scale-x-100"
                />
              </div>

              <div className="group relative">
                <label
                  htmlFor="enquiry-contact"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
                >
                  Phone or Email
                </label>
                <input
                  id="enquiry-contact"
                  name="contact"
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="+91 or email address"
                  required
                  className="min-h-[48px] w-full border-b-2 border-porcelain-line bg-porcelain/45 px-3.5 py-2.5 text-ink-dark placeholder:text-ink-muted/65 focus:border-cobalt focus:outline-none"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] origin-left scale-x-0 bg-champagne transition-transform duration-300 group-focus-within:scale-x-100"
                />
              </div>
            </div>

            <div className="group relative">
              <label
                htmlFor="enquiry-message"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
              >
                Requirement Details
              </label>
              <textarea
                id="enquiry-message"
                name="message"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="e.g. Approximate area in sq ft, preferred finish, city, or sanitaryware requirements"
                required
                className="w-full resize-y border-b-2 border-porcelain-line bg-porcelain/45 px-3.5 py-3 text-ink-dark placeholder:text-ink-muted/65 focus:border-cobalt focus:outline-none"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] origin-left scale-x-0 bg-champagne transition-transform duration-300 group-focus-within:scale-x-100"
              />
            </div>

            {/* Reserved inline feedback slot so layout never shifts */}
            <div className="min-h-[24px]" role="status" aria-live="polite">
              {error && <p className="text-xs font-medium text-red-700">{error}</p>}
              {!error && submitted && (
                <p className="inline-flex items-center gap-2 text-xs font-semibold text-cobalt">
                  <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true">
                    <path
                      d="M4 10.5L8.2 14.7L16 6"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  WhatsApp enquiry composed — you can also email or copy below.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <MagneticButton
                type="submit"
                wipeColorClass="bg-cerulean/25"
                className="inline-flex min-h-[52px] flex-1 items-center justify-center rounded-full bg-cobalt px-6 text-sm font-semibold text-white shadow-md transition hover:bg-cobalt-light"
              >
                <MessageCircle className="h-4 w-4 text-cerulean" aria-hidden="true" />
                <span>Send via WhatsApp</span>
              </MagneticButton>

              <a
                href={buildMailtoUrl(buildSummary())}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-obsidian/20 bg-porcelain px-6 text-sm font-semibold text-ink-dark transition hover:border-cobalt hover:text-cobalt"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>Send via Email</span>
              </a>

              <button
                type="button"
                onClick={handleCopyEnquiry}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-porcelain-line bg-white px-5 text-sm font-medium text-ink-dark transition hover:border-champagne"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-cobalt" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Copy Enquiry</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
