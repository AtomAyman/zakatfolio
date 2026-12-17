import { createClient } from '@libsql/client';
import { describe, expect, it } from 'vitest';
import { checkRateLimit, memoryRateLimitStore, tursoRateLimitStore, type RateLimitStore } from './rate-limit';

const rule = { name: 'test', limit: 3, windowSeconds: 60 };
const T0 = Date.UTC(2026, 11, 9, 12, 0, 0);

async function exercise(store: RateLimitStore) {
    const results = [];
    for (let i = 0; i < 4; i++) results.push(await checkRateLimit(rule, 'a@example.com', store, T0 + i * 1000));
    expect(results.map((r) => r.ok)).toEqual([true, true, true, false]);
    expect(results[3].remaining).toBe(0);
    expect(results[3].retryAfter).toBe(57);
    // Another subject has its own count.
    expect((await checkRateLimit(rule, 'b@example.com', store, T0)).ok).toBe(true);
    // Subjects are case-insensitive.
    expect((await checkRateLimit(rule, 'A@Example.com', store, T0 + 5000)).ok).toBe(false);
    // A new window starts fresh.
    expect((await checkRateLimit(rule, 'a@example.com', store, T0 + 61_000)).ok).toBe(true);
}

describe('checkRateLimit', () => {
    it('limits per window in memory', async () => {
        await exercise(memoryRateLimitStore());
    });

    it('limits per window in libSQL', async () => {
        await exercise(tursoRateLimitStore(createClient({ url: ':memory:' })));
    });

    it('an older window (clock behind) adds to the newer count instead of resetting it', async () => {
        for (const store of [memoryRateLimitStore(), tursoRateLimitStore(createClient({ url: ':memory:' }))]) {
            await checkRateLimit(rule, 'a', store, T0 + 61_000);
            await checkRateLimit(rule, 'a', store, T0 + 62_000);
            // Before: this reset the stored count to 1 for the older window.
            const late = await checkRateLimit(rule, 'a', store, T0 + 59_000);
            expect(late.remaining).toBe(0);
            expect((await checkRateLimit(rule, 'a', store, T0 + 63_000)).ok).toBe(false);
        }
    });

    it('a null store uses the shared store, so the count carries over', async () => {
        const first = await checkRateLimit({ ...rule, name: 'shared' }, 'z', null, T0);
        const second = await checkRateLimit({ ...rule, name: 'shared' }, 'z', null, T0 + 1000);
        expect(second.remaining).toBe(first.remaining - 1);
    });

    it('allows the request when the store fails', async () => {
        const broken: RateLimitStore = { hit: async () => { throw new Error('down'); } };
        expect((await checkRateLimit(rule, 'a', broken, T0)).ok).toBe(true);
    });
});
