import { describe, it, expect } from 'vitest';
import { assetGrossInBase, calculateDashboard, nisabFor } from './zakat-engine';
import { toZakatInput } from './zakat-data/adapter';
import type { Asset, Liability, PriceData, Settings } from './types';

const prices: PriceData = { goldPerGram: 100, silverPerGram: 1, exchangeRates: { USD: 1, GBP: 1.25 }, lastUpdated: '' };
const base: Settings = { madhab: 'Hanafi', nisabStandard: 'Silver', calculationBasis: 'Hijri', baseCurrency: 'USD' };
const metal = (id: string, extra: Partial<Asset>): Asset => ({
    id, zakatYear: '2026', type: 'Silver', name: id, currency: 'USD', grossValue: 0, zakatMethod: 'Market', valuationPercent: 100,
    weightGrams: 1_000, deductibleTaxPenalty: 0, netZakatableValue: 0, ...extra,
});

describe('silver purity', () => {
    it('before → after: 1 kg of sterling counted as $1,000 of pure silver; now $925', () => {
        expect(assetGrossInBase(metal('s', {}), base, prices.exchangeRates, prices)).toBe(1_000);
        expect(assetGrossInBase(metal('s', { fineness: 0.925 }), base, prices.exchangeRates, prices)).toBe(925);
    });

    it('karat wins for gold; fineness out of range is ignored', () => {
        expect(assetGrossInBase(metal('g', { type: 'Gold', weightGrams: 10, goldPurity: 18, fineness: 0.5 }), base, prices.exchangeRates, prices)).toBe(750);
        expect(assetGrossInBase(metal('s', { fineness: 1.5 }), base, prices.exchangeRates, prices)).toBe(1_000);
    });

    it('is sent to the whole-wealth engine as fineness', () => {
        const input = toZakatInput({ settings: base, assets: [metal('s', { fineness: 0.925 })], liabilities: [], asOf: '2026-12-01', rates: prices.exchangeRates, prices });
        expect(input.assets[0].weight).toEqual({ amount: 1_000, unit: 'grams', fineness: 0.925 });
    });
});

describe('your own metal price', () => {
    const own: Settings = { ...base, silverPricePerGram: 1.2, goldPricePerGram: 90 };

    it('before → after: Nisab 612.36 g × $1 market = $612.36; with your $1.20 dealer price, $734.83', () => {
        expect(nisabFor(base, prices)).toBeCloseTo(612.36);
        expect(nisabFor(own, prices)).toBeCloseTo(734.832);
        expect(calculateDashboard([], [], own, prices).nisabThreshold).toBeCloseTo(734.832);
    });

    it('values your metal at your price (base currency, pure metal) and works without market prices', () => {
        expect(assetGrossInBase(metal('s', { fineness: 0.925 }), own, prices.exchangeRates, prices)).toBeCloseTo(1_110);
        const d = calculateDashboard([metal('s', {})], [], own, { ...prices, goldPerGram: 0, silverPerGram: 0 });
        expect(d.pricesMissing).toBe(false);
        expect(d.zakatDue).toBeCloseTo(1_200 * 0.025);
    });

    it('is sent to the whole-wealth engine', () => {
        const input = toZakatInput({ settings: own, assets: [], liabilities: [], asOf: '2026-12-01', rates: prices.exchangeRates, prices });
        expect(input.settings.metalPrices).toEqual({ goldPerGram: 90, silverPerGram: 1.2 });
    });
});

describe('currency valuation', () => {
    const locked = { lockedRate: 1.5, lockedRateTo: 'USD', lockedRateDate: '2026-01-01', lockedRateSource: 'Published rate', lockedRateOfficial: true };
    const cash: Asset = { id: 'c', zakatYear: '2026', type: 'Cash', name: 'GBP cash', currency: 'GBP', grossValue: 1_000, zakatMethod: 'Market', valuationPercent: 100, deductibleTaxPenalty: 0, netZakatableValue: 0, ...locked };
    const loan: Liability = { id: 'l', zakatYear: '2026', type: 'Other', name: 'GBP bill', currency: 'GBP', totalAmount: 100, monthlyPayment: 0, isImmediate: true, ...locked };

    it('before → after: £1,000 at the rate locked when added ($1,500); at the Zakat date’s rate ($1,250)', () => {
        expect(calculateDashboard([cash], [loan], base, prices).netZakatableWealth).toBeCloseTo(1_350);
        expect(calculateDashboard([cash], [loan], { ...base, currencyValuation: 'zakat_date' }, prices).netZakatableWealth).toBeCloseTo(1_125);
    });

    it('is sent to the whole-wealth engine only when not the default', () => {
        const args = { assets: [cash], liabilities: [], asOf: '2026-12-01', rates: prices.exchangeRates, prices };
        expect(toZakatInput({ settings: base, ...args }).settings.currencyValuation).toBeUndefined();
        expect(toZakatInput({ settings: { ...base, currencyValuation: 'zakat_date' }, ...args }).settings.currencyValuation).toBe('zakat_date');
    });
});
