'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useZakatStore } from '@/lib/store';
import { planProgress, zakatPaidForYear, FREQUENCY_LABELS } from '@/lib/donations';
import RecordPaymentButton from '@/components/dashboard/RecordPaymentButton';

/**
 * After Zakat is calculated: how much is due, paid and left for the selected
 * year, and "pay once or set up a plan?" when something is still owed.
 */
export default function ZakatPaymentCard({ linkToLedger = false, showActions = true }: { linkToLedger?: boolean; showActions?: boolean }) {
    const { dashboard, history, donations, donationPlans, selectedYear, settings } = useZakatStore();

    const finalized = history.find((h) => h.year === selectedYear);
    const due = finalized ? finalized.zakatPaid : dashboard.zakatDue;
    const paid = useMemo(() => zakatPaidForYear(donations, selectedYear), [donations, selectedYear]);
    const remaining = Math.max(0, Math.round((due - paid) * 100) / 100);
    const today = new Date().toISOString().slice(0, 10);
    const plan = donationPlans.find((p) => p.zakatYear === selectedYear && p.category === 'Zakat' && p.status === 'active');
    const progress = plan ? planProgress(plan, donations, today) : undefined;

    const fmt = (n: number) =>
        new Intl.NumberFormat('en-US', { style: 'currency', currency: settings.baseCurrency || 'USD' }).format(n);

    if (!(due > 0)) return null;
    const fmtDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

    return (
        <section className="rounded-xl border border-border bg-card px-5 py-6 text-card-foreground sm:px-7" aria-label={`Zakat for ${selectedYear}`}>
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span className="portion-mark" aria-hidden />
                        {remaining <= 0 ? `Zakat for ${selectedYear}` : `Zakat left to pay for ${selectedYear}`}
                    </p>
                    <p className="mt-2 font-display display-tight text-[3rem] leading-none tabular-nums text-foreground">
                        {remaining <= 0 ? 'Paid in full' : fmt(remaining)}
                    </p>
                </div>
                {remaining > 0 && showActions && !(plan && progress) && (
                    <RecordPaymentButton remaining={remaining} year={selectedYear} className="w-full sm:w-auto" />
                )}
            </div>

            <div className="mt-6 h-1 overflow-hidden rounded-full bg-secondary" aria-hidden>
                <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (paid / due) * 100)}%` }} />
            </div>
            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm tabular-nums text-muted-foreground">
                <div className="flex gap-1.5"><dt>Due</dt><dd className="text-foreground">{fmt(due)}</dd></div>
                <div className="flex gap-1.5"><dt>Paid so far</dt><dd className="text-foreground">{fmt(paid)}</dd></div>
                {plan && progress && remaining > 0 && (
                    <div className="flex gap-1.5">
                        <dt>{FREQUENCY_LABELS[plan.frequency]} plan</dt>
                        <dd className="text-foreground">
                            {progress.next ? `next ${fmt(progress.next.amount)} on ${fmtDay(progress.next.date)}` : 'all scheduled'}
                            {progress.overdue > 0 && <span className="text-warning"> · {progress.overdue} overdue</span>}
                        </dd>
                    </div>
                )}
            </dl>
            {remaining <= 0 && <p className="mt-4 text-[15px] text-foreground">May Allah accept it.</p>}
            {linkToLedger && (
                <Link href="/dashboard/donations" className="mt-4 inline-block text-sm text-foreground underline decoration-brass underline-offset-4">
                    See every payment
                </Link>
            )}
        </section>
    );
}
