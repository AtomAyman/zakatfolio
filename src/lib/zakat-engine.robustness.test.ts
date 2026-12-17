/**
 * Robustness: what the engine does with input people (or a hand-edited Sheet)
 * can throw at it. Each fix states the before/after numbers (CLAUDE.md rule 5).
 * The property tests at the end run seeded random portfolios through the
 * invariants every result must keep.
 */
import { describe, it, expect } from 'vitest';
import { calculateAssetNetValue, calculateDashboard, calculateLiabilityDeduction, calculateNisab } from './zakat-engine';
import { percentOr } from './format';
import type { Asset, AssetType, Liability, PriceData, Settings } from './types';

const prices: PriceData = { goldPerGram: 100, silverPerGram: 1, exchangeRates: { USD: 1, CAD: 0.75, GBP: 1.25 }, lastUpdated: '' };
const S: Settings = { madhab: 'Hanafi', nisabStandard: 'Silver', calculationBasis: 'Hijri', baseCurrency: 'USD', isUnderRetirementAge: true };

let n = 0;
const A = (o: Partial<Asset>): Asset => ({
    id: `r${n++}`, zakatYear: '2026', type: 'Cash', name: 't', currency: 'USD', grossValue: 0,
    zakatMethod: 'Market', valuationPercent: 100, deductibleTaxPenalty: 0, netZakatableValue: 0, ...o,
});
const L = (o: Partial<Liability>): Liability => ({
    id: `r${n++}`, zakatYear: '2026', type: 'Other', name: 't', currency: 'USD', totalAmount: 0, monthlyPayment: 0, ...o,
});

describe('debts (Hanafi, 12 months of payments)', () => {
    it('never deducts more than is still owed', () => {
        // Balance 2,000, payments 500/month. Before: 12 × 500 = 6,000 deducted. After: 2,000.
        expect(calculateLiabilityDeduction([L({ totalAmount: 2000, monthlyPayment: 500 })], 'Hanafi', 'USD', prices.exchangeRates)).toBe(2000);
        // More than a year left: unchanged, 12 × 500 = 6,000.
        expect(calculateLiabilityDeduction([L({ totalAmount: 50000, monthlyPayment: 500 })], 'Hanafi', 'USD', prices.exchangeRates)).toBe(6000);
    });

    it('the cap applies to the principal part only, after interest', () => {
        // 12 × (500 − 200) = 3,600 < 5,000 owed: 3,600 (unchanged). Owed 3,000: capped at 3,000.
        expect(calculateLiabilityDeduction([L({ totalAmount: 5000, monthlyPayment: 500, monthlyInterest: 200 })], 'Hanafi', 'USD', prices.exchangeRates)).toBe(3600);
        expect(calculateLiabilityDeduction([L({ totalAmount: 3000, monthlyPayment: 500, monthlyInterest: 200 })], 'Hanafi', 'USD', prices.exchangeRates)).toBe(3000);
    });

    it('a negative debt deducts nothing (before: −5,000, which added 5,000 to Zakatable wealth)', () => {
        expect(calculateLiabilityDeduction([L({ totalAmount: -5000, isImmediate: true })], 'Hanafi', 'USD', prices.exchangeRates)).toBe(0);
        expect(calculateLiabilityDeduction([L({ totalAmount: -5000, isImmediate: true })], 'Shafi', 'USD', prices.exchangeRates)).toBe(0);
    });

    it('end to end: cash 10,000 and a 2,000 loan at 500/month gives Zakat on 8,000', () => {
        const d = calculateDashboard([A({ grossValue: 10000 })], [L({ totalAmount: 2000, monthlyPayment: 500 })], S, prices);
        // Before: 10,000 − 6,000 = 4,000 → 100. After: 8,000 → 200.
        expect(d.liabilityDeduction).toBe(2000);
        expect(d.zakatDue).toBeCloseTo(200, 6);
    });
});

describe('base currency with no exchange rate', () => {
    const pkr: Settings = { ...S, baseCurrency: 'PKR' };

    it('Nisab is unknown, not priced as if 1 PKR = 1 USD', () => {
        // Before: 612.36 (the USD figure read as PKR). After: NaN, i.e. not known.
        expect(calculateNisab('Silver', prices, 'PKR')).toBeNaN();
        expect(calculateNisab('Silver', prices, 'USD')).toBeCloseTo(612.36, 6);
    });

    it('no Zakat figure is given until a rate exists', () => {
        const d = calculateDashboard([A({ currency: 'PKR', grossValue: 100000 })], [], pkr, prices);
        // Before: above Nisab, Zakat due PKR 2,500 against a Nisab of "PKR 612". After: blocked.
        expect(d.pricesMissing).toBe(true);
        expect(d.isAboveNisab).toBe(false);
        expect(d.zakatDue).toBe(0);
        expect(d.nisabThreshold).toBe(0);
        expect(d.missingRates).toContain('PKR');
    });

    it('gold by weight in a base currency with no rate is not valued 1:1 either', () => {
        const v = calculateAssetNetValue(A({ type: 'Gold', weightGrams: 10, goldPurity: 24 }), pkr, prices.exchangeRates, prices);
        // Before: USD 1,000 shown as PKR 1,000. After: 0 (the base currency is listed as missing).
        expect(v.computedGrossInBase).toBe(0);
    });

    it('with the rate, PKR works as before', () => {
        const withPkr = { ...prices, exchangeRates: { ...prices.exchangeRates, PKR: 0.0036 } };
        expect(calculateNisab('Silver', withPkr, 'PKR')).toBeCloseTo(612.36 / 0.0036, 3);
    });
});

