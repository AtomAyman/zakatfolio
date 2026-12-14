import { describe, expect, it } from 'vitest';
import { isCounted, redact } from './analytics-filter';

const ev = (url: string) => ({ type: 'pageview' as const, url });

describe('site analytics privacy filter', () => {
    it('never counts the signed-in app or the API', () => {
        expect(redact(ev('https://zakatfolio.com/dashboard'))).toBeNull();
        expect(redact(ev('https://zakatfolio.com/dashboard/assets?year=2026'))).toBeNull();
        expect(redact(ev('https://zakatfolio.com/api/auth/callback/google?code=abc'))).toBeNull();
        expect(isCounted('/dashboards-guide')).toBe(true);
    });

    it('sends only the path of public pages', () => {
        expect(redact(ev('https://zakatfolio.com/help/nisab?q=gold#top'))?.url).toBe('https://zakatfolio.com/help/nisab');
        expect(redact(ev('https://zakatfolio.com/'))?.url).toBe('https://zakatfolio.com/');
    });

    it('sends nothing when the browser asks not to be tracked (Global Privacy Control)', () => {
        expect(redact(ev('https://zakatfolio.com/'), true)).toBeNull();
    });

    it('sends nothing for a URL it cannot read', () => {
        expect(redact(ev('not a url'))).toBeNull();
    });
});
