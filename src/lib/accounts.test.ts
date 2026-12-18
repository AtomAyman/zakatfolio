import { describe, it, expect, afterEach } from 'vitest';
import { ACCOUNT_TYPES, accountTypeOf, accountTypeToLegacy, legacyToAccountType } from './accounts';
import { ageOn, estimateRetirementNets, setPublishedTaxEstimator, taxProfileOf, type EngineAccountInput, type EngineTaxProfile } from './retirement-tax';
import { calculateAssetNetValue, calculateDashboard } from './zakat-engine';
import type { Asset, PriceData, Settings } from './types';

const prices: PriceData = { goldPerGram: 100, silverPerGram: 1, exchangeRates: { USD: 1, CAD: 0.75, GBP: 1.25 }, lastUpdated: '' };
const us: Settings = { madhab: 'Hanafi', nisabStandard: 'Gold', calculationBasis: 'Hijri', baseCurrency: 'USD', isUnderRetirementAge: true, country: 'US', stateProvince: 'TX', incomeLevel: 50_000 };
const account = (id: string, extra: Partial<Asset>): Asset => ({
    id, zakatYear: '2026', type: 'Retirement', name: id, currency: 'USD', grossValue: 10_000, zakatMethod: 'Market', valuationPercent: 100,
    retirementType: 'Voluntary', zakatableAssetPercent: 100, deductibleTaxPenalty: 0, netZakatableValue: 0, ...extra,
});

/** A stand-in for the backend's estimatePortfolio: records what it was given; 30% off unless locked. */
function fakeEstimator(seen: { accounts: EngineAccountInput[]; profile?: EngineTaxProfile }) {
    setPublishedTaxEstimator({
        estimate: (accounts, profile) => {
            seen.accounts = accounts;
            seen.profile = profile;
            return accounts.map((a) => {
                const locked = !!a.locked || a.type === 'CA_LIRA';
                return {
                    currency: a.type.startsWith('CA') ? 'CAD' : a.type.startsWith('UK') ? 'GBP' : 'USD',
                    balance: a.balance, net: a.balance * 0.7, netFraction: 0.7, locked, approximate: false,
                    ...(locked ? { lockedReason: 'Locked-in account' } : {}),
                    lines: [
                        { key: 'domestic_tax', label: 'Income tax', amount: a.balance * 0.2 },
                        { key: 'penalty', label: 'Early withdrawal', amount: a.type === 'US_BROKERAGE' ? 0 : a.balance * 0.1 },
                    ],
                    warnings: a.type === 'US_ROTH_IRA' && a.contributions === undefined ? ['Enter your total Roth contributions'] : [],
                };
            });
        },
        tables: [{ id: 'US_FEDERAL', label: 'US federal income tax', taxYear: 2026, source: 'IRS', estimate: false }],
    });
}

afterEach(() => setPublishedTaxEstimator(null));

describe('account types', () => {
    it('mirrors the backend’s 33 account types', () => {
        expect(ACCOUNT_TYPES).toHaveLength(33);
        expect(new Set(ACCOUNT_TYPES.map((a) => a.type)).size).toBe(33);
    });

    it('maps accounts saved with the older five choices', () => {
        expect(legacyToAccountType('Taxable_401k')).toBe('US_401K');
        expect(legacyToAccountType('Taxable_RRSP')).toBe('CA_RRSP');
        expect(legacyToAccountType('NonTaxable_Roth')).toBe('US_ROTH_IRA');
        expect(legacyToAccountType('NonTaxable_TFSA')).toBe('CA_TFSA');
        expect(legacyToAccountType('NonTaxable_Brokerage', 'CA')).toBe('CA_NON_REGISTERED');
        expect(legacyToAccountType('NonTaxable_Brokerage', 'UK')).toBe('UK_GIA');
        expect(accountTypeOf({ accountType: 'US_HSA', retirementAccountType: 'Taxable_401k' })).toBe('US_HSA');
        expect(accountTypeToLegacy('CA_LIRA')).toBe('Taxable_RRSP');
        expect(accountTypeToLegacy('UK_ISA')).toBe('NonTaxable_TFSA');
    });
});

describe('tax profile', () => {
    it('works out age on the Zakat date from the birth month', () => {
        expect(ageOn('1967-06', '2026-12-01')).toBe(59.5);
        expect(ageOn('1967-07', '2026-12-01')).toBeCloseTo(59 + 5 / 12);
        expect(ageOn('nope', '2026-12-01')).toBeUndefined();
        expect(ageOn('2030-01', '2026-12-01')).toBeUndefined();
    });

    it('says what it assumed: income and age when not set; a US person only when living in the US unless told', () => {
        const a = taxProfileOf({ ...us, incomeLevel: undefined }, { country: 'US' }, '2026-12-01');
        expect(a.profile).toMatchObject({ age: 40, annualIncome: 75_000, usPerson: true });
        expect(a.assumptions.join(' ')).toMatch(/75,000 assumed/);
        const b = taxProfileOf({ ...us, birthMonth: '1960-01', usPerson: true }, { country: 'CA', region: 'ON' }, '2026-12-01');
        expect(b.profile).toMatchObject({ age: 66 + 11 / 12, usPerson: true, annualIncome: 50_000 });
        expect(b.assumptions).toEqual([]);
        expect(taxProfileOf(us, { country: 'CA' }, '2026-12-01').profile.usPerson).toBe(false);
    });
});

