import { describe, it, expect } from 'vitest';
import { dashboardFromEngine, INTEREST_LINE_ID } from './engine-dashboard';
import { buildSummary, engineInputFor, yearDashboard } from '../store';
import { calculateDashboard } from '../zakat-engine';
import { toZakatInput } from './adapter';
import { DEFAULT_SETTINGS, type Asset, type PriceData } from '../types';
import type { ZakatResult } from './whole-wealth-types';

const prices: PriceData = { goldPerGram: 100, silverPerGram: 1, exchangeRates: { USD: 1 }, lastUpdated: '' };
const asset = (id: string, type: Asset['type'], value: number): Asset => ({
    id, zakatYear: '2026', type, name: id, currency: 'USD', grossValue: value, zakatMethod: 'Market', valuationPercent: 100, deductibleTaxPenalty: 0, netZakatableValue: 0,
});
const settings = { ...DEFAULT_SETTINGS, nisabStandard: 'Silver' as const };

/** What the backend engine would return; figures deliberately differ from the app's so the test shows which is used. */
function result(over: Partial<ZakatResult> = {}): ZakatResult {
    return {
        asOf: '2026-12-01', baseCurrency: 'USD', calendar: 'Hijri', rate: 0.025,
        nisab: { standard: 'Silver', grams: 612.36, pricePerGram: 1.1, threshold: 673.6, priceSource: 'LBMA', priceDate: '2026-12-01' },
        assets: [
            { id: 'cash', name: 'cash', kind: 'Cash', status: 'calculated', value: 10_000, zakatable: 10_000, bounds: { low: 10_000, high: 10_000 }, percent: 100, steps: [] },
            { id: 'shares', name: 'shares', kind: 'Stock', status: 'not_calculated', value: 5_000, zakatable: null, bounds: { low: 0, high: 5_000 }, percent: null, steps: [], reason: 'No figure' },
        ],
        liabilities: [
            { id: 'bill', name: 'bill', status: 'calculated', owed: 400, deducted: 400, bounds: { low: 400, high: 400 }, steps: [] },
            { id: INTEREST_LINE_ID, name: 'Interest to give away', status: 'calculated', owed: 100, deducted: 100, bounds: { low: 100, high: 100 }, steps: [] },
        ],
        totals: { value: 15_000, zakatable: 10_000, deducted: 500, net: 9_500, netBounds: { low: 9_500, high: 14_500 } },
        outcome: { status: 'incomplete', zakatDue: null, bounds: { low: 237.5, high: 362.5 }, includesEstimates: false, summary: 'At least 237.50' },
        needsInput: [{ id: 'shares', name: 'shares', reason: 'No figure' }],
        warnings: [],
        ratesDate: '2026-12-01',
        ...over,
    };
}

describe('dashboard from the backend engine', () => {
    const assets = [asset('cash', 'Cash', 10_000), asset('shares', 'Stock', 5_000)];
    const app = calculateDashboard(assets, [], settings, prices);

    it('uses the engine’s figures, a minimum while something needs input, and keeps the interest line apart', () => {
        const d = dashboardFromEngine(app, result(), assets);
        expect(d).toMatchObject({
            source: 'engine',
            totalGrossAssets: 15_000,
            totalNetZakatableAssets: 10_000,
            totalDeductions: 5_000,
            liabilityDeduction: 400,
            interestToGiveAway: 100,
            netZakatableWealth: 9_500,
            nisabThreshold: 673.6,
            isAboveNisab: true,
            zakatDue: 237.5,
            pricesMissing: false,
        });
        expect(d.engine).toMatchObject({ incomplete: true, nisabPriceSource: 'LBMA', ratesDate: '2026-12-01' });
        expect(d.pendingHoldings).toEqual([{ id: 'shares', name: 'shares', ticker: undefined, value: 5_000 }]);
        expect(d.assetBreakdown).toEqual([{ type: 'Cash', value: 10_000, color: 'var(--chart-1)' }]);
    });

    it('no Nisab price: says so rather than showing a figure', () => {
        const r = result({ nisab: { ...result().nisab, threshold: null, pricePerGram: null }, outcome: { status: 'incomplete', zakatDue: null, bounds: { low: 0, high: null }, includesEstimates: false, summary: '' } });
        const d = dashboardFromEngine(app, r, assets);
        expect(d).toMatchObject({ pricesMissing: true, isAboveNisab: false, zakatDue: 0 });
    });

    it('keeps what only the app works out: co-owners’ Zakat and retirement Zakat noted for later', () => {
        const d = dashboardFromEngine({ ...app, deferredZakat: 12, onBehalfZakatDue: 34 }, result(), assets);
        expect(d.deferredZakat).toBe(12);
        expect(d.onBehalfZakatDue).toBe(34);
    });
});

describe('which figures a year shows', () => {
    const state = { settings, prices, assets: [asset('cash', 'Cash', 10_000)], liabilities: [], donations: [], history: [] };

    it('the app’s own until the engine has worked out this data; then the engine’s', () => {
        expect(yearDashboard(state, '2026').source).toBe('app');
        const { key } = engineInputFor(state, '2026');
        const withEngine = { ...state, engineResults: { '2026': { key, result: result() } } };
        expect(yearDashboard(withEngine, '2026')).toMatchObject({ source: 'engine', netZakatableWealth: 9_500 });
        expect(buildSummary(withEngine).years.find((y) => y.year === '2026')?.netZakatable).toBe(9_500);
    });

    it('drops back to the app’s figures as soon as the data changes, until the engine catches up', () => {
        const { key } = engineInputFor(state, '2026');
        const edited = { ...state, assets: [asset('cash', 'Cash', 11_000)], engineResults: { '2026': { key, result: result() } } };
        expect(yearDashboard(edited, '2026')).toMatchObject({ source: 'app', netZakatableWealth: 11_000 });
    });

    it('sends interest still to give away to the engine as a debt due now', () => {
        const input = toZakatInput({ settings, assets: [], liabilities: [], asOf: '2026-12-01', rates: {}, interestToGiveAway: 250 });
        expect(input.liabilities).toEqual([{ id: INTEREST_LINE_ID, name: 'Interest to give away', kind: 'Other', total: { amount: 250, currency: 'USD' }, dueNow: true }]);
    });
});
