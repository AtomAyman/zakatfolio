// Retirement and investment account types, mirrored from the backend's
// AccountType (zakatfolio-backend src/accounts/withdrawal.ts, 33 types) and
// its methodology (docs/methodology/accounts.md §7.1, §8). The tax and penalty
// figures come from the backend engine; this file only says which details each
// account type asks for, and how accounts saved before these types existed map
// onto them.

import type { Asset, Country, RetirementAccountType } from './types';

export type EngineAccountType =
    // United States
    | 'US_401K' | 'US_403B' | 'US_TSP' | 'US_457B'
    | 'US_TRADITIONAL_IRA' | 'US_SEP_IRA' | 'US_SIMPLE_IRA'
    | 'US_ROTH_IRA' | 'US_ROTH_401K'
    | 'US_HSA' | 'US_529' | 'US_COVERDELL_ESA' | 'US_UTMA' | 'US_BROKERAGE'
    // Canada
    | 'CA_RRSP' | 'CA_SPOUSAL_RRSP' | 'CA_GROUP_RRSP' | 'CA_RRIF' | 'CA_TFSA' | 'CA_FHSA'
    | 'CA_LIRA' | 'CA_LRSP' | 'CA_LIF' | 'CA_PRPP' | 'CA_DPSP'
    | 'CA_RESP' | 'CA_RDSP' | 'CA_NON_REGISTERED'
    // United Kingdom
    | 'UK_ISA' | 'UK_LIFETIME_ISA' | 'UK_DC_PENSION' | 'UK_SIPP' | 'UK_GIA';

export type AccountCountry = 'US' | 'CA' | 'UK';

/** Optional details an account type can use (backend AccountInput). */
export type AccountDetail = 'unvested' | 'contributions' | 'grants' | 'qualifyingUse' | 'ruleOf55' | 'simpleFirstTwoYears';

export interface AccountTypeInfo {
    type: EngineAccountType;
    label: string;
    country: AccountCountry;
    /** Taxed as income when withdrawn (used by the rough fallback before the engine loads). */
    pretax: boolean;
    /** Always locked: the engine never treats it as withdrawable (Canadian locked-in plans). */
    alwaysLocked?: boolean;
    /** Legally someone else's: a child's or beneficiary's (methodology §8), or a spouse's. */
    usuallyNotMine?: string;
    details: AccountDetail[];
    /** Label for `qualifyingUse` on this account. */
    qualifyingUseLabel?: string;
}

const T = (
    type: EngineAccountType,
    label: string,
    pretax: boolean,
    details: AccountDetail[] = [],
    extra: Partial<AccountTypeInfo> = {}
): AccountTypeInfo => ({ type, label, country: type.slice(0, 2) as AccountCountry, pretax, details, ...extra });

export const ACCOUNT_TYPES: AccountTypeInfo[] = [
    T('US_401K', '401(k)', true, ['unvested', 'ruleOf55']),
    T('US_403B', '403(b)', true, ['unvested', 'ruleOf55']),
    T('US_TSP', 'Thrift Savings Plan (TSP)', true, ['unvested', 'ruleOf55']),
    T('US_457B', '457(b)', true, ['unvested']),
    T('US_TRADITIONAL_IRA', 'Traditional IRA', true),
    T('US_SEP_IRA', 'SEP IRA', true),
    T('US_SIMPLE_IRA', 'SIMPLE IRA', true, ['simpleFirstTwoYears']),
    T('US_ROTH_IRA', 'Roth IRA', false, ['contributions']),
    T('US_ROTH_401K', 'Roth 401(k)', false, ['unvested', 'contributions']),
    T('US_HSA', 'Health savings account (HSA)', false, ['qualifyingUse'], { qualifyingUseLabel: 'I’ll use it for medical costs' }),
    T('US_529', '529 education plan', false, ['contributions', 'qualifyingUse'], { qualifyingUseLabel: 'I’ll use it for education' }),
    T('US_COVERDELL_ESA', 'Coverdell ESA', false, ['contributions', 'qualifyingUse'], {
        qualifyingUseLabel: 'It will be used for education',
        usuallyNotMine: 'A Coverdell ESA belongs to the child it is for.',
    }),
    T('US_UTMA', 'UTMA / UGMA custodial account', false, [], { usuallyNotMine: 'A UTMA/UGMA account is a gift to the child: it is the child’s wealth.' }),
    T('US_BROKERAGE', 'Brokerage account', false),

    T('CA_RRSP', 'RRSP', true),
    T('CA_SPOUSAL_RRSP', 'Spousal RRSP', true, [], { usuallyNotMine: 'A spousal RRSP belongs to the spouse it is for, even if you paid into it.' }),
    T('CA_GROUP_RRSP', 'Group RRSP (through work)', true),
    T('CA_RRIF', 'RRIF', true),
    T('CA_TFSA', 'TFSA', false),
    T('CA_FHSA', 'FHSA', true, ['qualifyingUse'], { qualifyingUseLabel: 'I’ll use it to buy my first home' }),
    T('CA_LIRA', 'LIRA', true, [], { alwaysLocked: true }),
    T('CA_LRSP', 'Locked-in RRSP', true, [], { alwaysLocked: true }),
    T('CA_LIF', 'Life income fund (LIF)', true, [], { alwaysLocked: true }),
    T('CA_PRPP', 'Pooled registered pension plan (PRPP)', true, ['unvested'], { alwaysLocked: true }),
    T('CA_DPSP', 'Deferred profit-sharing plan (DPSP)', true, ['unvested', 'contributions']),
    T('CA_RESP', 'RESP', false, ['contributions', 'grants', 'qualifyingUse'], { qualifyingUseLabel: 'It will be used for education' }),
    T('CA_RDSP', 'RDSP', false, ['contributions', 'grants'], { usuallyNotMine: 'An RDSP belongs to its beneficiary.' }),
    T('CA_NON_REGISTERED', 'Non-registered investment account', false),

    T('UK_ISA', 'ISA (Stocks & Shares or Cash)', false),
    T('UK_LIFETIME_ISA', 'Lifetime ISA', false, ['qualifyingUse'], { qualifyingUseLabel: 'I’ll use it to buy my first home' }),
    T('UK_DC_PENSION', 'Workplace pension (defined contribution)', true, ['unvested']),
    T('UK_SIPP', 'SIPP / personal pension', true),
    T('UK_GIA', 'General investment account', false),
];

