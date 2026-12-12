'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { formatHijriDate, getNextHijriAnniversary } from '@/lib/hijri-calendar';
import { cn } from '@/lib/utils';

/**
 * The Zakat date in the page's meta line (brand v2 §9): the date in bold and
 * the countdown in bold colour, teal while more than 30 days away and amber
 * from 30 days. No pill: the colour carries the state.
 */
export default function ZakatDateLine({ anniversaryHijri }: { anniversaryHijri?: string }) {
    const next = useMemo(() => {
        if (!anniversaryHijri) return null;
        const [m, d] = anniversaryHijri.split('-').map(Number);
        return m && d ? getNextHijriAnniversary(m, d) : null;
    }, [anniversaryHijri]);

    if (!next) {
        return (
            <Link href="/dashboard/settings" className="underline decoration-brass underline-offset-4 text-foreground">
                Set your Zakat date
            </Link>
        );
    }

    const days = next.daysRemaining;
    const gregorian = next.gregorianDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    return (
        <>
            due <span className="font-semibold text-foreground">{formatHijriDate(next.hijriDate)}</span> ({gregorian}),{' '}
            <span className={cn('font-semibold', days <= 30 ? 'text-warning' : 'text-primary')}>
                {days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`}
            </span>
        </>
    );
}
