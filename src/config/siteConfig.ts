export interface LeadershipProfile {
  name: string;
  role: string;
  sourceNote: string;
}

export interface SiteConfig {
  brandName: string;
  legalDisplayName: string;
  tagline: string;
  businessScope: string;
  domain: string;
  canonicalUrl: string;
  alternateUrl: string;
  phoneDisplay: string;
  phoneE164: string;
  telHref: string;
  whatsappDigits: string;
  whatsappBaseUrl: string;
  email: string;
  mailtoHref: string;
  address: {
    line1: string;
    line2: string;
    city: string;
    postalCode: string;
    state: string;
    country: string;
    full: string;
    mapsUrl: string;
  };
  hours: string;
  /**
   * TODO(client-confirm): Supplied in cutomerdata/IG.txt (added 2026-12-20).
   * Set to null to omit Instagram link cleanly across UI & JSON-LD sameAs.
   */
  instagramUrl: string | null;
  instagramHandle: string | null;
  /**
   * TODO(client-confirm): Leadership identity differs between client sources:
   * - Printed visiting card PDF (page 2): "Dhruvin Patel" — "Managing Director"
   * - Showroom portrait desk nameplate: "Dhruvin Chadasaniya" — "Founder & Owner"
   * Default matches the official printed visiting card per specification.
   * Switch `activeLeadershipKey` to 'showroomNameplate' after client confirmation.
   */
  leadership: LeadershipProfile;
  leadershipOptions: {
    visitingCard: LeadershipProfile;
    showroomNameplate: LeadershipProfile;
  };
  marqueeItems: readonly string[];
  heroSpecs: readonly {
    value: string;
    numericTarget?: number;
    suffix?: string;
    label: string;
  }[];
}

const LEADERSHIP_OPTIONS = {
  visitingCard: {
    name: 'Dhruvin Patel',
    role: 'Managing Director',
    sourceNote: 'Official printed visiting card',
  },
  showroomNameplate: {
    name: 'Dhruvin Chadasaniya',
    role: 'Founder & Owner',
    sourceNote: 'Showroom portrait desk nameplate',
  },
} satisfies SiteConfig['leadershipOptions'];

const ADDRESS_FULL =
  'F-9, Dhyey Complex, Near Pipli Village, Jetpar Road, Morbi - 363642 (Gujarat)';

export const siteConfig: SiteConfig = {
  brandName: 'D-Tile',
  legalDisplayName: 'D-TILE SANITARYWARE',
  tagline: 'Tiles • Sanitary • Design',
  businessScope: 'Vitrified Tiles & Sanitaryware',
  domain: 'd-tile.in',
  canonicalUrl: 'https://d-tile.in/',
  alternateUrl: 'https://www.d-tile.in/',
  phoneDisplay: '+91 93279 53965',
  phoneE164: '+91-93279-53965',
  telHref: 'tel:+919327953965',
  whatsappDigits: '919327953965',
  whatsappBaseUrl: 'https://wa.me/919327953965',
  // CRITICAL: Exact client-verified spelling — do NOT auto-correct "dtilesanitry".
  email: 'dtilesanitry@gmail.com',
  mailtoHref: 'mailto:dtilesanitry@gmail.com',
  address: {
    line1: 'F-9, Dhyey Complex, Near Pipli Village',
    line2: 'Jetpar Road',
    city: 'Morbi',
    postalCode: '363642',
    state: 'Gujarat',
    country: 'IN',
    full: ADDRESS_FULL,
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `D-Tile Sanitaryware, ${ADDRESS_FULL}`,
    )}`,
  },
  hours: 'Monday – Saturday, 9:30 AM – 7:00 PM',
  // Sourced from verified client file cutomerdata/IG.txt (tracking params stripped).
  instagramUrl: 'https://www.instagram.com/d_tile_',
  instagramHandle: '@d_tile_',
  leadership: LEADERSHIP_OPTIONS.visitingCard,
  leadershipOptions: LEADERSHIP_OPTIONS,
  marqueeItems: [
    'Vitrified Tiles',
    'Sanitaryware',
    'Morbi, Gujarat',
    '600×1200 mm',
    '800×1600 mm',
    '1200×2400 mm',
    'Tiles • Sanitary • Design',
  ],
  heroSpecs: [
    { value: '600×1200+ mm', label: 'Large-Format Sizes' },
    { value: '4', numericTarget: 4, label: 'Surface Finishes' },
    { value: 'Morbi, Gujarat', label: 'Showroom Supply' },
  ],
};

export interface WhatsAppEnquiryPayload {
  name?: string;
  contact?: string;
  collectionName?: string;
  finishName?: string;
  sizeLabel?: string;
  viewModeLabel?: string;
  message?: string;
}

export function buildWhatsAppUrl(payload: WhatsAppEnquiryPayload = {}): string {
  const lines: string[] = ['Hello D-Tile, I would like to enquire about your tiles and sanitaryware.'];

  if (payload.name?.trim()) lines.push(`Name: ${payload.name.trim()}`);
  if (payload.contact?.trim()) lines.push(`Phone/Email: ${payload.contact.trim()}`);
  if (payload.collectionName?.trim()) lines.push(`Surface Preset: ${payload.collectionName.trim()}`);
  if (payload.finishName?.trim()) lines.push(`Finish: ${payload.finishName.trim()}`);
  if (payload.sizeLabel?.trim()) lines.push(`Format Size: ${payload.sizeLabel.trim()}`);
  if (payload.viewModeLabel?.trim()) lines.push(`Preview Mode: ${payload.viewModeLabel.trim()}`);
  if (payload.message?.trim()) lines.push(`Requirement: ${payload.message.trim()}`);

  const text = encodeURIComponent(lines.join('\n'));
  return `${siteConfig.whatsappBaseUrl}?text=${text}`;
}

export function buildMailtoUrl(payload: WhatsAppEnquiryPayload = {}): string {
  const subject = encodeURIComponent(
    payload.collectionName
      ? `D-Tile Enquiry — ${payload.collectionName} (${payload.sizeLabel ?? 'Catalogue'})`
      : 'D-Tile Website Enquiry',
  );
  const lines: string[] = ['Hello D-Tile Team,', ''];
  if (payload.name?.trim()) lines.push(`Name: ${payload.name.trim()}`);
  if (payload.contact?.trim()) lines.push(`Phone/Email: ${payload.contact.trim()}`);
  if (payload.collectionName?.trim()) lines.push(`Surface Preset: ${payload.collectionName.trim()}`);
  if (payload.finishName?.trim()) lines.push(`Finish: ${payload.finishName.trim()}`);
  if (payload.sizeLabel?.trim()) lines.push(`Format Size: ${payload.sizeLabel.trim()}`);
  if (payload.message?.trim()) lines.push(`Requirement: ${payload.message.trim()}`);
  lines.push('', 'Sent via d-tile.in');
  return `${siteConfig.mailtoHref}?subject=${subject}&body=${encodeURIComponent(lines.join('\n'))}`;
}
