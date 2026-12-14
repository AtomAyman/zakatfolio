/** The privacy filter for page-view counts (see SiteAnalytics.tsx). */
import type { BeforeSendEvent } from '@vercel/analytics';

/** Paths that are never counted. */
export const NOT_COUNTED = ['/dashboard', '/api'] as const;

export function isCounted(pathname: string): boolean {
    return !NOT_COUNTED.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** The event to send, or null to send nothing. */
export function redact(event: BeforeSendEvent, gpc = false): BeforeSendEvent | null {
    if (gpc) return null;
    let url: URL;
    try {
        url = new URL(event.url);
    } catch {
        return null;
    }
    if (!isCounted(url.pathname)) return null;
    url.search = '';
    url.hash = '';
    return { ...event, url: url.toString() };
}
