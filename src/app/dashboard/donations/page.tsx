'use client';

import { useMemo, useState } from 'react';
import { useZakatStore } from '@/lib/store';
import type { DonationCategory, DonationPlan } from '@/lib/types';
import { FREQUENCY_LABELS, groupPayments, planProgress, zakatPaidForYear } from '@/lib/donations';
import PaymentForm, { type PaymentDefaults } from '@/components/donations/PaymentForm';
import PlanForm from '@/components/donations/PlanForm';
import ZakatPaymentCard from '@/components/donations/ZakatPaymentCard';
import { Trash2, Ban } from 'lucide-react';
import YearSelector from '@/components/YearSelector';
import RecordPaymentButton from '@/components/dashboard/RecordPaymentButton';
import { buttonVariants } from '@/components/ui/button';

// Gold marks Zakat only (brand v2); everything else is plain text.
const CATEGORY_STYLE: Record<DonationCategory, { label: string }> = {
    Zakat: { label: 'Zakat' },
    Sadaqah: { label: 'Sadaqah' },
    Interest: { label: 'Interest given away' },
    Other: { label: 'Other' },
};

const fmtDate = (d: string, withYear = true) =>
    new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', {
        year: withYear ? 'numeric' : undefined,
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
    });

export default function DonationsPage() {
    const {
        selectedYear,
        settings,
        donations: allDonations,
        donationPlans,
        deletePayment,
        saveDonationPlan,
        deleteDonationPlan,
        syncStatus,
        dashboard,
        history,
    } = useZakatStore();
    const [payment, setPayment] = useState<PaymentDefaults | null>(null);
    const [planOpen, setPlanOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const today = new Date().toISOString().slice(0, 10);

    // Donations are stored in the user's sheet; show the selected Zakat year.
    const donations = useMemo(
        () =>
            allDonations
                .filter((d) => (d.zakatYear || d.date.slice(0, 4)) === selectedYear)
                .sort((a, b) => b.date.localeCompare(a.date)),
        [allDonations, selectedYear]
    );
    const payments = useMemo(() => groupPayments(donations), [donations]);
    const plans = useMemo(
        () => donationPlans.filter((p) => p.zakatYear === selectedYear).sort((a, b) => a.startDate.localeCompare(b.startDate)),
        [donationPlans, selectedYear]
    );

    const fmt = (n: number) =>
        new Intl.NumberFormat('en-US', { style: 'currency', currency: settings.baseCurrency || 'USD' }).format(n);
    const sum = (c: DonationCategory) => donations.filter((d) => d.category === c).reduce((s, d) => s + d.amount, 0);
    const totals = { all: donations.reduce((s, d) => s + d.amount, 0), Zakat: sum('Zakat'), Sadaqah: sum('Sadaqah'), Interest: sum('Interest') };

    const run = async (p: Promise<void>, verb: string) => {
        setError(null);
        try {
            await p;
        } catch {
            setError(`${verb}, but not saved to your spreadsheet yet. Use Retry at the top of the page.`);
        }
    };

    const setStatus = (plan: DonationPlan, status: DonationPlan['status']) => run(saveDonationPlan({ ...plan, status }), 'Updated');

    const exportCSV = () => {
        const quote = (v: string) => `"${v.replace(/"/g, '""')}"`;
        const rows = donations.map((d) =>
            [d.date, CATEGORY_STYLE[d.category].label, d.amount, quote(d.recipient), quote(d.notes || ''), d.paymentId ?? d.id].join(',')
        );
        const blob = new Blob([['Date,Category,Amount,Recipient,Notes,Payment', ...rows].join('\n')], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `zakatfolio-donations-${selectedYear}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const finalized = history.find((h) => h.year === selectedYear);
    const zakatLeft = Math.max(0, (finalized ? finalized.zakatPaid : dashboard.zakatDue) - zakatPaidForYear(allDonations, selectedYear));

    return (
        <div className="mx-auto max-w-[1000px] space-y-5 pb-10">
            <header className="flex flex-col gap-5 pb-2 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <h1 className="font-display text-[2.5rem] leading-none text-foreground sm:text-title">Payments</h1>
                    <p className="mt-2.5 text-[15px] text-muted-foreground">Folio {selectedYear} · Zakat, sadaqah and interest given away</p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    <YearSelector />
                    {donations.length > 0 && (
                        <button type="button" onClick={exportCSV} className={buttonVariants({ variant: 'outline' })}>
                            Export CSV
                        </button>
                    )}
                    <button type="button" onClick={() => setPlanOpen(true)} className={buttonVariants({ variant: 'outline' })}>
                        Set up a plan
                    </button>
                    <RecordPaymentButton remaining={zakatLeft} year={selectedYear} className="order-first w-full sm:order-none sm:w-auto" />
                </div>
            </header>

            <ZakatPaymentCard showActions={false} />

            <section className="grid grid-cols-2 gap-x-8 gap-y-4 rounded-xl border border-border bg-card px-5 py-5 tabular-nums sm:px-7 md:grid-cols-4" aria-label="Given this year">
                {[
                    ['Given this year', totals.all],
                    ['Zakat', totals.Zakat],
                    ['Sadaqah', totals.Sadaqah],
                    ['Interest given away', totals.Interest],
                ].map(([label, value]) => (
                    <div key={label as string}>
                        <p className="text-sm text-muted-foreground">{label}</p>
                        <p className="mt-1 text-total font-medium text-foreground">{fmt(value as number)}</p>
                    </div>
                ))}
            </section>

            {plans.length > 0 && (
                <section className="rounded-xl border border-border bg-card px-5 pt-2 pb-3 sm:px-7" aria-label="Payment plans">
                    <h2 className="border-b border-border pt-4 pb-3 font-display text-[1.6rem] leading-none text-foreground">Plans</h2>
                    {plans.map((plan) => {
                        const p = planProgress(plan, allDonations, today);
                        const pct = plan.totalAmount > 0 ? Math.min(100, (p.paid / plan.totalAmount) * 100) : 0;
                        return (
                            <div key={plan.id} className="border-t border-border py-4 first-of-type:border-t-0">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <p className="text-[15px] text-foreground">
                                            {CATEGORY_STYLE[plan.category].label}: {fmt(plan.totalAmount)}, {FREQUENCY_LABELS[plan.frequency].toLowerCase()}
                                            {plan.numberOfPayments > 1 && ` · ${plan.numberOfPayments} payments`}
                                        </p>
                                        <p className="mt-0.5 text-[13px] text-muted-foreground tabular-nums">
                                            Paid {fmt(p.paid)} · left {fmt(p.remaining)}
                                            {plan.status === 'active' && p.next && <> · next {fmt(p.next.amount)} on {fmtDate(p.next.date)}</>}
                                            {plan.status === 'active' && p.overdue > 0 && <span className="text-warning"> · {p.overdue} overdue</span>}
                                            {plan.status !== 'active' && ` · ${plan.status}`}
                                        </p>
                                        {plan.notes && <p className="mt-1 text-[13px] text-muted-foreground">{plan.notes}</p>}
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        {plan.status === 'active' && !p.complete && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setPayment({
                                                        category: plan.category,
                                                        amount: Math.min(p.next?.amount ?? p.remaining, p.remaining),
                                                        planId: plan.id,
                                                        title: 'Record an instalment',
                                                    })
                                                }
                                                className={buttonVariants({ variant: 'outline', size: 'sm' })}
                                            >
                                                Record instalment
                                            </button>
                                        )}
                                        {plan.status === 'active' && p.complete && (
                                            <button type="button" onClick={() => setStatus(plan, 'completed')} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                                                Mark complete
                                            </button>
                                        )}
                                        {plan.status === 'active' && (
                                            <button type="button" onClick={() => setStatus(plan, 'cancelled')} aria-label="Stop this plan" title="Stop this plan (payments made stay in the ledger)" className="rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-foreground">
                                                <Ban size={16} strokeWidth={1.75} />
                                            </button>
                                        )}
                                        {plan.status !== 'active' && (
                                            <button type="button" onClick={() => run(deleteDonationPlan(plan.id), 'Removed')} aria-label="Remove plan" title="Remove plan (payments made stay in the ledger)" className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                                                <Trash2 size={16} strokeWidth={1.75} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <div className="mt-3 h-1 overflow-hidden rounded-full bg-secondary" aria-hidden>
                                    <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                                </div>
                            </div>
                        );
                    })}
                </section>
            )}

            {error && (syncStatus === 'error' || syncStatus === 'reauth') && <p className="text-sm text-destructive">{error}</p>}

            {payments.length === 0 ? (
                <section className="rounded-xl border border-dashed border-border-strong bg-card px-6 py-12 text-center">
                    <h2 className="font-display text-[1.75rem] text-foreground">No payments recorded yet</h2>
                    <p className="mx-auto mt-2 max-w-md text-[15px] leading-6 text-muted-foreground">
                        Record each payment as you make it, even one split between several recipients.
                    </p>
                </section>
            ) : (
                <section className="rounded-xl border border-border bg-card px-5 pt-2 pb-3 sm:px-7" aria-label="Payments">
                    <h2 className="border-b border-border pt-4 pb-3 font-display text-[1.6rem] leading-none text-foreground">Every payment</h2>
                    <div className="hidden grid-cols-[96px_1fr_150px_120px_40px] gap-4 pt-3 pb-1.5 text-[13px] text-muted-foreground md:grid">
                        <span>Date</span>
                        <span>Recipient</span>
                        <span>For</span>
                        <span className="text-right">Amount</span>
                        <span />
                    </div>
                    {payments.map(({ paymentId, entries, total }) => {
                        const first = entries[0];
                        const plan = first.planId ? donationPlans.find((p) => p.id === first.planId) : undefined;
                        return (
                            <div
                                key={paymentId}
                                className="group grid grid-cols-[1fr_auto_auto] items-start gap-x-4 gap-y-0.5 border-t border-border py-3.5 text-[15px] tabular-nums first-of-type:border-t-0 md:grid-cols-[96px_1fr_150px_120px_40px]"
                            >
                                <span className="order-2 col-span-3 text-[13px] text-muted-foreground md:order-none md:col-span-1 md:text-[15px]">{fmtDate(first.date)}</span>
                                <div className="min-w-0">
                                    {entries.map((d) => (
                                        <div key={d.id} className="flex justify-between gap-3">
                                            <span className="truncate text-foreground">{d.recipient}</span>
                                            {entries.length > 1 && <span className="text-[13px] text-muted-foreground">{fmt(d.amount)}</span>}
                                        </div>
                                    ))}
                                    {first.notes && <p className="truncate text-[13px] text-muted-foreground">{first.notes}</p>}
                                </div>
                                <span className="order-3 col-span-3 flex items-center gap-2 text-[13px] text-muted-foreground md:order-none md:col-span-1 md:text-[15px]">
                                    {first.category === 'Zakat' && <span className="portion-mark" aria-hidden />}
                                    {CATEGORY_STYLE[first.category].label}
                                    {plan && ` · ${FREQUENCY_LABELS[plan.frequency].toLowerCase()} plan`}
                                </span>
                                <span className="text-right text-foreground">{fmt(total)}</span>
                                <button
                                    type="button"
                                    onClick={() => run(deletePayment(paymentId), 'Removed')}
                                    aria-label="Delete payment"
                                    className="justify-self-end rounded-lg p-1.5 text-muted-foreground transition-opacity hover:bg-destructive/10 hover:text-destructive md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
                                >
                                    <Trash2 size={16} strokeWidth={1.75} />
                                </button>
                            </div>
                        );
                    })}
                </section>
            )}

            {payment && <PaymentForm defaults={payment} onClose={() => setPayment(null)} />}
            {planOpen && <PlanForm onClose={() => setPlanOpen(false)} />}
        </div>
    );
}
