/**
 * Facts about the website that more than one page uses. Change them here,
 * not in the pages.
 *
 * If Zakatfolio is registered as a company, put its legal name in
 * LEGAL.entity: the privacy policy and terms name it as the operator.
 */
export const SITE = {
    /**
     * The public address. Canonical links, the sitemap and structured data
     * always point here, even on preview deployments (which are not indexed).
     */
    url: (process.env.NEXT_PUBLIC_SITE_URL || 'https://zakatfolio.com').replace(/\/$/, ''),
    /**
     * Official profiles elsewhere (LinkedIn, X, GitHub, Product Hunt, Wikidata...).
     * Add each one as it is created: search engines and AI assistants use these
     * links to tell that they all belong to the same Zakatfolio.
     */
    sameAs: [
        'https://www.linkedin.com/company/zakatfolio',
        'https://www.instagram.com/zakatfolio',
        'https://x.com/zakatfolio',
    ] as string[],
    /** One inbox for support, privacy, press and security; the subject line routes it. */
    email: 'salaam@zakatfolio.com',
    /** Date shown on the privacy policy, terms and cookie policy. */
    legalUpdated: '14 December 2026',
} as const;

/** Where Zakatfolio is based: shown on the contact page and legal pages, and in structured data. */
export const ADDRESS = {
    street: '2308 Randolph Ave',
    city: 'Windsor',
    region: 'ON',
    postalCode: 'N9E 3X4',
    country: 'Canada',
    countryCode: 'CA',
} as const;

export const ADDRESS_LINE = `${ADDRESS.street}, ${ADDRESS.city}, ${ADDRESS.region} ${ADDRESS.postalCode}, ${ADDRESS.country}`;

export const LEGAL = {
    /** Who runs Zakatfolio, as named in the privacy policy and terms. */
    entity: `Zakatfolio, ${ADDRESS_LINE}`,
    /** The law that governs the terms. */
    governingLaw: 'the laws of the Province of Ontario and the federal laws of Canada that apply there, and the courts of Ontario',
} as const;

export const mailto = (subject: string) => `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}`;

/** localStorage key that remembers the cookie notice was dismissed. */
export const COOKIE_NOTICE_KEY = 'zf.cookieNotice';
