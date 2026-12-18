import {
    type Settings,
    type Asset,
    type Liability,
    type LiabilityType,
    type DashboardSummary,
    type PriceData,
    type AssetType,
    type CalcBasis,
    type Madhab,
    type NisabStandard,
    type JointOwnership,
    type DebtRule,
    type JewelryRule,
    type RetirementApproach,
    type RetirementBasis,
    type OnBehalfLine,
    type CoOwnerZakatStatus,
    DEFAULT_JOINT_SHARE,
    metalPricesKnown,
} from './types';
import { estimateRetirementNets, usesWithdrawalEstimate, type RetirementNet } from './retirement-tax';
import { checkRates, effectiveRates, itemToBase, lockedRateInto } from './zakat-data/currency';

// ─── Constants ────────────────────────────────────────────

const NISAB_GOLD_GRAMS = 87.48;
const NISAB_SILVER_GRAMS = 612.36;

/** Brand chart colours (docs/brand §7): one fixed token per asset family. */
const ASSET_COLORS: Record<AssetType, string> = {
    Cash: 'var(--chart-1)',
    Bank: 'var(--chart-1)',
    Gold: 'var(--chart-2)',
    Silver: 'var(--chart-2)',
    Stock: 'var(--chart-3)',
    Retirement: 'var(--chart-4)',
    Crypto: 'var(--chart-5)',
    Merchandise: 'var(--seq-3)',
    Debt_Receivable: 'var(--seq-4)',
    Real_Estate: 'var(--seq-6)',
};

// ─── Joint ownership ──────────────────────────────────────
// Zakat follows ownership: only your share of a joint asset or debt counts
// toward your Zakat and your Nisab. Unknown split → 50/50 (the Guide).

export function ownershipFraction(item: JointOwnership): number {
    if (item.ownership !== 'Joint') return 1;
    const share = Number(item.ownershipShare ?? DEFAULT_JOINT_SHARE);
    if (!Number.isFinite(share)) return DEFAULT_JOINT_SHARE / 100;
    return Math.min(100, Math.max(0, share)) / 100;
}

// ─── Calculation rules ────────────────────────────────────

export interface ResolvedRules {
    retirementApproach: RetirementApproach;
    retirementBasis: RetirementBasis;
    jewelryRule: JewelryRule;
    debtRule: DebtRule;
}

/** The rule for each setting, filling unset ones from the madhab or the Guide. */
export function resolveRules(settings: Pick<Settings, 'madhab' | 'retirementApproach' | 'retirementBasis' | 'jewelryRule' | 'debtRule'>): ResolvedRules {
    const hanafi = settings.madhab === 'Hanafi';
    return {
        retirementApproach: settings.retirementApproach ?? 'Yearly',
        retirementBasis: settings.retirementBasis ?? 'Holdings',
        jewelryRule: settings.jewelryRule ?? (hanafi ? 'Zakatable' : 'Exempt'),
        debtRule: settings.debtRule ?? (hanafi ? 'Twelve_Months' : 'Due_Now'),
    };
}

const debtRuleFor = (ruleOrMadhab: DebtRule | Madhab): DebtRule =>
    ruleOrMadhab === 'Twelve_Months' || ruleOrMadhab === 'Due_Now'
        ? ruleOrMadhab
        : resolveRules({ madhab: ruleOrMadhab }).debtRule;

// ─── Zakat Rate ───────────────────────────────────────────

export function getZakatRate(calcBasis: CalcBasis): number {
    return calcBasis === 'Hijri' ? 0.025 : 0.02577;
}

// ─── Nisab Threshold ──────────────────────────────────────

/** Base-currency units per USD, or NaN when the base currency has no rate. */
function usdToBaseRate(rates: Record<string, number>, baseCurrency: string): number {
    const b = (baseCurrency || 'USD').toUpperCase();
    if (b === 'USD') return 1;
    const r = rates[b];
    return r > 0 && Number.isFinite(r) ? 1 / r : NaN;
}

/** A finite, non-negative amount; anything else counts as 0 (debts go in as liabilities). */
const nonNegative = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
/** A percentage held to 0–100; not a number → `fallback`. */
const clampPercent = (n: number | undefined, fallback: number) =>
    typeof n === 'number' && Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : fallback;
// Returns nisab in base currency

