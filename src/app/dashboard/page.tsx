'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useZakatStore } from '@/lib/store';
import { zakatPaidForYear } from '@/lib/donations';
import ModuleSlot from '@/components/flow/ModuleSlot';
import YearSelector from '@/components/YearSelector';
import WealthChart from '@/components/dashboard/WealthChart';
import ZakatDueCard from '@/components/dashboard/ZakatDueCard';
import NisabDropCard from '@/components/dashboard/NisabDropCard';
import ZakatDateLine from '@/components/dashboard/ZakatDateLine';
import RecordPaymentButton from '@/components/dashboard/RecordPaymentButton';
import { wealthFlow } from '@/lib/wealth-flow';
import { gregorianToHijri } from '@/lib/hijri-calendar';
import { metalPricesKnown } from '@/lib/types';
import { buttonVariants } from '@/components/ui/button';

const MADHAB_LABEL: Record<string, string> = { Hanafi: 'Hanafi', Shafi: "Shafi'i", Maliki: 'Maliki', Hanbali: 'Hanbali' };

/** This year's folio (brand v2 §12): one big figure, one main action, the working as a ledger. */
export default function DashboardPage() {
    const { dashboard, settings, prices, history, donations, loadStatus, selectedYear, getAssetsForYear } = useZakatStore();
    const isLoading = loadStatus !== 'ready';
    const yearAssets = getAssetsForYear(selectedYear);
    const flow = useMemo(() => wealthFlow(yearAssets, settings, prices, dashboard), [yearAssets, settings, prices, dashboard]);
    const hijriYear = useMemo(() => gregorianToHijri(new Date()).year, []);
    const isCurrentYear = selectedYear === String(new Date().getFullYear());
    const lastYear = useMemo(
        () => history.filter((h) => h.year < selectedYear).sort((a, b) => b.year.localeCompare(a.year))[0],
        [history, selectedYear]
    );

    const finalized = history.find((h) => h.year === selectedYear);
    const due = finalized ? finalized.zakatPaid : dashboard.zakatDue;
    const paid = useMemo(() => zakatPaidForYear(donations, selectedYear), [donations, selectedYear]);
    const remaining = Math.max(0, Math.round((due - paid) * 100) / 100);
    const canPay = due > 0 && remaining > 0;

    const formatCurrency = (n: number) =>
        new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: settings.baseCurrency || 'USD',
            maximumFractionDigits: 0,
        }).format(n);
    const figure = (n: number) => Math.round(n).toLocaleString('en-US');
    const ratePct = `${+(dashboard.zakatRate * 100).toFixed(3)}%`;
    const pending = dashboard.pendingHoldings?.length ?? 0;

    if (isLoading) return <OverviewSkeleton />;

    return (
        <div className="mx-auto max-w-[1160px] space-y-5 pb-10">
            <header className="flex flex-col gap-5 pb-2 lg:flex-row lg:items-end lg:justify-between">
                <div className="min-w-0">
                    <h1 className="font-display text-[2.5rem] leading-none text-foreground sm:text-title">
                        Folio {selectedYear}
                        {isCurrentYear && <span className="text-muted-foreground"> · {hijriYear} AH</span>}
                    </h1>
                    <p className="mt-2.5 text-[15px] leading-6 text-muted-foreground">
                        {settings.preset ? 'Your chosen scholars' : (MADHAB_LABEL[settings.madhab] ?? settings.madhab)} ·{' '}
                        {settings.nisabStandard.toLowerCase()} nisab · <ZakatDateLine anniversaryHijri={settings.anniversaryHijri} />
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    <YearSelector showCopyPrompt={false} />
                    <Link href="/dashboard/assets" className={buttonVariants({ variant: canPay ? 'outline' : 'default' })}>
                        Add an asset
                    </Link>
                    {canPay && <RecordPaymentButton remaining={remaining} year={selectedYear} className="order-first w-full sm:order-none sm:w-auto" />}
                </div>
            </header>

            <ZakatDueCard format={formatCurrency} assetCount={yearAssets.length} />

            {/* Report a drop below the Nisab during the Zakat year (moves or pauses the Zakat date) */}
            <NisabDropCard />

            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.55fr_1fr]">
                <WealthChart flow={flow} format={formatCurrency} />

                <section className="rounded-xl border border-border bg-card p-5 text-card-foreground sm:p-7" aria-labelledby="working-title">
                    <h2 id="working-title" className="font-display text-[1.75rem] leading-tight text-foreground">The working</h2>
                    <p className="mt-1 mb-4 text-sm text-muted-foreground">From what you own to what you owe</p>
                    <div className="text-[15px]">
                        <Row label="Everything you own" value={figure(dashboard.totalGrossAssets)} />
                        <Row label={<>Not zakatable <sup className="text-brass">†</sup></>} value={`−${figure(dashboard.totalDeductions)}`} />
                        <Row label="Debts taken off" value={dashboard.liabilityDeduction > 0 ? `−${figure(dashboard.liabilityDeduction)}` : '0'} />
                        {dashboard.interestToGiveAway > 0 && (
                            <Row label="Interest to give away (not your wealth)" value={`−${figure(dashboard.interestToGiveAway)}`} />
                        )}
                        <Row total label={pending > 0 ? 'Zakatable wealth, at least' : 'Zakatable wealth'} value={figure(dashboard.netZakatableWealth)} />
                        <Row
                            label={`Nisab, ${settings.nisabStandard === 'Gold' ? '87.48 g of gold' : '612.36 g of silver'}`}
                            value={dashboard.pricesMissing ? '—' : figure(dashboard.nisabThreshold)}
                        />
                        <div className="ledger-row pt-4">
                            <span className="flex items-center gap-2 font-medium text-foreground">
                                <span className="portion-mark" aria-hidden />
                                {dashboard.onBehalf.length > 0 ? 'Your Zakat' : 'Zakat'} at {ratePct}
                            </span>
                            <span className="leader" aria-hidden />
                            <span className="text-total font-semibold text-brass-ink">{formatCurrency(dashboard.zakatDue)}</span>
                        </div>

                        {/* Retirement approach B: noted now, paid on access */}
                        {dashboard.deferredZakat > 0 && (
                            <Row
                                label={
                                    <>
                                        Retirement Zakat, noted
                                        <span className="block text-[13px] text-muted-foreground">Not included above: paid when you take the money out</span>
                                    </>
                                }
                                value={`(${figure(dashboard.deferredZakat)})`}
                                muted
                            />
                        )}

                        {/* Joint accounts: Zakat paid for co-owners, never part of your nisab */}
                        {dashboard.onBehalf.length > 0 && (
                            <div className="mt-4 border-t border-border pt-3">
                                <p className="text-sm font-semibold text-muted-foreground">Paid for co-owners</p>
                                {dashboard.onBehalf.map((l) => (
                                    <Row
                                        key={`${l.coOwnerName}|${l.status}`}
                                        label={
                                            <>
                                                {l.coOwnerName}
                                                <span className="block text-[13px] text-muted-foreground">
                                                    {l.status === 'Due' ? `Zakat on their share (${formatCurrency(l.zakatableValue)})` : 'Optional: their Zakat isn’t confirmed as due'}
                                                </span>
                                            </>
                                        }
                                        value={l.status === 'Due' ? figure(l.amount) : `(${figure(l.amount)})`}
                                        muted={l.status !== 'Due'}
                                    />
                                ))}
                                <div className="ledger-row ledger-total">
                                    <span className="text-foreground">Total to pay</span>
                                    <span className="leader" aria-hidden />
                                    <span className="text-total font-semibold text-brass-ink">{formatCurrency(dashboard.zakatDue + dashboard.onBehalfZakatDue)}</span>
                                </div>
                                {dashboard.onBehalfOptional > 0 && (
                                    <p className="mt-2 text-[13px] text-muted-foreground">
                                        Amounts in brackets aren&rsquo;t included. Zakat is only due on a co-owner&rsquo;s share if their own wealth reaches nisab; mark them &ldquo;Yes&rdquo; on the asset once confirmed.
                                    </p>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="mt-5 space-y-2 text-[13px] leading-5 text-muted-foreground">
                        <p>
                            <sup className="text-brass">†</sup> The parts of what you own that don&rsquo;t count, such as the estimated tax and early-withdrawal penalty on
                            retirement funds.
                        </p>
                        {pending > 0 && (
                            <p className="text-warning">
                                {pending} holding{pending === 1 ? ' needs' : 's need'} a figure before the total is final.{' '}
                                <Link href="/dashboard/zakat" className="underline decoration-brass underline-offset-4 text-foreground">Add the figure</Link>
                            </p>
                        )}
                        {dashboard.source === 'engine' && dashboard.engine ? (
                            <p className="tabular-nums">
                                Worked out on your device with the published Zakatfolio engine
                                {dashboard.engine.nisabPriceDate && <> · nisab at the {dashboard.engine.nisabPriceSource ?? 'published'} price of {dashboard.engine.nisabPriceDate}</>}
                                {dashboard.engine.ratesDate && <> · exchange rates of {dashboard.engine.ratesDate}</>}
                                {dashboard.engine.includesEstimates && (
                                    <>
                                        {' '}· includes estimates,{' '}
                                        <Link href="/dashboard/zakat" className="underline decoration-brass underline-offset-4 text-foreground">marked on Review</Link>
                                    </>
                                )}
                            </p>
                        ) : metalPricesKnown(prices) ? (
                            <p className="tabular-nums">
                                Gold US${prices.goldPerGram.toFixed(2)}/g · silver US${prices.silverPerGram.toFixed(2)}/g
                                {prices.lastUpdated && (
                                    <>
                                        {' '}· market price at{' '}
                                        {new Date(prices.lastUpdated).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                    </>
                                )}
                            </p>
                        ) : (
                            <p className="text-warning">Today&rsquo;s gold and silver prices couldn&rsquo;t be loaded, so nisab isn&rsquo;t shown. Reload in a few minutes.</p>
                        )}
                        <p>
                            {lastYear ? <>Last year: {formatCurrency(lastYear.zakatPaid)} for {lastYear.year}. </> : null}
                            <Link href="/dashboard/history" className="underline decoration-brass underline-offset-4 text-foreground">Past years</Link>
                        </p>
                    </div>
                </section>
            </div>

            {/* Companion apps (Wasiyyah in V2); empty while every module is off */}
            <ModuleSlot slot="overview" />
        </div>
    );
}

function Row({ label, value, total, muted }: { label: React.ReactNode; value: string; total?: boolean; muted?: boolean }) {
    return (
        <div className={total ? 'ledger-row ledger-total' : 'ledger-row'}>
            <span className="text-foreground">{label}</span>
            <span className="leader" aria-hidden />
            <span className={muted ? 'text-muted-foreground' : 'text-foreground'}>{value}</span>
        </div>
    );
}

function OverviewSkeleton() {
    return (
        <div className="mx-auto max-w-[1160px] space-y-5" aria-busy="true" aria-label="Loading your folio">
            <div className="space-y-3">
                <div className="skeleton h-11 w-64" />
                <div className="skeleton h-4 w-96 max-w-full" />
            </div>
            <div className="rounded-xl border border-border bg-card p-7 space-y-4">
                <div className="skeleton h-4 w-32" />
                <div className="skeleton h-20 w-72" />
                <div className="skeleton h-1 w-full" />
            </div>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.55fr_1fr]">
                <div className="rounded-xl border border-border bg-card p-7"><div className="skeleton h-72 w-full" /></div>
                <div className="rounded-xl border border-border bg-card p-7"><div className="skeleton h-72 w-full" /></div>
            </div>
        </div>
    );
}