describe('accounts through the published estimator', () => {
    it('sends every account type with only the details that type uses', () => {
        const seen: { accounts: EngineAccountInput[]; profile?: EngineTaxProfile } = { accounts: [] };
        fakeEstimator(seen);
        const assets = [
            account('hsa', { accountType: 'US_HSA', accountQualifyingUse: true, accountUnvested: 500 }),
            account('roth', { accountType: 'US_ROTH_IRA', accountContributions: 4_000 }),
            account('k', { accountType: 'US_401K', accountUnvested: 1_000, accountSeparatedAt55: true, accountInHand: 6_500 }),
            account('resp', { accountType: 'CA_RESP', currency: 'CAD', grossValue: 20_000, accountContributions: 10_000, accountGrantsToRepay: 2_000 }),
        ];
        estimateRetirementNets(assets, { ...us, birthMonth: '1970-03' }, prices.exchangeRates, (a) => (a.currency === 'CAD' ? a.grossValue * 0.75 : a.grossValue), '2026-12-01');
        expect(seen.accounts[0]).toEqual({ type: 'US_HSA', balance: 10_000, qualifyingUse: true });
        expect(seen.accounts[1]).toEqual({ type: 'US_ROTH_IRA', balance: 10_000, contributions: 4_000 });
        expect(seen.accounts[2]).toEqual({ type: 'US_401K', balance: 10_000, unvested: 1_000, separatedAtOrAfter55: true, inHandOverride: 6_500 });
        // CA$20,000 → US$15,000 → back to CA$20,000 for the estimator; details stay in CAD.
        expect(seen.accounts[3].balance).toBeCloseTo(20_000);
        expect(seen.accounts[3].contributions).toBeCloseTo(10_000);
        expect(seen.accounts[3].grantsToRepay).toBeCloseTo(2_000);
        expect(seen.profile).toMatchObject({ age: 56.75 });
    });

    it('before → after: a Roth IRA was counted in full; now its in-hand value after tax on earnings', () => {
        const roth = account('roth', { retirementAccountType: 'NonTaxable_Roth' });
        // Before (no published estimator, as the app did for every Roth): full value.
        expect(calculateDashboard([roth], [], us, prices).totalNetZakatableAssets).toBe(10_000);
        fakeEstimator({ accounts: [] });
        // After: 70% in hand (the stand-in estimator), with the engine's note to add contributions.
        const net = estimateRetirementNets([roth], us, prices.exchangeRates, () => 10_000, '2026-12-01').get('roth')!;
        expect(net.netInBase).toBe(7_000);
        expect(net.warnings).toEqual(['Enter your total Roth contributions']);
        expect(calculateDashboard([roth], [], us, prices).totalNetZakatableAssets).toBe(7_000);
    });

    it('an account that belongs to someone else is not counted and not sent', () => {
        const seen: { accounts: EngineAccountInput[] } = { accounts: [] };
        fakeEstimator(seen);
        const utma = account('utma', { accountType: 'US_UTMA', accountNotMine: true });
        const r = calculateAssetNetValue(utma, us, prices.exchangeRates, prices);
        expect(r).toMatchObject({ netZakatable: 0, deductible: 10_000 });
        expect(r.excludedReason).toMatch(/someone else/);
        expect(seen.accounts).toEqual([]);
    });

    it('a locked account: not due under A or C, noted for later under B', () => {
        fakeEstimator({ accounts: [] });
        const lira = account('lira', { accountType: 'CA_LIRA', currency: 'USD' });
        const a = calculateAssetNetValue(lira, us, prices.exchangeRates, prices);
        expect(a).toMatchObject({ netZakatable: 0, excludedReason: 'Locked-in account' });
        const c = calculateAssetNetValue(lira, { ...us, retirementApproach: 'Penalty_Free' }, prices.exchangeRates, prices);
        expect(c.netZakatable).toBe(0);
        const b = calculateAssetNetValue(lira, { ...us, retirementApproach: 'Deferred' }, prices.exchangeRates, prices);
        expect(b).toMatchObject({ netZakatable: 0, deferredZakatable: 10_000 });
    });

    it('before → after, approach C: a brokerage account (no penalty) is now due; a 401(k) with a penalty still isn’t', () => {
        const c: Settings = { ...us, retirementApproach: 'Penalty_Free' };
        const brokerage = account('b', { retirementAccountType: 'NonTaxable_Brokerage' });
        const k = account('k', { accountType: 'US_401K' });
        // Before: everything under retirement age was skipped under C. Now (fallback too) only accounts with a penalty.
        expect(calculateAssetNetValue(brokerage, c, prices.exchangeRates, prices).netZakatable).toBe(10_000);
        expect(calculateAssetNetValue(k, c, prices.exchangeRates, prices).netZakatable).toBe(0);
        fakeEstimator({ accounts: [] });
        expect(calculateAssetNetValue(brokerage, c, prices.exchangeRates, prices).netZakatable).toBe(7_000);
        expect(calculateAssetNetValue(k, c, prices.exchangeRates, prices).netZakatable).toBe(0);
    });

    it('marks results as estimates when the Zakat date’s tax tables aren’t out yet', () => {
        fakeEstimator({ accounts: [] });
        const k = account('k', { accountType: 'US_401K' });
        const n = estimateRetirementNets([k], us, prices.exchangeRates, () => 10_000, '2027-02-01').get('k')!;
        expect(n.approximate).toBe(true);
        expect(n.source).toMatch(/2027 tables not out yet/);
    });
});