export function calculateNisab(
    nisabStandard: NisabStandard,
    prices: PriceData,
    baseCurrency: string
): number {
    // Gold/silver prices are in USD — convert to base currency. With no rate
    // for the base currency, Nisab is unknown (NaN), never a 1:1 guess.
    const usdToBase = usdToBaseRate(prices.exchangeRates, baseCurrency);

    if (nisabStandard === 'Gold') {
        return NISAB_GOLD_GRAMS * prices.goldPerGram * usdToBase;
    }
    return NISAB_SILVER_GRAMS * prices.silverPerGram * usdToBase;
}

// ─── Liability Deduction (Fiqh-Based) ─────────────────────
// Per the Guide:
// Hanafi: Deduct one year worth of the following from assets:
//   - Outstanding utility/medical bills
//   - One year of mortgage/rent
//   - Credit balances (goods received, not paid)
//   - Outstanding salaries/service fees
//   - Dowry (if intending to pay this year)
//   - Personal loans due within a year
//   - One year of commercial loan payments

/** Monthly payment without its interest part: interest isn't deducted
 *  (backend docs/methodology/fiqh-review-queue.md, D1). */
export function monthlyPrincipal(l: Liability): number {
    const interest = nonNegative(l.monthlyInterest ?? 0);
    return Math.max(0, nonNegative(l.monthlyPayment) - interest);
}

const INTEREST_BEARING: LiabilityType[] = ['Mortgage', 'Student_Loan', 'Personal_Loan', 'Commercial_Loan', 'Credit_Balance'];

/** A long-term debt of a kind that usually charges interest, with no interest part entered. */
export function interestMissing(l: Liability): boolean {
    return !l.isImmediate && l.monthlyPayment > 0 && l.monthlyInterest === undefined && INTEREST_BEARING.includes(l.type);
}

export function calculateLiabilityDeduction(
    liabilities: Liability[],
    rule: DebtRule | Madhab,
    baseCurrency: string,
    exchangeRates: Record<string, number>
): number {
    if (debtRuleFor(rule) === 'Twelve_Months') {
        // Hanafi: deduct 12 months of payments for long-term debts,
        // or total amount for short-term/immediate debts. A year of payments
        // never deducts more than is still owed (same as the backend engine).
        return liabilities.reduce((sum, l) => {
            const owed = nonNegative(l.totalAmount);
            const amount = l.isImmediate ? owed : Math.min(owed, monthlyPrincipal(l) * 12);
            const converted = itemToBase(amount, l, baseCurrency, exchangeRates);
            return sum + converted * ownershipFraction(l);
        }, 0);
    }

    // Shafi/Maliki/Hanbali: only immediate debts
    return liabilities.reduce((sum, l) => {
        if (l.isImmediate) {
            return sum + itemToBase(nonNegative(l.totalAmount), l, baseCurrency, exchangeRates) * ownershipFraction(l);
        }
        return sum;
    }, 0);
}

// ─── Per-Asset Net Zakatable Value ────────────────────────
// Returns values ALREADY converted to base currency

export interface AssetNetValue {
    deductible: number;
    netZakatable: number;
    computedGrossInBase: number;
    /**
     * The Zakatable share of this holding isn't known yet (a long-term stock or
     * fund whose figure hasn't been looked up or entered). It counts as 0 until
     * the user resolves it; the dashboard lists it so it can't be missed.
     */
    pending?: boolean;
    /** Retirement accounts taxed on withdrawal: the tax and penalty estimate used. */
    retirementTax?: RetirementNet;
    /** Retirement approach B: worked out now, paid when the money is taken out. Not in netZakatable. */
    deferredZakatable?: number;
    /** Why nothing is Zakatable this year (locked account, someone else's account). */
    excludedReason?: string;
}

/** A long-term holding set to use filings whose figure hasn't been found or entered. */
export function isPendingHolding(asset: Asset): boolean {
    return (
        asset.type === 'Stock' &&
        asset.stockHoldingType === 'Long_Term' &&
        asset.zakatMethod === 'Filings' &&
        (asset.zakatableAssetPercent === undefined || asset.zakatableAssetPercent === null || Number.isNaN(asset.zakatableAssetPercent))
    );
}

