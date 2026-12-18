// Tax and penalty if a retirement account were cashed out on the Zakat date.
//
// The real estimate comes from the backend engine published with the dataset
// (zakatfolio-backend src/accounts: 2026 IRS Rev. Proc. 2025-32 brackets, the
// Tax Foundation 2026 state table, CRA 2026, withdrawals stacked across
// accounts). The store registers it once the engine has loaded. Until then, or
// if it can't load, a rough fallback is used and every figure is marked
// approximate — never silently presented as exact.

import type { Asset, Settings } from './types';
import { accountInfo, accountTypeOf, type EngineAccountType } from './accounts';
import { calculateRetirementNetAccessible } from './tax-data';
import { ALL_STATES_PROVINCES } from './tax-data';

/** The backend's AccountInput / TaxProfile / WithdrawalEstimate (src/accounts/withdrawal.ts). */
export interface EngineAccountInput {
    type: EngineAccountType;
    balance: number;
    unvested?: number;
    contributions?: number;
    grantsToRepay?: number;
    qualifyingUse?: boolean;
    separatedAtOrAfter55?: boolean;
    simpleIraFirstTwoYears?: boolean;
    locked?: boolean;
    inHandOverride?: number;
}
export interface EngineTaxProfile {
    residence: { country: 'US' | 'CA' | 'UK'; region?: string };
    usPerson: boolean;
    age: number;
    annualIncome: number;
}
export interface EngineWithdrawalEstimate {
    currency: string;
    balance: number;
    net: number;
    netFraction: number;
    locked: boolean;
    lockedReason?: string;
    approximate: boolean;
    lines: { key: string; label: string; amount: number; note?: string }[];
    warnings?: string[];
}
export interface EngineTaxTable {
    id: string;
    label: string;
    taxYear: number;
    source: string;
    estimate: boolean;
}
export type PortfolioEstimator = (
    accounts: EngineAccountInput[],
    profile: EngineTaxProfile,
    rates: Record<string, number>,
    asOf?: string,
) => EngineWithdrawalEstimate[];

export interface PublishedTaxEstimator {
    estimate: PortfolioEstimator;
    tables: EngineTaxTable[];
}

let published: PublishedTaxEstimator | null = null;

export function setPublishedTaxEstimator(e: PublishedTaxEstimator | null): void {
    published = e;
}

export interface RetirementNet {
    /** What you'd have in hand, in the base currency. */
    netInBase: number;
    /** Tax and penalty lines in the base currency, for showing the working. */
    lines: { label: string; amount: number }[];
    /** False only when the published 2026 tables were used and the source isn't itself an estimate. */
    approximate: boolean;
    /** Where the tax figures come from, in plain words. */
    source: string;
    /** No withdrawal possible now (a locked-in plan, a UK pension before access age, or marked by the user). */
    locked?: boolean;
    lockedReason?: string;
    /** An early-withdrawal penalty or extra charge applies on the Zakat date. */
    penalty: boolean;
    /** The engine's notes for this account (e.g. "enter your Roth contributions"). */
    warnings: string[];
}

/** Accounts with no cost to cash out (no tax, penalty or charge). */
const NO_COST: EngineAccountType[] = ['US_BROKERAGE', 'US_UTMA', 'CA_TFSA', 'CA_NON_REGISTERED', 'UK_ISA', 'UK_GIA'];

/** Voluntary retirement and investment accounts the estimator covers: every one with a known type that is the user's own. */
export function usesWithdrawalEstimate(a: Asset, settings?: Pick<Settings, 'country'>): boolean {
    return a.type === 'Retirement' && a.retirementType !== 'Mandatory' && !a.accountNotMine && !!accountTypeOf(a, settings?.country);
}

function residenceOf(settings: Settings): EngineTaxProfile['residence'] | null {
    const region = settings.stateProvince;
    const fromRegion = region ? ALL_STATES_PROVINCES.find((s) => s.code === region)?.country : undefined;
    const country = settings.country && settings.country !== 'Other' ? settings.country : fromRegion;
    if (country !== 'US' && country !== 'CA' && country !== 'UK') return null;
    return { country, ...(region && country !== 'UK' ? { region } : {}) };
}

