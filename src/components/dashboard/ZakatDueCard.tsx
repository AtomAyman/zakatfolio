'use client';

import { useMemo } from 'react';
import { useZakatStore } from '@/lib/store';
import { planProgress, zakatPaidForYear, FREQUENCY_LABELS } from '@/lib/donations';
import { Badge } from '@/components/ui/badge';
import ZakatYearCard from '@/components/flow/ZakatYearCard';
import { cn } from '@/lib/utils';

/**
 * Card 1 of the dashboard (brand v2 §12): the portion mark, "Zakat due" and
 * its state, the one big serif figure, the paid line, and the next step.
 */
export default function ZakatDueCard({ format, assetCount }: { format: (n: number) => string; assetCount: number }) {
    const { dashboard, history, donations, donationPlans, selectedYear } = useZakatStore();

    const finalized = history.find((h) => h.year === selectedYear);
    const due = finalized ? finalized.zakatPaid : dashboard.zakatDue;
    const paid = useMemo(() => zakatPaidForYear(donations, selectedYear), [donations, selectedYear]);
    const remaining = Math.max(0, Math.round((due - paid) * 100) / 100);
    const today = new Date().toISOString().slice(0, 10);
    const plan = donationPlans.find((p) => p.zakatYear === selectedYear && p.category === 'Zakat' && p.status === 'active');
    const progress = plan ? planProgress(plan, donations, today) : undefined;
    const pending = dashboard.pendingHoldings?.length ?? 0;
    const pricesMissing = dashboard.pricesMissing && assetCount > 0;

    const figure = pricesMissing ? '—' : format(due > 0 ? due : 0);
    const label = due > 0 && pending > 0 ? 'Zakat due, at least' : 'Zakat due';
    const pill =
        pricesMissing ? <Badge variant="warning">Prices not loaded</Badge>
        : assetCount === 0 ? null
        : due > 0 && remaining <= 0 ? <Badge variant="success">Paid in full</Badge>
        : pending > 0 ? <Badge variant="warning">{pending} {pending === 1 ? 'needs a figure' : 'need a figure'}</Badge>
        : dashboard.isAboveNisab ? <Badge variant="success">Above nisab</Badge>
        : <Badge variant="calm">Below nisab</Badge>;

    return (
        <section className="rounded-xl border border-border bg-card p-5 sm:p-7" aria-labelledby="zakat-due-label">
            <div className="flex flex-col gap-5 pb-6 lg:flex-row lg:items-end lg:gap-12">
                <div className="shrink-0">
                    <p id="zakat-due-label" className="flex flex-wrap items-center gap-2 text-[15px] text-muted-foreground">
                        {due > 0 && <span className="portion-mark" aria-hidden />}
                        {label}
                        {pill}
                    </p>
                    <p
                        className={cn(
                            'mt-2 font-display display-tight leading-[0.9] tracking-[-0.01em] text-foreground tabular-nums',
                            figure.length > 9 ? 'text-[3.25rem] sm:text-[4rem]' : 'text-[3.5rem] sm:text-figure-lg'
                        )}
                    >
                        {figure}
                    </p>
                </div>

                <div className="min-w-0 flex-1 text-sm">
                    {due > 0 ? (
                        <>
                            <div className="relative h-0.5 rounded-full bg-border" aria-hidden>
                                <div className="absolute -top-px left-0 h-1 rounded-full bg-primary" style={{ width: `${Math.min(100, (paid / due) * 100)}%` }} />
                            </div>
                            <div className="mt-3 flex flex-wrap justify-between gap-x-6 gap-y-1 text-muted-foreground tabular-nums">
                                <span>
                                    Paid <span className="font-medium text-foreground">{format(paid)}</span> ({Math.round(Math.min(100, (paid / due) * 100))}%)
                                </span>
                                <span>
                                    Left to pay <span className="font-medium text-foreground">{format(remaining)}</span>
                                </span>
                            </div>
                            {remaining <= 0 ? (
                                <p className="mt-2 text-success">Your Zakat for {selectedYear} is fully paid. May Allah accept it.</p>
                            ) : plan && progress ? (
                                <p className="mt-2 text-muted-foreground">
                                    {FREQUENCY_LABELS[plan.frequency]} plan
                                    {progress.next && (
                                        <>
                                            {' '}· next {format(progress.next.amount)} on{' '}
                                            {new Date(`${progress.next.date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}
                                        </>
                                    )}
                                    {progress.overdue > 0 && <span className="font-medium text-warning"> · {progress.overdue} overdue</span>}
                                </p>
                            ) : null}
                        </>
                    ) : (
                        <p className="max-w-xl text-[15px] leading-6 text-muted-foreground">
                            {pricesMissing
                                ? 'Today’s gold and silver prices couldn’t be loaded, so we can’t tell yet whether you’re above nisab. Reload in a few minutes.'
                                : assetCount === 0
                                  ? 'Add what you own and we’ll work out what’s due.'
                                  : `Your zakatable wealth (${format(dashboard.netZakatableWealth)}) is below nisab (${format(dashboard.nisabThreshold)} today), so no Zakat is due this year.`}
                        </p>
                    )}
                </div>
            </div>
            <div className="border-t border-border pt-5">
                <ZakatYearCard />
            </div>
        </section>
    );
}