/** Gold by karat (18K = 0.75), else the fineness typed (sterling silver 0.925), else pure. */
export function metalPurity(asset: Pick<Asset, 'type' | 'goldPurity' | 'fineness'>): number {
    if (asset.type === 'Gold' && typeof asset.goldPurity === 'number' && asset.goldPurity > 0 && asset.goldPurity <= 24) return asset.goldPurity / 24;
    const f = asset.fineness;
    if (typeof f === 'number' && Number.isFinite(f) && f > 0 && f <= 1) return f;
    // Older rows: a karat saved on a non-gold item still counts as before.
    if (typeof asset.goldPurity === 'number' && asset.goldPurity > 0 && asset.goldPurity <= 24) return asset.goldPurity / 24;
    return 1;
}

/** The user's own price per gram of pure metal, in the base currency, when set. */
export function userMetalPrice(settings: Pick<Settings, 'goldPricePerGram' | 'silverPricePerGram'>, metal: 'Gold' | 'Silver'): number | undefined {
    const v = metal === 'Gold' ? settings.goldPricePerGram : settings.silverPricePerGram;
    return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : undefined;
}

/** The Nisab in the base currency: the user's own metal price when set, else the market price. */
export function nisabFor(settings: Pick<Settings, 'nisabStandard' | 'baseCurrency' | 'goldPricePerGram' | 'silverPricePerGram'>, prices: PriceData): number {
    const own = userMetalPrice(settings, settings.nisabStandard === 'Gold' ? 'Gold' : 'Silver');
    if (own !== undefined) return (settings.nisabStandard === 'Gold' ? NISAB_GOLD_GRAMS : NISAB_SILVER_GRAMS) * own;
    return calculateNisab(settings.nisabStandard, prices, settings.baseCurrency);
}

const LOCK_FIELDS = ['lockedRate', 'lockedRateTo', 'lockedRateDate', 'lockedRateSource', 'lockedRateOfficial', 'lockedRateNote'] as const;

/** With "value other currencies at the Zakat date's rate", locks are ignored. */
export function withValuation<T extends object>(item: T, settings: Pick<Settings, 'currencyValuation'>): T {
    if (settings.currencyValuation !== 'zakat_date') return item;
    const out = { ...item } as Record<string, unknown>;
    for (const k of LOCK_FIELDS) delete out[k];
    return out as T;
}

/** An asset's full value in the base currency (gold/silver by weight at today's price). */
export function assetGrossInBase(
    asset: Asset,
    settings: Settings,
    exchangeRates: Record<string, number>,
    prices?: PriceData
): number {
    if ((asset.type === 'Gold' || asset.type === 'Silver') && !asset.isETF && asset.weightGrams && prices) {
        // Weight × purity × price per gram of pure metal.
        const purity = metalPurity(asset);
        // The user's own price (e.g. a dealer's quote) is already in the base currency.
        const own = userMetalPrice(settings, asset.type);
        if (own !== undefined) return nonNegative(asset.weightGrams * purity * own);
        const pricePerGram = asset.type === 'Gold' ? prices.goldPerGram : prices.silverPerGram;
        const valueInUSD = asset.weightGrams * pricePerGram * purity;
        // Convert USD to base currency
        // No base-currency rate: 0 (the base currency is listed as missing), never 1:1.
        const usdToBase = usdToBaseRate(exchangeRates, settings.baseCurrency);
        return nonNegative(valueInUSD * usdToBase);
    } else {
        // Convert gross value to base currency, at the rate locked when it was entered
        return nonNegative(itemToBase(asset.grossValue, asset, settings.baseCurrency, exchangeRates));
    }

}