describe('bad amounts and percentages', () => {
    it('a negative holding counts as 0 for every type (before: a −8,000 trading stock cut wealth to 2,000)', () => {
        const d = calculateDashboard([A({ grossValue: 10000 }), A({ type: 'Stock', stockHoldingType: 'Short_Term', grossValue: -8000 })], [], S, prices);
        expect(d.netZakatableWealth).toBe(10000);
        expect(d.totalGrossAssets).toBe(10000);
    });

    it('NaN or a missing valuation % does not turn the total into NaN', () => {
        expect(calculateAssetNetValue(A({ grossValue: NaN }), S, prices.exchangeRates, prices).netZakatable).toBe(0);
        // Before: NaN. After: the 100% default.
        expect(calculateAssetNetValue(A({ grossValue: 1000, valuationPercent: undefined as unknown as number }), S, prices.exchangeRates, prices).netZakatable).toBe(1000);
        const d = calculateDashboard([A({ grossValue: NaN }), A({ grossValue: 1000 })], [], S, prices);
        expect(Number.isFinite(d.netZakatableWealth)).toBe(true);
        expect(d.netZakatableWealth).toBe(1000);
    });

    it('a Zakatable % above 100 is held to 100 (before: 150% made 1,000 of shares count as 1,500)', () => {
        const v = calculateAssetNetValue(A({ type: 'Stock', stockHoldingType: 'Long_Term', zakatMethod: 'Manual', grossValue: 1000, zakatableAssetPercent: 150 }), S, prices.exchangeRates, prices);
        expect(v.netZakatable).toBe(1000);
        expect(v.deductible).toBe(0);
        const neg = calculateAssetNetValue(A({ type: 'Stock', stockHoldingType: 'Long_Term', zakatMethod: 'Filings', grossValue: 1000, zakatableAssetPercent: -20 }), S, prices.exchangeRates, prices);
        expect(neg.netZakatable).toBe(0);
    });

    it('the asset form keeps a typed 0% (before: "0" became the 40% or 100% default)', () => {
        expect(percentOr('0', 40)).toBe(0);
        expect(percentOr('', 40)).toBe(40);
        expect(percentOr('  ', 100)).toBe(100);
        expect(percentOr('abc', 100)).toBe(100);
        expect(percentOr('35.5', 40)).toBe(35.5);
        expect(percentOr('250', 100)).toBe(100);
        expect(percentOr('-5', 100)).toBe(0);
    });
});

// ─── Property tests ───────────────────────────────────────

function rng(seed: number) {
    return () => {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        return seed / 0x7fffffff;
    };
}
const TYPES: AssetType[] = ['Cash', 'Bank', 'Stock', 'Crypto', 'Gold', 'Silver', 'Merchandise', 'Debt_Receivable', 'Real_Estate', 'Retirement'];
const WILD = [0, -1, -1e6, NaN, Infinity, 1e-9, 0.01, 1, 999.99, 1e6, 1e12];

