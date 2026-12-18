import { afterEach, describe, expect, it, vi } from 'vitest';

function chart(price: number | null, time = 1765300000) {
    return {
        ok: true,
        json: async () => ({ chart: { result: [{ meta: price === null ? {} : { regularMarketPrice: price, regularMarketTime: time } }] } }),
    };
}

afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
});

describe('getMetalPrices', () => {
    it('refuses to fall back to an old price when silver is missing', async () => {
        vi.stubGlobal('fetch', vi.fn(async (url: string) => (url.includes('SI%3DF') ? chart(null) : chart(3772))));
        const { getMetalPrices, MetalPricesUnavailableError } = await import('./price-service');
        await expect(getMetalPrices()).rejects.toBeInstanceOf(MetalPricesUnavailableError);
    });

    it('labels prices with the market time, not the time of the request', async () => {
        vi.stubGlobal('fetch', vi.fn(async (url: string) => (url.includes('GC%3DF') ? chart(3772) : url.includes('SI%3DF') ? chart(46) : chart(1))));
        const { getMetalPrices } = await import('./price-service');
        const p = await getMetalPrices();
        expect(p.goldPerGram).toBeCloseTo(3772 / 31.1035, 4);
        expect(p.lastUpdated).toBe(new Date(1765300000 * 1000).toISOString());
    });
});

describe('second gold/silver source (gold-api.com)', () => {
    const spot = (price: number) => ({ ok: true, json: async () => ({ price, updatedAt: '2026-12-17T10:00:00Z' }) });

    it('uses gold-api.com when Yahoo fails (before: no Nisab for anyone)', async () => {
        vi.stubGlobal('fetch', vi.fn(async (url: string) => (url.includes('gold-api') ? spot(url.endsWith('XAU') ? 2650 : 31) : { ok: false, json: async () => ({}) })));
        const { getMetalPrices } = await import('./price-service');
        const p = await getMetalPrices();
        expect(p.goldPerGram).toBeCloseTo(2650 / 31.1035, 6);
        expect(p.silverPerGram).toBeCloseTo(31 / 31.1035, 6);
    });

    it('keeps Yahoo’s price when the two agree', async () => {
        vi.stubGlobal('fetch', vi.fn(async (url: string) =>
            url.includes('gold-api') ? spot(url.endsWith('XAU') ? 2650 : 31) : url.includes('GC%3DF') ? chart(2670) : url.includes('SI%3DF') ? chart(31.3) : chart(1)));
        const { getMetalPrices } = await import('./price-service');
        expect((await getMetalPrices()).goldPerGram).toBeCloseTo(2670 / 31.1035, 6);
    });

    it('gives no price when they disagree, rather than pick one', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.stubGlobal('fetch', vi.fn(async (url: string) =>
            url.includes('gold-api') ? spot(url.endsWith('XAU') ? 2650 : 31) : url.includes('GC%3DF') ? chart(2950) : url.includes('SI%3DF') ? chart(31.3) : chart(1)));
        const { getMetalPrices, MetalPricesUnavailableError } = await import('./price-service');
        await expect(getMetalPrices()).rejects.toBeInstanceOf(MetalPricesUnavailableError);
    });

    it('pickMetalQuote: tolerance is 4% for gold, 7% for silver', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const { pickMetalQuote } = await import('./price-service');
        const q = (price: number) => ({ price, time: null });
        expect(pickMetalQuote('gold', q(103.9), q(100))).toEqual(q(103.9));
        expect(pickMetalQuote('gold', q(104.1), q(100))).toBeNull();
        expect(pickMetalQuote('silver', q(106.9), q(100))).toEqual(q(106.9));
        expect(pickMetalQuote('silver', q(107.1), q(100))).toBeNull();
        expect(pickMetalQuote('gold', null, null)).toBeNull();
    });
});