export function calculateAssetNetValue(
    asset: Asset,
    settings: Settings,
    exchangeRates: Record<string, number>,
    prices?: PriceData,
    /** Tax estimates for all accounts at once (stacked); computed for this one alone if absent. */
    retirementNets?: Map<string, RetirementNet>
): AssetNetValue {
    const rules = resolveRules(settings);
    asset = withValuation(asset, settings);
    // The user's own rates (Settings → My Exchange Rates) count alongside the published ones.
    exchangeRates = effectiveRates(exchangeRates, settings.fxRates, settings.baseCurrency);
    const grossInBase = assetGrossInBase(asset, settings, exchangeRates, prices);

    // ── Retirement accounts (per Guide) ──
    if (asset.type === 'Retirement') {
        if (asset.retirementType === 'Mandatory') {
            // Mandatory retirement (pension, cash balance): NOT zakatable until received
            return { deductible: grossInBase, netZakatable: 0, computedGrossInBase: grossInBase };
        }
        // Legally someone else's (a child's UTMA or Coverdell, an RDSP beneficiary's,
        // a spouse's spousal RRSP): not the user's wealth (methodology accounts §8).
        if (asset.accountNotMine) {
            return { deductible: grossInBase, netZakatable: 0, computedGrossInBase: grossInBase, excludedReason: 'Belongs to someone else (a child, beneficiary or spouse): not counted in your Zakat.' };
        }
        // Voluntary accounts (401(k), IRA, RRSP, Roth, TFSA, ISA, pensions, brokerage...)
        const underAge = settings.isUnderRetirementAge !== false;

        // What you'd have in hand after tax, penalties and grant repayments, from the
        // backend's account rules (33 account types; rough fallback until loaded).
        let retirementTax: RetirementNet | undefined;
        if (usesWithdrawalEstimate(asset, settings)) {
            retirementTax = (retirementNets ?? estimateRetirementNets([asset], settings, exchangeRates, () => grossInBase)).get(asset.id);
        }
        const penalty = retirementTax ? retirementTax.penalty : underAge;

        // Locked (no withdrawal right at all), methodology accounts §7: not due under
        // A or C; under B worked out now and paid on access.
        const locked = retirementTax?.locked === true;

        // Approach C: not due while a withdrawal penalty would apply (or while locked).
        if (rules.retirementApproach === 'Penalty_Free' && (penalty || locked)) {
            return { deductible: grossInBase, netZakatable: 0, computedGrossInBase: grossInBase, retirementTax, excludedReason: locked ? retirementTax?.lockedReason : undefined };
        }

        const zakatablePercent = clampPercent(asset.zakatableAssetPercent, 40);
        // A locked account's in-hand value is what it would be once accessible:
        // the balance less tax, worked out by the estimate without the lock.
        const effectiveGross = retirementTax && !locked ? retirementTax.netInBase : grossInBase;

        // Holdings (the Guide): the Zakatable part of what's inside, after the
        // cost of withdrawing. Accessible: all of what you could withdraw.
        const netZakatable = rules.retirementBasis === 'Accessible'
            ? effectiveGross
            : effectiveGross * (zakatablePercent / 100);

        // Approach B: worked out now, paid when you get access.
        if (rules.retirementApproach === 'Deferred') {
            return { deductible: grossInBase, netZakatable: 0, computedGrossInBase: grossInBase, deferredZakatable: netZakatable, retirementTax };
        }
        if (locked) {
            return { deductible: grossInBase, netZakatable: 0, computedGrossInBase: grossInBase, retirementTax, excludedReason: retirementTax?.lockedReason ?? 'Locked: not due this year.' };
        }
        return { deductible: grossInBase - netZakatable, netZakatable, computedGrossInBase: grossInBase, retirementTax };
    }

    // ── Stocks (per Zoya Methodology) ──
    if (asset.type === 'Stock') {
        if (asset.stockHoldingType === 'Long_Term') {
            // Passive holdings: calculate based on method
            let zakatablePercent: number;

            if (asset.zakatMethod === 'Passive_Proxy') {
                // Scholar-approved 30% proxy
                zakatablePercent = 30;
            } else if (asset.zakatMethod === 'Filings') {
                // From the company's or fund's own filings (lib/zakat-data), as %
                // of market value. Not found yet: pending, never a silent proxy.
                if (isPendingHolding(asset)) {
                    return { deductible: 0, netZakatable: 0, computedGrossInBase: grossInBase, pending: true };
                }
                zakatablePercent = clampPercent(asset.zakatableAssetPercent, 0);
            } else if (asset.zakatMethod === 'Commodity_ETF') {
                // Commodity ETFs: 100% of market value
                zakatablePercent = 100;
            } else {
                // Manual: use the specified current assets percentage
                zakatablePercent = clampPercent(asset.zakatableAssetPercent, 40);
            }

            const netZakatable = grossInBase * (zakatablePercent / 100);
            return { deductible: grossInBase - netZakatable, netZakatable, computedGrossInBase: grossInBase };
        }
        // Active holdings (Short_Term): 100% market value, treated like cash
        return { deductible: 0, netZakatable: grossInBase, computedGrossInBase: grossInBase };
    }

    // ── Crypto (per Guide) ──
    if (asset.type === 'Crypto') {
        if (asset.cryptoIntent === 'Platform_Token') {
            // Platform tokens used within platform: NOT zakatable
            return { deductible: grossInBase, netZakatable: 0, computedGrossInBase: grossInBase };
        }
        // Currency (Bitcoin etc.) or Resale intent → 100% zakatable
        return { deductible: 0, netZakatable: grossInBase, computedGrossInBase: grossInBase };
    }

    // ── Real estate ──
    // Held to sell: Zakatable at market value, like trade goods. Your home or
    // a rental: the property itself isn't Zakatable; rent you've saved is
    // counted in your cash and bank balances.
    if (asset.type === 'Real_Estate') {
        if (asset.isForSale) {
            return { deductible: 0, netZakatable: grossInBase, computedGrossInBase: grossInBase };
        }
        return { deductible: grossInBase, netZakatable: 0, computedGrossInBase: grossInBase };
    }

    // ── Debt Receivable (per Guide) ──
    if (asset.type === 'Debt_Receivable') {
        if (asset.debtStrength === 'Strong') {
            // Strong debt: zakatable regardless of possession
            return { deductible: 0, netZakatable: grossInBase, computedGrossInBase: grossInBase };
        }
        // Weak or Intermediate: not zakatable until received
        return { deductible: grossInBase, netZakatable: 0, computedGrossInBase: grossInBase };
    }

    // ── Gold/Silver Jewelry exemption ──
    if ((asset.type === 'Gold' || asset.type === 'Silver') && asset.isJewelry) {
        if (rules.jewelryRule === 'Exempt') {
            // Worn jewelry exempt (Shafi'i, Maliki, Hanbali)
            return { deductible: grossInBase, netZakatable: 0, computedGrossInBase: grossInBase };
        }
        // Hanafi: jewelry IS zakatable
    }

    // ── Default: apply valuation percent ──
    const valuationMultiplier = clampPercent(asset.valuationPercent, 100) / 100;
    const netZakatable = grossInBase * valuationMultiplier;

    return { deductible: grossInBase - netZakatable, netZakatable: Math.max(0, netZakatable), computedGrossInBase: grossInBase };
}

