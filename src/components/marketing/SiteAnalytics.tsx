'use client';

/**
 * Cookieless page-view counts for the public website (Vercel Web Analytics).
 *
 * Privacy is the product, so this is deliberately narrow:
 * - Public pages only. The signed-in app (/dashboard) and the API are never
 *   counted, so nothing about anyone's Zakat, figures or use of the app is sent.
 * - Only the path is sent: query strings and #fragments are stripped, so
 *   nothing a link carries (sign-in state, search terms) leaves the page.
 * - Visitors whose browser sends Global Privacy Control are not counted.
 * - No cookies and no browser storage: the script is served from our own
 *   domain (/_vercel/insights) and only reports a page view.
 *
 * The cookie policy and privacy policy describe exactly this. Change them
 * together with this file.
 */
import { Analytics } from '@vercel/analytics/next';
import { redact } from './analytics-filter';

const globalPrivacyControl = () =>
    typeof navigator !== 'undefined' && (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

export function SiteAnalytics() {
    return <Analytics beforeSend={(event) => redact(event, globalPrivacyControl())} />;
}
