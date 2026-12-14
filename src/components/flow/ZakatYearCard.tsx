'use client';

import Link from 'next/link';
import { useZakatStore } from '@/lib/store';
import { ZAKAT_STEPS, zakatYearStatus } from '@/lib/zakat-year';
import { useWholeWealth } from '@/lib/zakat-data/use-whole-wealth';
import { cn } from '@/lib/utils';

/**
 * The "Next" row at the foot of the Zakat card (brand v2 §12): five step
 * dashes, where this year's Zakat stands in one sentence, and a quiet button
 * for the one next thing to do.
 */
export default function ZakatYearCard() {
    const { selectedYear, dashboard, donations, history, assets, liabilities } = useZakatStore();
    const ww = useWholeWealth(selectedYear);
    const engine = ww.state === 'ready' && ww.data?.ok ? ww.data.result : null;
    const status = zakatYearStatus({
        year: selectedYear,
        assets: assets.filter((a) => a.zakatYear === selectedYear),
        liabilities: liabilities.filter((l) => l.zakatYear === selectedYear),
        donations,
        history,
        dashboard,
        engine,
    });
    const done = ZAKAT_STEPS.filter((s) => status.steps[s.id] === 'done').length;
    const next = ZAKAT_STEPS.find((s) => s.id === status.current)!;
    const finished = status.finalized && status.left <= 0.005;
    const blocked = status.finalizeBlockers.length > 0 && status.steps.own === 'done';

    return (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <ol className="flex shrink-0 items-center gap-1" aria-label={`${done} of ${ZAKAT_STEPS.length} steps done`}>
                {ZAKAT_STEPS.map((s) => (
                    <li
                        key={s.id}
                        title={s.title}
                        className={cn(
                            'h-[3px] w-6 rounded-full',
                            status.steps[s.id] === 'done'
                                ? 'bg-primary'
                                : status.steps[s.id] === 'blocked'
                                  ? 'bg-warning'
                                  : status.steps[s.id] === 'in_progress'
                                    ? 'bg-primary/40'
                                    : 'bg-border'
                        )}
                    />
                ))}
            </ol>
            <p className="min-w-0 flex-1 text-[15px] text-muted-foreground">
                {finished ? (
                    <span className="font-medium text-foreground">Paid in full and finalized. May Allah accept it.</span>
                ) : blocked ? (
                    <span className="font-medium text-foreground">{status.finalizeBlockers[0]}</span>
                ) : (
                    <>
                        <span className="font-medium text-foreground">Next: {next.title.toLowerCase()}.</span> {done} of {ZAKAT_STEPS.length} steps done.
                    </>
                )}
            </p>
            <Link
                href="/dashboard/zakat"
                className="inline-flex h-9 shrink-0 items-center justify-center self-start rounded-lg border border-border-strong px-3.5 text-sm font-medium text-foreground hover:bg-accent transition-colors duration-[var(--duration-fast)] sm:self-auto"
            >
                {status.finalized ? 'Open this year' : next.title}
            </Link>
        </div>
    );
}
