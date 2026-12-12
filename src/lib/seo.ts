import type { FaqItem } from './faq-data';

const DEFAULT_SITE_URL = 'https://legaldocs.bd';

export function getSiteUrl(rawUrl: string | null = process.env.APP_URL ?? null): URL {
  if (rawUrl && /^https?:\/\//i.test(rawUrl.trim())) {
    try {
      return new URL(rawUrl.trim());
    } catch {
      return new URL(DEFAULT_SITE_URL);
    }
  }
  return new URL(DEFAULT_SITE_URL);
}

export function buildLegalServiceSchema(siteUrl: string = getSiteUrl().origin) {
  const normalizedBase = siteUrl.replace(/\/+$/, '');

  return {
    '@context': 'https://schema.org',
    '@type': ['ProfessionalService', 'LegalService'],
    '@id': `${normalizedBase}/#organization`,
    name: 'legaldocs.bd',
    url: normalizedBase,
    email: 'hello@legaldocs.bd',
    description:
      'Certified and standard document translation in 65+ languages with Notary Public attestation, MoFA e-Apostille assistance, and 24-hour digital delivery across Bangladesh.',
    areaServed: {
      '@type': 'Country',
      name: 'Bangladesh',
    },
    availableLanguage: [
      'Bengali',
      'English',
      'Arabic',
      'French',
      'German',
      'Spanish',
      'Italian',
      'Japanese',
    ],
    serviceType: [
      'Certified Document Translation',
      'Standard Document Translation',
      'Notary Public Attestation',
      'MoFA e-Apostille Assistance',
    ],
    priceRange: '৳250 - ৳650 per page',
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '4.9',
      bestRating: '5',
      ratingCount: '2400',
    },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Document Translation Services',
      itemListElement: [
        {
          '@type': 'Offer',
          name: 'Certified Translation with Notarization',
          description:
            'Word-for-word translation with signed Certificate of Translation Accuracy and Notary Public attestation for embassies, universities, and MoFA.',
          price: '650',
          priceCurrency: 'BDT',
          url: `${normalizedBase}/quote?type=certified`,
        },
        {
          '@type': 'Offer',
          name: 'Standard Translation',
          description:
            'Interpretive document translation delivered in editable DOCX and clean PDF format for business, research, or personal use.',
          price: '250',
          priceCurrency: 'BDT',
          url: `${normalizedBase}/quote?type=standard`,
        },
      ],
    },
  };
}

export function buildFaqPageSchema(items: readonly FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}
