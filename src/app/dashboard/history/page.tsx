'use client';

import { useState } from 'react';
import { useZakatStore } from '@/lib/store';
import { ArrowRight, X } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';

// ─── Approximate historical gold & silver per gram (USD) ──
// Used as defaults for past year nisab estimates
const HISTORICAL_GOLD_PER_GRAM: Record<string, number> = {
    '2020': 57.0, '2021': 58.0, '2022': 58.5, '2023': 63.5,
    '2024': 75.0, '2025': 88.0,
};
const HISTORICAL_SILVER_PER_GRAM: Record<string, number> = {
    '2020': 0.65, '2021': 0.82, '2022': 0.70, '2023': 0.76,
    '2024': 0.90, '2025': 1.05,
};

const GOLD_NISAB_GRAMS = 87.48;
const SILVER_NISAB_GRAMS = 612.36;

function getHistoricalNisab(year: string, standard: 'Gold' | 'Silver'): number | null {
    if (standard === 'Gold') {
        const price = HISTORICAL_GOLD_PER_GRAM[year];
        return price ? Math.round(price * GOLD_NISAB_GRAMS) : null;
    }
    const price = HISTORICAL_SILVER_PER_GRAM[year];
    return price ? Math.round(price * SILVER_NISAB_GRAMS) : null;
}