function randomCase(r: () => number, wild: boolean) {
    const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
    const amount = () => (wild && r() < 0.3 ? pick(WILD) : Math.round(10 ** (r() * 7) * 100) / 100);
    const settings: Settings = {
        madhab: pick(['Hanafi', 'Shafi', 'Maliki', 'Hanbali'] as const),
        nisabStandard: pick(['Gold', 'Silver'] as const),
        calculationBasis: pick(['Hijri', 'Gregorian'] as const),
        baseCurrency: pick(['USD', 'CAD', 'GBP']),
        isUnderRetirementAge: r() < 0.5,
    };
    const assets = Array.from({ length: 1 + Math.floor(r() * 8) }, () => {
        const type = pick(TYPES);
        return A({
            type,
            currency: pick(['USD', 'CAD', 'GBP', 'XYZ']),
            grossValue: amount(),
            valuationPercent: wild && r() < 0.2 ? pick([NaN, -10, 0, 50, 250]) : 100,
            stockHoldingType: type === 'Stock' ? pick(['Long_Term', 'Short_Term'] as const) : undefined,
            zakatMethod: type === 'Stock' ? pick(['Market', 'Passive_Proxy', 'Manual', 'Commodity_ETF', 'Filings'] as const) : 'Market',
            zakatableAssetPercent: r() < 0.7 ? (wild ? pick([0, 30, 100, 150, -5, NaN]) : Math.round(r() * 100)) : undefined,
            retirementType: type === 'Retirement' ? pick(['Mandatory', 'Voluntary'] as const) : undefined,
            retirementAccountType: type === 'Retirement' ? pick(['Taxable_401k', 'Taxable_RRSP', 'NonTaxable_Roth', 'NonTaxable_TFSA', 'NonTaxable_Brokerage'] as const) : undefined,
            isJewelry: r() < 0.3,
            weightGrams: (type === 'Gold' || type === 'Silver') && r() < 0.5 ? (wild ? pick([...WILD, 50]) : 50) : undefined,
            goldPurity: type === 'Gold' ? pick([24, 22, 18]) : undefined,
            cryptoIntent: type === 'Crypto' ? pick(['Currency', 'Resale', 'Platform_Token'] as const) : undefined,
            debtStrength: type === 'Debt_Receivable' ? pick(['Strong', 'Weak', 'Intermediate'] as const) : undefined,
            ownership: r() < 0.2 ? 'Joint' : 'Sole',
            ownershipShare: r() < 0.2 ? (wild ? pick([0, 50, 100, 150, -10, NaN]) : 50) : undefined,
        });
    });
    const liabilities = Array.from({ length: Math.floor(r() * 4) }, () =>
        L({ currency: pick(['USD', 'CAD']), totalAmount: amount(), monthlyPayment: amount(), monthlyInterest: r() < 0.5 ? amount() : undefined, isImmediate: r() < 0.4 })
    );
    return { settings, assets, liabilities };
}

describe('properties over random portfolios', () => {
    it('every result is finite, never negative, and Zakat is never more than the rate × what is owned', () => {
        const r = rng(20261217);
        for (let i = 0; i < 1500; i++) {
            const { settings, assets, liabilities } = randomCase(r, true);
            const d = calculateDashboard(assets, liabilities, settings, prices);
            for (const k of ['totalGrossAssets', 'totalNetZakatableAssets', 'liabilityDeduction', 'netZakatableWealth', 'zakatDue', 'nisabThreshold'] as const) {
                expect(Number.isFinite(d[k]), `${k} on case ${i}`).toBe(true);
                expect(d[k], `${k} on case ${i}`).toBeGreaterThanOrEqual(0);
            }
            expect(d.totalNetZakatableAssets).toBeLessThanOrEqual(d.totalGrossAssets * (1 + 1e-9) + 1e-6);
            expect(d.zakatDue).toBeLessThanOrEqual(d.totalGrossAssets * d.zakatRate * (1 + 1e-9) + 1e-6);
            if (d.zakatDue > 0) expect(d.netZakatableWealth).toBeGreaterThanOrEqual(d.nisabThreshold);
        }
    });

    it('Hanafi debt deduction never exceeds what is owed', () => {
        const r = rng(7);
        for (let i = 0; i < 1500; i++) {
            const { liabilities } = randomCase(r, true);
            const owed = liabilities.reduce((s, l) => s + (Number.isFinite(l.totalAmount) && l.totalAmount > 0 ? l.totalAmount : 0), 0);
            const usd = liabilities.map((l) => ({ ...l, currency: 'USD' }));
            const d = calculateLiabilityDeduction(usd, 'Hanafi', 'USD', prices.exchangeRates);
            if (Number.isFinite(owed)) expect(d).toBeLessThanOrEqual(owed * (1 + 1e-12));
        }
    });

    it('adding cash never lowers Zakat, and splitting one cash amount into two gives the same Zakat', () => {
        const r = rng(99);
        for (let i = 0; i < 800; i++) {
            const { settings, assets, liabilities } = randomCase(r, false);
            const before = calculateDashboard(assets, liabilities, settings, prices).zakatDue;
            const extra = Math.round(r() * 1e6) / 100;
            const more = calculateDashboard([...assets, A({ grossValue: extra, currency: settings.baseCurrency })], liabilities, settings, prices).zakatDue;
            expect(more).toBeGreaterThanOrEqual(before - 1e-9);
            const split = calculateDashboard(
                [...assets, A({ grossValue: extra / 2, currency: settings.baseCurrency }), A({ grossValue: extra / 2, currency: settings.baseCurrency })],
                liabilities, settings, prices
            ).zakatDue;
            expect(split).toBeCloseTo(more, 6);
        }
    });
});
