/**
 * The dashboard figures from the backend's whole-wealth engine (engine.mjs),
 * so Overview, History and Review all show one engine's number. The app's own
 * engine (zakat-engine.ts) is only the fallback while engine.mjs loads or if it
 * can't, and the source of the parts the backend engine doesn't model: Zakat
 * paid for co-owners and retirement Zakat noted for later (approach B).
 */

import type { Asset, AssetType, DashboardSummary } from '../types';
import type { ZakatResult } from './whole-wealth-types';

/** The id of the line the adapter adds for interest still to give away. */
export const INTEREST_LINE_ID = 'interest-to-give-away';

const COLORS: Record<AssetType, string> = {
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

/** The engine's Zakatable amount for each asset (your share), by asset id. Null: not calculated. */
export function engineAssetZakatable(r: ZakatResult): Map<string, number | null> {
    return new Map(r.assets.map((l) => [l.id, l.zakatable]));
}

export function dashboardFromEngine(app: DashboardSummary, r: ZakatResult, assets: Asset[]): DashboardSummary {
    const byId = new Map(assets.map((a) => [a.id, a]));
    const breakdown = new Map<AssetType, number>();
    for (const line of r.assets) {
        const a = byId.get(line.id);
        if (!a || !line.zakatable) continue;
        breakdown.set(a.type, (breakdown.get(a.type) ?? 0) + line.zakatable);
    }

    const interest = r.liabilities.find((l) => l.id === INTEREST_LINE_ID);
    const interestDeducted = interest?.deducted ?? 0;
    const liabilityDeduction = Math.max(0, r.totals.deducted - interestDeducted);

    // Holdings the engine couldn't work out are listed like the app's pending ones.
    const pending = new Map(app.pendingHoldings.map((p) => [p.id, p]));
    for (const n of r.needsInput) {
        const a = byId.get(n.id);
        if (!a || pending.has(a.id)) continue;
        const line = r.assets.find((l) => l.id === n.id);
        pending.set(a.id, { id: a.id, name: a.name, ticker: a.ticker, value: line?.value ?? 0 });
    }

    const threshold = r.nisab.threshold;
    const incomplete = r.outcome.status === 'incomplete';
    // Incomplete: the lower bound, so the figure reads "at least".
    const zakatDue = r.outcome.zakatDue ?? (incomplete ? r.outcome.bounds.low : 0);

    return {
        ...app,
        totalGrossAssets: r.totals.value,
        totalDeductions: Math.max(0, r.totals.value - r.totals.zakatable),
        totalNetZakatableAssets: r.totals.zakatable,
        liabilityDeduction,
        interestToGiveAway: interestDeducted,
        netZakatableWealth: r.totals.net,
        nisabThreshold: threshold ?? 0,
        isAboveNisab: r.outcome.status === 'due' || (incomplete && threshold !== null && r.totals.netBounds.low >= threshold),
        zakatRate: r.rate,
        zakatDue,
        assetBreakdown: [...breakdown.entries()]
            .filter(([, v]) => v > 0)
            .map(([type, value]) => ({ type, value, color: COLORS[type] })),
        pendingHoldings: [...pending.values()],
        pricesMissing: threshold === null,
        source: 'engine',
        engine: {
            asOf: r.asOf,
            ratesDate: r.ratesDate,
            nisabPriceSource: r.nisab.priceSource,
            nisabPriceDate: r.nisab.priceDate,
            includesEstimates: r.outcome.includesEstimates,
            incomplete,
            summary: r.outcome.summary,
            warnings: r.warnings,
        },
    };
}