const BY_TYPE = new Map(ACCOUNT_TYPES.map((a) => [a.type, a]));

export function accountInfo(type: EngineAccountType | undefined): AccountTypeInfo | undefined {
    return type ? BY_TYPE.get(type) : undefined;
}

export function isEngineAccountType(s: unknown): s is EngineAccountType {
    return typeof s === 'string' && BY_TYPE.has(s as EngineAccountType);
}

export const ACCOUNT_COUNTRY_LABELS: Record<AccountCountry, string> = {
    US: 'United States',
    CA: 'Canada',
    UK: 'United Kingdom',
};

/** Account types grouped by country, the user's own country first. */
export function accountGroups(country?: Country): { country: AccountCountry; label: string; types: AccountTypeInfo[] }[] {
    const order: AccountCountry[] = ['US', 'CA', 'UK'];
    if (country === 'CA' || country === 'UK' || country === 'US') order.sort((a, b) => (a === country ? -1 : b === country ? 1 : 0));
    return order.map((c) => ({ country: c, label: ACCOUNT_COUNTRY_LABELS[c], types: ACCOUNT_TYPES.filter((t) => t.country === c) }));
}

/**
 * The account type of a voluntary retirement/investment asset: the one saved,
 * or for accounts saved with the older five choices, the closest type.
 */
export function accountTypeOf(asset: Pick<Asset, 'accountType' | 'retirementAccountType'>, country?: Country): EngineAccountType | undefined {
    if (isEngineAccountType(asset.accountType)) return asset.accountType;
    return legacyToAccountType(asset.retirementAccountType, country);
}

export function legacyToAccountType(t: RetirementAccountType | undefined, country?: Country): EngineAccountType | undefined {
    switch (t) {
        case 'Taxable_401k':
            return 'US_401K';
        case 'Taxable_RRSP':
            return 'CA_RRSP';
        case 'NonTaxable_Roth':
            return 'US_ROTH_IRA';
        case 'NonTaxable_TFSA':
            return 'CA_TFSA';
        case 'NonTaxable_Brokerage':
            return country === 'CA' ? 'CA_NON_REGISTERED' : country === 'UK' ? 'UK_GIA' : 'US_BROKERAGE';
        default:
            return undefined;
    }
}

/** The closest of the older five choices, kept in the sheet so older versions of the app still read it. */
export function accountTypeToLegacy(t: EngineAccountType): RetirementAccountType {
    const info = BY_TYPE.get(t)!;
    if (info.pretax) return info.country === 'US' ? 'Taxable_401k' : info.country === 'CA' ? 'Taxable_RRSP' : 'Taxable_401k';
    if (t === 'US_ROTH_IRA' || t === 'US_ROTH_401K') return 'NonTaxable_Roth';
    if (t === 'CA_TFSA' || t === 'UK_ISA') return 'NonTaxable_TFSA';
    return 'NonTaxable_Brokerage';
}
