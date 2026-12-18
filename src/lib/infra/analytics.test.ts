import { describe, expect, it } from 'vitest';
import { cfAnalyticsToken } from './analytics';

describe('cfAnalyticsToken', () => {
    it('is off until a token is set', () => {
        expect(cfAnalyticsToken({ VERCEL_ENV: 'production' })).toBeNull();
        expect(cfAnalyticsToken({ VERCEL_ENV: 'production', NEXT_PUBLIC_CF_ANALYTICS_TOKEN: '  ' })).toBeNull();
    });

    it('runs in production only', () => {
        const token = { NEXT_PUBLIC_CF_ANALYTICS_TOKEN: 'abc123' };
        expect(cfAnalyticsToken({ ...token, VERCEL_ENV: 'production' })).toBe('abc123');
        expect(cfAnalyticsToken({ ...token, VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'staging' })).toBeNull();
        expect(cfAnalyticsToken({ ...token, VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'dev' })).toBeNull();
        expect(cfAnalyticsToken(token)).toBeNull();
    });
});