// ─── Full Dashboard Calculation Pipeline ──────────────────

/**
 * @param interestToGiveAway interest earned but not yet given away, in the base
 *   currency. It must be given away in full, so it is not the owner's wealth and
 *   is deducted like a debt before the Nisab test (see src/lib/donations.ts).
 */
export function calculateDashboard(
    assets: Asset[],
    liabilities: Liability[],
    settings: Settings,
    prices: PriceData,
    interestToGiveAway = 0
): DashboardSummary {
    const zakatRate = getZakatRate(settings.calculationBasis);
    // Published rates plus the user's own. A currency with neither converts to 0
    // and is listed in missingRates, so the total is never a 1:1 guess.
    prices = { ...prices, exchangeRates: effectiveRates(prices.exchangeRates, settings.fxRates, settings.baseCurrency) };
    assets = assets.map((a) => withValuation(a, settings));
    liabilities = liabilities.map((l) => withValuation(l, settings));
    const nisabThreshold = nisabFor(settings, prices);
    const ownNisabPrice = userMetalPrice(settings, settings.nisabStandard === 'Gold' ? 'Gold' : 'Silver') !== undefined;
    const usedCurrencies = [
        ...assets
            .filter((a) => !((a.type === 'Gold' || a.type === 'Silver') && !a.isETF && a.weightGrams) && a.grossValue)
            .filter((a) => lockedRateInto(a, settings.baseCurrency) === undefined)
            .map((a) => a.currency),
        ...liabilities
            .filter((l) => l.totalAmount && lockedRateInto(l, settings.baseCurrency) === undefined)
            .map((l) => l.currency),
    ].filter(Boolean);
    const { missing: missingRates } = checkRates(usedCurrencies, settings.baseCurrency || 'USD', prices.exchangeRates);

    // Calculate each asset's net value (converted to base currency)
    let totalGrossAssets = 0;
    let totalDeductions = 0;
    let totalNetZakatableAssets = 0;
    const pendingHoldings: DashboardSummary['pendingHoldings'] = [];

    const assetBreakdownMap: Record<AssetType, number> = {
        Cash: 0, Bank: 0, Stock: 0, Crypto: 0, Retirement: 0,
        Gold: 0, Silver: 0, Merchandise: 0, Debt_Receivable: 0, Real_Estate: 0,
    };

    let totalDeferred = 0;

    // Retirement tax worked out for all accounts together, as if cashed out at once.
    const fxRates = effectiveRates(prices.exchangeRates, settings.fxRates, settings.baseCurrency);
    const retirementNets = estimateRetirementNets(assets, settings, fxRates, (a) => assetGrossInBase(a, settings, fxRates, prices));

    // Co-owners' shares you pay for, grouped by co-owner and status.
    const onBehalfMap = new Map<string, { coOwnerName: string; status: CoOwnerZakatStatus; zakatableValue: number }>();

    for (const asset of assets) {
        const { deductible, netZakatable, computedGrossInBase, pending, deferredZakatable } = calculateAssetNetValue(
            asset, settings, prices.exchangeRates, prices, retirementNets
        );
        // Only your share of a joint asset is yours.
        const mine = ownershipFraction(asset);
        totalDeferred += (deferredZakatable ?? 0) * mine;
        if (pending) {
            pendingHoldings.push({ id: asset.id, name: asset.name, ticker: asset.ticker, value: computedGrossInBase * mine });
        }

        totalGrossAssets += computedGrossInBase * mine;
        totalDeductions += deductible * mine;
        totalNetZakatableAssets += netZakatable * mine;
        assetBreakdownMap[asset.type] += netZakatable * mine;

        if (asset.ownership === 'Joint' && asset.payForCoOwner && mine < 1 && netZakatable > 0) {
            const coOwnerName = asset.coOwnerName?.trim() || 'Co-owner';
            const status: CoOwnerZakatStatus = asset.coOwnerZakatStatus ?? 'Unsure';
            const key = `${coOwnerName.toLowerCase()}|${status}`;
            const line = onBehalfMap.get(key) ?? { coOwnerName, status, zakatableValue: 0 };
            line.zakatableValue += netZakatable * (1 - mine);
            onBehalfMap.set(key, line);
        }
    }

    // A co-owner's share is never counted toward your Nisab. Whether Zakat is
    // due on it depends on their own wealth, which you confirm per asset; if
    // not confirmed, it's shown as optional giving.
    const onBehalf: OnBehalfLine[] = [...onBehalfMap.values()].map((l) => ({
        ...l,
        amount: l.zakatableValue * zakatRate,
    }));
    const onBehalfZakatDue = onBehalf.filter((l) => l.status === 'Due').reduce((s, l) => s + l.amount, 0);
    const onBehalfOptional = onBehalf.filter((l) => l.status !== 'Due').reduce((s, l) => s + l.amount, 0);

    // Liability deduction (converted to base currency, your share only)
    const totalLiabilities = liabilities.reduce((s, l) =>
        s + itemToBase(nonNegative(l.totalAmount), l, settings.baseCurrency, prices.exchangeRates) * ownershipFraction(l), 0
    );
    const liabilityDeduction = calculateLiabilityDeduction(
        liabilities, resolveRules(settings).debtRule, settings.baseCurrency, prices.exchangeRates
    );

    // Net zakatable wealth
    const interestDeduction = nonNegative(interestToGiveAway);
    const netZakatableWealth = Math.max(0, totalNetZakatableAssets - liabilityDeduction - interestDeduction);
    // Without live metal prices Nisab is unknown: don't say Zakat is or isn't due.
    // A base currency with no rate also leaves Nisab unknown (never priced 1:1).
    const pricesMissing = (!ownNisabPrice && !metalPricesKnown(prices)) || !Number.isFinite(nisabThreshold);
    const isAboveNisab = !pricesMissing && netZakatableWealth >= nisabThreshold;
    const zakatDue = isAboveNisab ? netZakatableWealth * zakatRate : 0;

    // Asset breakdown for charts
    const assetBreakdown = Object.entries(assetBreakdownMap)
        .filter(([, value]) => value > 0)
        .map(([type, value]) => ({
            type: type as AssetType,
            value,
            color: ASSET_COLORS[type as AssetType],
        }));

    return {
        source: 'app',
        totalGrossAssets,
        totalDeductions,
        totalNetZakatableAssets,
        totalLiabilities,
        liabilityDeduction,
        interestToGiveAway: interestDeduction,
        netZakatableWealth,
        nisabThreshold: Number.isFinite(nisabThreshold) ? nisabThreshold : 0,
        isAboveNisab,
        zakatRate,
        zakatDue,
        // Noted, not owed this year: shown so it can be paid on access.
        deferredZakat: totalDeferred * zakatRate,
        onBehalf,
        onBehalfZakatDue,
        onBehalfOptional,
        assetBreakdown,
        pendingHoldings,
        missingRates,
        pricesMissing,
    };
}

