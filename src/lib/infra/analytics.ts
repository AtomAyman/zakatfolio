import { resolveAppEnv } from './app-env';

type EnvLike = Record<string, string | undefined>;

/** Where the Cloudflare Web Analytics beacon loads from and reports to. */
export const CF_ANALYTICS_SCRIPT = 'https://static.cloudflareinsights.com/beacon.min.js';
export const CF_ANALYTICS_SCRIPT_ORIGIN = 'https://static.cloudflareinsights.com';
export const CF_ANALYTICS_REPORT_ORIGIN = 'https://cloudflareinsights.com';

/**
 * The cookieless page-view counter (Cloudflare Web Analytics) runs only in
 * production, and only once NEXT_PUBLIC_CF_ANALYTICS_TOKEN is set. Returns the
 * site token, or null when the counter is off. Never sees amounts: it loads on
 * public pages only, not the signed-in app.
 */
export function cfAnalyticsToken(env: EnvLike): string | null {
    const token = env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN?.trim();
    if (!token || resolveAppEnv(env) !== 'production') return null;
    return token;
}
