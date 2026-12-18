import Script from 'next/script';
import { CF_ANALYTICS_SCRIPT, cfAnalyticsToken } from '@/lib/infra/analytics';

/**
 * Cookieless page-view counter (Cloudflare Web Analytics): counts visits to
 * public pages. No cookies, no personal data, never on the signed-in app, so
 * it never sees amounts. Off unless production has NEXT_PUBLIC_CF_ANALYTICS_TOKEN.
 */
export default function Analytics() {
    const token = cfAnalyticsToken(process.env);
    if (!token) return null;
    return <Script src={CF_ANALYTICS_SCRIPT} data-cf-beacon={JSON.stringify({ token })} strategy="afterInteractive" />;
}
