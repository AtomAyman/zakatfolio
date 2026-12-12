'use client';

import { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useZakatStore } from '@/lib/store';
import { interestBalance, interestByAccount } from '@/lib/donations';
import { convertToBaseCurrency } from '@/lib/price-service';
import type { InterestEntry } from '@/lib/types';
import PaymentForm from '@/components/donations/PaymentForm';
import InterestForm from '@/components/donations/InterestForm';

const PERIOD_LABEL: Record<InterestEntry['period'], string> = { month: 'Month', year: 'Year', other: 'Other' };

export default function InterestPage() {
    const { interest, donations, assets, settings, prices, selectedYear, saveInterest, deleteInterest } = useZakatStore();
    const [adding, setAdding] = useState(false);
    const [givingAway, setGivingAway] = useState(false);

    const base = settings.baseCurrency || 'USD';
    const fmt = (n: number, currency = base) => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(n);

    const allTime = useMemo(() => interestBalance(interest, donations, base, prices.exchangeRates), [interest, donations, base, prices]);
    const thisYear = useMemo(
        () => interest.filter((e) => e.zakatYear === selectedYear).reduce((s, e) => s + convertToBaseCurrency(e.amount, e.currency, base, prices.exchangeRates), 0),
        [interest, selectedYear, base, prices]
    );
    const accounts = useMemo(() => interestByAccount(interest, base, prices.exchangeRates), [interest, base, prices]);
    const entries = useMemo(() => [...interest].sort((a, b) => b.date.localeCompare(a.date)), [interest]);
    const interestAccounts = assets.filter((a) => a.earnsInterest && a.zakatYear === selectedYear);

    return (
        <div className="mx-auto max-w-[1000px] space-y-5 pb-10">
            <header className="flex flex-col gap-5 pb-2 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <h1 className="font-display text-[2.5rem] leading-none text-foreground sm:text-title">Interest</h1>
                    <p className="mt-2.5 text-[15px] text-muted-foreground">What your accounts paid you, so you can give all of it away</p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    <button type="button" onClick={() => setAdding(true)} className={buttonVariants({ variant: allTime.outstanding > 0 ? 'outline' : 'default' })}>
                        Add interest
                    </button>
                    {allTime.outstanding > 0 && (
                        <button type="button" onClick={() => setGivingAway(true)} className={cn(buttonVariants(), 'order-first w-full sm:order-none sm:w-auto')}>
                            Give it away
                        </button>
                    )}
                </div>
            </header>

            <p className="max-w-3xl border-l-2 border-warning/60 pl-4 text-[15px] leading-6 text-foreground">
                Interest (ribā) is not yours to keep. Give <strong>all</strong> of it away: it does not count as Zakat or Sadaqah, and
                is given without expecting reward. Until it is given away it is not counted as your wealth, so it is taken off your
                Zakatable total. &ldquo;Interest&rdquo; added to a mandatory employer pension is not ribā and does not belong here.
            </p>

            <section className="grid grid-cols-1 gap-x-8 gap-y-4 rounded-xl border border-border bg-card px-5 py-5 tabular-nums sm:grid-cols-3 sm:px-7" aria-label="Totals">
                <div>
                    <p className="text-sm text-muted-foreground">Still to give away</p>
                    <p className="mt-1 text-total font-medium text-foreground">{fmt(allTime.outstanding)}</p>
                </div>
                <div>
                    <p className="text-sm text-muted-foreground">Earned, all time</p>
                    <p className="mt-1 text-total font-medium text-foreground">{fmt(allTime.earned)}</p>
                    <p className="mt-0.5 text-[13px] text-muted-foreground">{fmt(thisYear)} in {selectedYear}</p>
                </div>
                <div>
                    <p className="text-sm text-muted-foreground">Given away</p>
                    <p className="mt-1 text-total font-medium text-foreground">{fmt(allTime.givenAway)}</p>
                </div>
            </section>

            {accounts.length > 0 && (
                <section className="rounded-xl border border-border bg-card px-5 pt-2 pb-3 sm:px-7" aria-label="By account">
                    <h2 className="border-b border-border pt-4 pb-3 font-display text-[1.6rem] leading-none text-foreground">By account</h2>
                    {accounts.map((a) => (
                        <div key={a.key} className="flex items-center justify-between border-t border-border py-3 text-[15px] first-of-type:border-t-0">
                            <span className="text-foreground">{a.accountName}</span>
                            <span className="tabular-nums text-foreground">{fmt(a.earned)}</span>
                        </div>
                    ))}
                </section>
            )}

            {entries.length === 0 ? (
                <section className="rounded-xl border border-dashed border-border-strong bg-card px-6 py-12 text-center">
                    <h2 className="font-display text-[1.75rem] text-foreground">No interest recorded</h2>
                    <p className="mx-auto mt-2 max-w-md text-[15px] leading-6 text-muted-foreground">
                        Turn on &ldquo;Earns interest&rdquo; when you add a bank account, or add an entry here from your statement.
                    </p>
                </section>
            ) : (
                <section className="rounded-xl border border-border bg-card px-5 pt-2 pb-3 sm:px-7" aria-label="Entries">
                    <h2 className="border-b border-border pt-4 pb-3 font-display text-[1.6rem] leading-none text-foreground">Entries</h2>
                    {entries.map((e) => (
                        <div key={e.id} className="group flex items-center gap-4 border-t border-border py-3.5 first-of-type:border-t-0">
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-[15px] text-foreground">{e.accountName}</p>
                                <p className="text-[13px] text-muted-foreground">
                                    {PERIOD_LABEL[e.period]} ending{' '}
                                    {new Date(`${e.date}T00:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })}
                                    {' '}· Zakat year {e.zakatYear}
                                    {e.notes && ` · ${e.notes}`}
                                </p>
                            </div>
                            <p className="text-[15px] tabular-nums text-foreground">{fmt(e.amount, e.currency)}</p>
                            <button type="button" onClick={() => deleteInterest(e.id).catch(() => {})} aria-label="Delete entry" className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100">
                                <Trash2 size={16} strokeWidth={1.75} />
                            </button>
                        </div>
                    ))}
                </section>
            )}

            {adding && (
                <InterestForm
                    accounts={interestAccounts.map((a) => ({ id: a.id, name: a.name, currency: a.currency }))}
                    defaultCurrency={base}
                    zakatYear={selectedYear}
                    onSave={(entry) => saveInterest(entry).catch(() => {})}
                    onClose={() => setAdding(false)}
                />
            )}
            {givingAway && (
                <PaymentForm
                    defaults={{ category: 'Interest', amount: allTime.outstanding, title: 'Give away interest' }}
                    onClose={() => setGivingAway(false)}
                />
            )}
        </div>
    );
}