export default function HistoryPage() {
    const { history, dashboard, settings, selectedYear, setSelectedYear, getAssetsForYear, getLiabilitiesForYear, getYearsWithData } = useZakatStore();
    const router = useRouter();
    const [showBackfill, setShowBackfill] = useState(false);
    const [showFinalizeModal, setShowFinalizeModal] = useState(false);
    const [showQuickAdd, setShowQuickAdd] = useState(false);

    // Finalize form state
    const [fNisab, setFNisab] = useState('');
    const [fZakatPaid, setFZakatPaid] = useState('');
    const [fRecipients, setFRecipients] = useState('');

    // Quick-add form state (for years with no asset data — just zakat paid)
    const [qaYear, setQaYear] = useState('');
    const [qaNisab, setQaNisab] = useState('');
    const [qaZakatPaid, setQaZakatPaid] = useState('');
    const [qaTotalAssets, setQaTotalAssets] = useState('');
    const [qaRecipients, setQaRecipients] = useState('');

    const currentYear = new Date().getFullYear();
    const START_YEAR = 2020;
    const availableYears = Array.from(
        { length: currentYear - START_YEAR },
        (_, i) => (currentYear - 1 - i).toString()
    );

    const yearsWithData = getYearsWithData();

    const formatCurrency = (n: number) =>
        new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: settings.baseCurrency || 'USD',
            maximumFractionDigits: 0,
        }).format(n);

    // ─── Open finalize modal ──────────────────────────────
    const openFinalizeModal = () => {
        // Holdings without a Zakatable figure count as zero, so the total would be too low.
        // Send the user to the review step, where each one can be looked up or entered.
        // Without today's metal prices Nisab and Zakat are unknown; the Zakat page explains why.
        if ((dashboard.pendingHoldings?.length ?? 0) > 0 || dashboard.pricesMissing) {
            window.location.assign('/dashboard/zakat');
            return;
        }
        // Pre-fill with live dashboard values for current year, or historical nisab for past years
        const isCurrentYear = selectedYear === currentYear.toString();
        let nisabDefault = dashboard.nisabThreshold;

        if (!isCurrentYear) {
            const historical = getHistoricalNisab(selectedYear, settings.nisabStandard);
            if (historical) nisabDefault = historical;
        }

        setFNisab(Math.round(nisabDefault).toString());
        // What you pay: your Zakat plus any confirmed co-owner Zakat on joint accounts.
        setFZakatPaid(Math.round(dashboard.zakatDue + dashboard.onBehalfZakatDue).toString());
        setFRecipients('');
        setShowFinalizeModal(true);
    };

    // ─── Open quick-add modal ─────────────────────────────
    const openQuickAdd = () => {
        setQaYear(availableYears.find((y) => !history.some((h) => h.year === y)) || '2024');
        setQaNisab('');
        setQaZakatPaid('');
        setQaTotalAssets('');
        setQaRecipients('');
        setShowQuickAdd(true);
    };

    // Update nisab when quick-add year changes
    const handleQaYearChange = (year: string) => {
        setQaYear(year);
        const historical = getHistoricalNisab(year, settings.nisabStandard);
        if (historical) setQaNisab(historical.toString());
    };

    // ─── Finalize with editable values ────────────────────
    const handleFinalize = async () => {
        if (dashboard.pricesMissing) return;
        const nisab = Number(fNisab) || dashboard.nisabThreshold;
        const zakatPaid = Number(fZakatPaid) || dashboard.zakatDue + dashboard.onBehalfZakatDue;
        const netZakatable = dashboard.netZakatableWealth;

        const entry = {
            year: selectedYear,
            dateFinalized: new Date().toISOString().split('T')[0],
            totalAssets: dashboard.totalGrossAssets,
            totalLiabilities: dashboard.totalLiabilities,
            netZakatable,
            nisabThresholdUsed: nisab,
            zakatPaid,
            recipientsList: fRecipients,
        };

        useZakatStore.getState().saveHistoryEntry(entry);
        setShowFinalizeModal(false);
    };

    // ─── Quick-add (no asset data needed) ─────────────────
    const handleQuickAdd = async () => {
        const entry = {
            year: qaYear,
            dateFinalized: new Date().toISOString().split('T')[0],
            totalAssets: Number(qaTotalAssets) || 0,
            totalLiabilities: 0,
            netZakatable: Number(qaTotalAssets) || 0,
            nisabThresholdUsed: Number(qaNisab) || 0,
            zakatPaid: Number(qaZakatPaid) || 0,
            recipientsList: qaRecipients,
        };

        useZakatStore.getState().saveHistoryEntry(entry);
        setShowQuickAdd(false);
    };

    const handleBackfillYear = (year: string) => {
        setSelectedYear(year);
        setShowBackfill(false);
        router.push('/dashboard/assets');
    };

    // Check if selected year has any data
    const selectedYearAssets = getAssetsForYear(selectedYear);
    const selectedYearLiabilities = getLiabilitiesForYear(selectedYear);
    const selectedYearHasData = selectedYearAssets.length > 0 || selectedYearLiabilities.length > 0;

    // One row per year: finalized years from History, the selected year live, other years with entries.
    const allYears = [...new Set([...history.map((h) => h.year), ...yearsWithData, selectedYear])].sort((x, y) => y.localeCompare(x));
    const fmtDay = (d: string) => new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });

    return (
        <div className="mx-auto max-w-[1000px] space-y-5 pb-10">
            <header className="flex flex-col gap-5 pb-2 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <h1 className="font-display text-[2.5rem] leading-none text-foreground sm:text-title">Past years</h1>
                    <p className="mt-2.5 text-[15px] text-muted-foreground">Every year&rsquo;s Zakat, kept in your sheet</p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    <button type="button" onClick={openQuickAdd} className={buttonVariants({ variant: 'outline' })}>
                        Add a past year
                    </button>
                    <button type="button" onClick={() => setShowBackfill(true)} className={buttonVariants({ variant: 'outline' })}>
                        Fill in a past year
                    </button>
                    <button
                        type="button"
                        onClick={openFinalizeModal}
                        disabled={!selectedYearHasData}
                        className={cn(buttonVariants(), 'order-first w-full sm:order-none sm:w-auto')}
                    >
                        Finalize {selectedYear}
                    </button>
                </div>
            </header>

            <section className="rounded-xl border border-border bg-card px-5 pt-2 pb-3 sm:px-7" aria-label="Years">
                <div className="hidden grid-cols-[120px_1fr_130px_120px_120px_120px] gap-4 border-b border-border pt-4 pb-2 text-[13px] text-muted-foreground md:grid">
                    <span>Year</span>
                    <span />
                    <span className="text-right">Owned</span>
                    <span className="text-right">Owed</span>
                    <span className="text-right">Nisab</span>
                    <span className="flex items-center justify-end gap-2"><span className="portion-mark" aria-hidden />Zakat</span>
                </div>
                {allYears.map((year) => {
                    const entry = history.find((h) => h.year === year);
                    const live = !entry && year === selectedYear;
                    const counts = `${getAssetsForYear(year).length} assets · ${getLiabilitiesForYear(year).length} debts`;
                    const figures = entry
                        ? [entry.totalAssets, entry.totalLiabilities, entry.nisabThresholdUsed, entry.zakatPaid]
                        : live && selectedYearHasData
                          ? [dashboard.totalGrossAssets, dashboard.totalLiabilities, dashboard.nisabThreshold, dashboard.zakatDue]
                          : null;
                    return (
                        <div
                            key={year}
                            className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1 border-t border-border py-4 text-[15px] tabular-nums first-of-type:border-t-0 md:grid-cols-[120px_1fr_130px_120px_120px_120px] md:first-of-type:border-t-0"
                        >
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedYear(year);
                                    router.push('/dashboard/assets');
                                }}
                                className="text-left font-display text-[1.5rem] leading-none text-foreground hover:underline decoration-brass underline-offset-4"
                                aria-label={`Open ${year}`}
                            >
                                {year}
                            </button>
                            <span className="order-last col-span-2 text-[13px] text-muted-foreground md:order-none md:col-span-1">
                                {entry
                                    ? `Finalized ${fmtDay(entry.dateFinalized)}`
                                    : live
                                      ? selectedYearHasData
                                          ? `In progress, today’s prices · ${counts}`
                                          : 'Nothing added yet'
                                      : `Not finalized · ${counts}`}
                            </span>
                            {figures ? (
                                <>
                                    <span className="hidden text-right text-foreground md:block">{formatCurrency(figures[0])}</span>
                                    <span className="hidden text-right text-muted-foreground md:block">{figures[1] ? `−${formatCurrency(figures[1])}` : '–'}</span>
                                    <span className="hidden text-right text-muted-foreground md:block">{formatCurrency(figures[2])}</span>
                                    <span className="text-right font-medium text-brass-ink">{formatCurrency(figures[3])}</span>
                                </>
                            ) : (
                                <span className="text-right text-muted-foreground md:col-span-4">–</span>
                            )}
                        </div>
                    );
                })}
            </section>

            {history.length === 0 && (
                <p className="text-[15px] leading-6 text-muted-foreground">
                    When you finalize a year, its figures are saved here and don&rsquo;t change if prices move. To record an earlier year
                    with just the amount you paid, use Add a past year.
                </p>
            )}

            {/* ─── Finalize Confirmation Modal ──────────────── */}
            {showFinalizeModal && (
                <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
                    <div className="absolute inset-0 bg-foreground/25 dark:bg-black/50" onClick={() => setShowFinalizeModal(false)} />
                    <div className="absolute inset-x-0 bottom-0 top-16 overflow-y-auto rounded-t-[20px] bg-card text-card-foreground shadow-overlay px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:inset-y-0 sm:left-auto sm:top-0 sm:w-[520px] sm:rounded-none sm:border-l sm:border-border sm:px-8 sm:pt-8">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="font-display text-[2rem] leading-none text-foreground">Finalize {selectedYear}</h2>
                            <button onClick={() => setShowFinalizeModal(false)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground">
                                <X size={20} />
                            </button>
                        </div>

                        {/* Summary */}
                        <div className="rounded-lg border border-border p-4 mb-6">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-xs font-medium text-muted-foreground mb-1">Gross assets</p>
                                    <p className="text-sm font-semibold text-foreground">{formatCurrency(dashboard.totalGrossAssets)}</p>
                                </div>
                                <div>
                                    <p className="text-xs font-medium text-muted-foreground mb-1">Net zakatable</p>
                                    <p className="text-sm font-semibold text-foreground">{formatCurrency(dashboard.netZakatableWealth)}</p>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-5">
                            {/* Nisab — editable */}
                            <div>
                                <label className="field-label">
                                    Nisab ({settings.nisabStandard})
                                    {selectedYear !== currentYear.toString() && (
                                        <span className="ml-2 text-warning text-xs">
                                            — auto-filled with ~{selectedYear} avg
                                        </span>
                                    )}
                                </label>
                                <input
                                    type="number"
                                    value={fNisab}
                                    onChange={(e) => setFNisab(e.target.value)}
                                    placeholder="Enter nisab value"
                                    className="field w-full"
                                />
                                <p className="text-xs text-muted-foreground mt-2">
                                    {settings.nisabStandard === 'Gold'
                                        ? `Gold nisab = 87.48 g × price/g at time of calculation`
                                        : `Silver nisab = 612.36 g × price/g at time of calculation`}
                                </p>
                            </div>

                            {/* Zakat Paid — editable */}
                            <div>
                                <label className="field-label">Zakat paid or due</label>
                                <input
                                    type="number"
                                    value={fZakatPaid}
                                    onChange={(e) => setFZakatPaid(e.target.value)}
                                    placeholder="0"
                                    className="field w-full"
                                />
                            </div>

                            {/* Recipients — optional */}
                            <div>
                                <label className="field-label">Recipients (optional)</label>
                                <input
                                    type="text"
                                    value={fRecipients}
                                    onChange={(e) => setFRecipients(e.target.value)}
                                    placeholder="e.g. Local masjid, relatives"
                                    className="field w-full"
                                />
                            </div>

                            <button
                                onClick={handleFinalize}
                                className={cn(buttonVariants(), 'mt-4 w-full')}
                            >
                                Finalize {selectedYear}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ─── Add a past year Modal ──────────────────── */}
            {showQuickAdd && (
                <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
                    <div className="absolute inset-0 bg-foreground/25 dark:bg-black/50" onClick={() => setShowQuickAdd(false)} />
                    <div className="absolute inset-x-0 bottom-0 top-16 overflow-y-auto rounded-t-[20px] bg-card text-card-foreground shadow-overlay px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:inset-y-0 sm:left-auto sm:top-0 sm:w-[520px] sm:rounded-none sm:border-l sm:border-border sm:px-8 sm:pt-8">
                        <div className="flex items-center justify-between mb-3">
                            <h2 className="font-display text-[2rem] leading-none text-foreground">Add a past year</h2>
                            <button onClick={() => setShowQuickAdd(false)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground">
                                <X size={20} />
                            </button>
                        </div>
                        <p className="text-sm font-medium text-muted-foreground mb-6">
                            Record a past year&rsquo;s zakat without needing to enter individual assets.
                        </p>

                        <div className="space-y-5">
                            {/* Year */}
                            <div>
                                <label className="field-label">Year</label>
                                <div className="grid grid-cols-5 gap-2">
                                    {availableYears.slice(0, 5).map((y) => {
                                        const isFinalized = history.some((h) => h.year === y);
                                        return (
                                            <button
                                                key={y}
                                                type="button"
                                                onClick={() => handleQaYearChange(y)}
                                                disabled={isFinalized}
                                                className={`px-2 py-2 rounded-lg text-sm font-medium transition-all border ${qaYear === y
                                                    ? 'border-primary bg-primary/8 text-foreground'
                                                    : isFinalized
                                                        ? 'bg-secondary/50 text-muted-foreground opacity-50 cursor-not-allowed border-transparent'
                                                        : 'bg-background text-foreground border-border hover:bg-secondary/50'
                                                    }`}
                                            >
                                                {y}
                                                {isFinalized && <span className="block text-[9px] mt-0.5 opacity-70">done</span>}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Nisab */}
                            <div>
                                <label className="field-label">
                                    Nisab ({settings.nisabStandard})
                                    {qaNisab && (
                                        <span className="ml-2 text-warning text-xs">
                                            — auto-filled with ~{qaYear} avg
                                        </span>
                                    )}
                                </label>
                                <input
                                    type="number"
                                    value={qaNisab}
                                    onChange={(e) => setQaNisab(e.target.value)}
                                    placeholder="Enter nisab value for that year"
                                    className="field w-full"
                                />
                            </div>

                            {/* Total Assets (optional) */}
                            <div>
                                <label className="field-label">Total Assets (optional)</label>
                                <input
                                    type="number"
                                    value={qaTotalAssets}
                                    onChange={(e) => setQaTotalAssets(e.target.value)}
                                    placeholder="0"
                                    className="field w-full"
                                />
                            </div>

                            {/* Zakat Paid */}
                            <div>
                                <label className="field-label">Zakat Paid</label>
                                <input
                                    type="number"
                                    value={qaZakatPaid}
                                    onChange={(e) => setQaZakatPaid(e.target.value)}
                                    placeholder="0"
                                    className="field w-full"
                                />
                            </div>

                            {/* Recipients */}
                            <div>
                                <label className="field-label">Recipients (optional)</label>
                                <input
                                    type="text"
                                    value={qaRecipients}
                                    onChange={(e) => setQaRecipients(e.target.value)}
                                    placeholder="e.g. Local masjid, relatives"
                                    className="field w-full"
                                />
                            </div>

                            <button
                                onClick={handleQuickAdd}
                                disabled={!qaYear || !qaZakatPaid}
                                className={cn(buttonVariants(), 'mt-4 w-full')}
                            >
                                Add {qaYear}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Backfill modal */}
            {showBackfill && (
                <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
                    <div className="absolute inset-0 bg-foreground/25 dark:bg-black/50" onClick={() => setShowBackfill(false)} />
                    <div className="absolute inset-x-0 bottom-0 top-16 overflow-y-auto rounded-t-[20px] bg-card text-card-foreground shadow-overlay px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:inset-y-0 sm:left-auto sm:top-0 sm:w-[520px] sm:rounded-none sm:border-l sm:border-border sm:px-8 sm:pt-8">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="font-display text-[2rem] leading-none text-foreground">
                                Fill in a past year
                            </h3>
                            <button onClick={() => setShowBackfill(false)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground">
                                <X size={20} />
                            </button>
                        </div>
                        <p className="text-sm font-medium text-muted-foreground mb-6">
                            Select a year to add or edit its assets and liabilities. You&rsquo;ll be taken to the Assets page for that year.
                        </p>

                        <div className="space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                            {availableYears.map((year) => {
                                const hasData = yearsWithData.includes(year);
                                const isFinalized = history.some((h) => h.year === year);
                                return (
                                    <button
                                        key={year}
                                        onClick={() => handleBackfillYear(year)}
                                        className="w-full flex items-center justify-between px-4 py-3 rounded-lg bg-background border border-border text-sm font-medium text-foreground hover:bg-accent transition-all"
                                    >
                                        <span>{year}</span>
                                        <div className="flex items-center gap-2">
                                            {hasData && (
                                                <span className="text-[13px] text-muted-foreground">
                                                    Has entries
                                                </span>
                                            )}
                                            {isFinalized && (
                                                <span className="text-[13px] text-muted-foreground">
                                                    · finalized
                                                </span>
                                            )}
                                            <ArrowRight size={14} className="text-muted-foreground" />
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