/** Age in years (with fractions) on `asOf` from a YYYY-MM birth month; undefined when not set or not valid. */
export function ageOn(birthMonth: string | undefined, asOf: string): number | undefined {
    const m = /^(\d{4})-(\d{2})$/.exec(birthMonth?.trim() ?? '');
    const d = /^(\d{4})-(\d{2})/.exec(asOf);
    if (!m || !d) return undefined;
    const month = Number(m[2]);
    if (month < 1 || month > 12) return undefined;
    const months = (Number(d[1]) - Number(m[1])) * 12 + (Number(d[2]) - month);
    return months >= 0 && months < 130 * 12 ? Math.floor(months) / 12 : undefined;
}

/** Income used when none is set in Settings (labelled wherever it's used). */
export const ASSUMED_INCOME = 75000;

/** The tax profile sent to the engine, and what in it is assumed rather than given. */
export function taxProfileOf(settings: Settings, residence: EngineTaxProfile['residence'], asOf: string): { profile: EngineTaxProfile; assumptions: string[] } {
    const assumptions: string[] = [];
    let age = ageOn(settings.birthMonth, asOf);
    if (age === undefined) {
        // Only the penalty cut-offs matter: under or over 59½ / 55 / 65.
        age = settings.isUnderRetirementAge !== false ? 40 : 72;
        assumptions.push(settings.isUnderRetirementAge !== false ? 'age: under retirement age (add your birth month in Settings for exact cut-offs)' : 'age: over retirement age');
    }
    const income = settings.incomeLevel;
    const annualIncome = typeof income === 'number' && Number.isFinite(income) && income >= 0 ? income : ASSUMED_INCOME;
    if (annualIncome !== income) assumptions.push(`other income this year: ${ASSUMED_INCOME.toLocaleString('en-US')} assumed (set yours in Settings)`);
    const usPerson = settings.usPerson ?? residence.country === 'US';
    return { profile: { residence, usPerson, age, annualIncome }, assumptions };
}

/** An account's own detail (asset currency) in the account currency, scaled like its balance. */
function scaled(v: number | undefined, factor: number): number | undefined {
    return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v * factor : undefined;
}

/**
 * Net in-hand value for every voluntary retirement/investment account, stacked
 * as if all were cashed out together on the Zakat date. Keyed by asset id.
 * `grossInBase` gives each account's value in the base currency.
 */
export function estimateRetirementNets(
    assets: Asset[],
    settings: Settings,
    rates: Record<string, number>,
    grossInBase: (a: Asset) => number,
    asOf: string = new Date().toISOString().slice(0, 10),
): Map<string, RetirementNet> {
    const out = new Map<string, RetirementNet>();
    const covered = assets.filter((a) => usesWithdrawalEstimate(a, settings));
    if (covered.length === 0) return out;

    const base = settings.baseCurrency || 'USD';
    const under = settings.isUnderRetirementAge !== false;
    const residence = residenceOf(settings);
    const typeOf = (a: Asset) => accountTypeOf(a, settings.country)!;

    if (published && residence) {
        try {
            // USD value of one unit; a currency with no rate stops here (rough fallback), never 1:1.
            const usd = (c: string) => {
                const r = c.toUpperCase() === 'USD' ? 1 : rates[c.toUpperCase()];
                if (!(r > 0 && Number.isFinite(r))) throw new Error(`No exchange rate for ${c}`);
                return r;
            };
            const accounts: EngineAccountInput[] = covered.map((a) => {
                const type = typeOf(a);
                const info = accountInfo(type)!;
                const accountCurrency = info.country === 'US' ? 'USD' : info.country === 'CA' ? 'CAD' : 'GBP';
                // The estimator works in the account's own currency.
                const balance = Math.max(0, grossInBase(a) * (usd(base) / usd(accountCurrency)));
                // Details are typed in the asset's currency: scale them like the balance.
                const f = a.grossValue > 0 && Number.isFinite(a.grossValue) ? balance / a.grossValue : 0;
                const allow = new Set(info.details);
                const unvested = allow.has('unvested') ? scaled(a.accountUnvested, f) : undefined;
                const contributions = allow.has('contributions') ? scaled(a.accountContributions, f) : undefined;
                const grantsToRepay = allow.has('grants') ? scaled(a.accountGrantsToRepay, f) : undefined;
                const inHandOverride = scaled(a.accountInHand, f);
                return {
                    type,
                    balance,
                    ...(unvested !== undefined ? { unvested } : {}),
                    ...(contributions !== undefined ? { contributions } : {}),
                    ...(grantsToRepay !== undefined ? { grantsToRepay } : {}),
                    ...(allow.has('qualifyingUse') && a.accountQualifyingUse ? { qualifyingUse: true } : {}),
                    ...(allow.has('ruleOf55') && a.accountSeparatedAt55 ? { separatedAtOrAfter55: true } : {}),
                    ...(allow.has('simpleFirstTwoYears') && a.accountSimpleFirstTwoYears ? { simpleIraFirstTwoYears: true } : {}),
                    ...(a.accountLocked ? { locked: true } : {}),
                    ...(inHandOverride !== undefined ? { inHandOverride } : {}),
                };
            });
            const { profile, assumptions } = taxProfileOf(settings, residence, asOf);
            const results = published.estimate(accounts, profile, rates, asOf);
            // e.g. US_FEDERAL + US_STATES, or CA + CA_PROVINCES.
            const tables = published.tables.filter((t) => t.id === residence.country || t.id.startsWith(`${residence.country}_`));
            // Tables older than the Zakat date's tax year (staleTaxTables in the engine):
            // the newer year isn't published in the dataset yet, so results are estimates.
            const zakatYear = Number(asOf.slice(0, 4));
            const stale = tables.filter((t) => Number.isFinite(zakatYear) && t.taxYear < zakatYear);
            const tableSource = (tables.length
                ? tables.map((t) => `${t.label} ${t.taxYear} (${t.source})`).join('; ')
                : 'Published tax tables') +
                (stale.length ? `. ${zakatYear} tables not out yet for ${stale.map((t) => t.label).join(', ')}: ${stale.map((t) => t.taxYear).join('/')} figures used` : '');
            const incomeAssumed = assumptions.some((x) => x.startsWith('other income'));
            results.forEach((r, i) => {
                const fraction = Number.isFinite(r.netFraction) ? Math.max(0, Math.min(1, r.netFraction)) : 0;
                // Lines come in the account's currency.
                const toBase = usd(r.currency) / usd(base);
                const taxed = r.lines.some((l) => l.key.endsWith('_tax') && l.amount > 0);
                out.set(covered[i].id, {
                    netInBase: grossInBase(covered[i]) * fraction,
                    lines: r.lines.map((l) => ({ label: l.label, amount: l.amount * toBase })),
                    // The engine marks a result approximate when an estimated table actually
                    // applied (e.g. a state's income tax), not for a state with none.
                    // An assumed income only matters when there is income tax.
                    approximate: r.approximate || (incomeAssumed && taxed) || (stale.length > 0 && taxed),
                    source: assumptions.length && (taxed || r.lines.some((l) => l.key === 'penalty'))
                        ? `${tableSource}. Assumed: ${assumptions.join('; ')}`
                        : tableSource,
                    locked: r.locked,
                    ...(r.lockedReason ? { lockedReason: r.lockedReason } : {}),
                    penalty: r.lines.some((l) => (l.key === 'penalty' || l.key === 'charge') && l.amount > 0),
                    warnings: r.warnings ?? [],
                });
            });
            return out;
        } catch (e) {
            console.error('Published tax estimate failed; using the rough fallback:', e);
            out.clear();
        }
    }

    for (const a of covered) {
        const type = typeOf(a);
        const info = accountInfo(type)!;
        const gross = grossInBase(a);
        const source = residence
            ? 'Rough estimate: the 2026 tax tables haven’t loaded'
            : 'Rough estimate: set your country and state or province in Settings for 2026 tax tables';
        if (info.alwaysLocked || a.accountLocked) {
            out.set(a.id, {
                netInBase: 0, lines: [], approximate: true, source, locked: true,
                lockedReason: info.alwaysLocked ? `${info.label}: a locked-in plan, not withdrawable before retirement.` : 'You marked this account as not withdrawable.',
                penalty: false, warnings: [],
            });
            continue;
        }
        if (!info.pretax) {
            // Not taxed as income on withdrawal: full value in the rough fallback.
            out.set(a.id, { netInBase: gross, lines: [], approximate: !NO_COST.includes(type), source, penalty: under && !NO_COST.includes(type), warnings: [] });
            continue;
        }
        const legacy = info.country === 'CA' ? 'Taxable_RRSP' : 'Taxable_401k';
        const r = calculateRetirementNetAccessible(gross, settings.incomeLevel ?? ASSUMED_INCOME, settings.stateProvince, under, legacy);
        out.set(a.id, {
            netInBase: r.netAccessible,
            lines: [
                ...(r.penalty ? [{ label: 'Early withdrawal penalty (rough)', amount: gross * r.penalty }] : []),
                { label: 'Income tax (rough, one marginal rate)', amount: gross * r.taxRate },
            ],
            approximate: true,
            source,
            penalty: r.penalty > 0,
            warnings: [],
        });
    }
    return out;
}
