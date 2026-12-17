/**
 * Server-safe building blocks for the marketing pages: money formatting,
 * button classes, the "Sample figures" tag and section headings. Token
 * classes only (docs/brand §4). Interactive helpers live in ./ui.
 */
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import './marketing.css';

// ─── Formatting ───────────────────────────────────────────
// A fixed locale, so server and browser render the same text.

const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const usd2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const usd = (n: number, cents = false) => (cents ? usd2 : usd0).format(Math.round((n || 0) * 100) / 100);
export const compact = (n: number) =>
    n >= 1000 ? `$${(n / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 })}K` : usd(n);
export const pct = (n: number, digits = 1) => `${(n * 100).toLocaleString('en-US', { maximumFractionDigits: digits })}%`;

// ─── Buttons ──────────────────────────────────────────────

const btnBase =
    'group inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap transition-[color,background-color,border-color,transform] duration-[120ms] ease-soft active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-45 disabled:pointer-events-none';

export const btn = {
    primary: cn(btnBase, 'h-11 px-5 text-[15px] bg-action text-action-foreground hover:bg-action/90'),
    secondary: cn(btnBase, 'h-11 px-5 text-[15px] border border-border-strong bg-transparent text-foreground hover:bg-muted'),
    ghost: cn(btnBase, 'h-10 px-3 text-sm text-foreground hover:bg-muted'),
    smallPrimary: cn(btnBase, 'h-9 px-3.5 text-[14px] bg-action text-action-foreground hover:bg-action/90'),
    smallSecondary: cn(btnBase, 'h-9 px-3.5 text-[14px] border border-border-strong bg-transparent text-foreground hover:bg-muted'),
};

// ─── Bits of type ─────────────────────────────────────────

/** Quiet meta text above a title (brand v2: no brass eyebrows on headings). */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
    return <p className={cn('text-[14px] text-muted-foreground', className)}>{children}</p>;
}

export function SampleTag({ className }: { className?: string }) {
    return (
        <span className={cn('text-[13px] text-muted-foreground', className)}>Sample figures</span>
    );
}

export function SectionHead({
    title,
    lead,
    id,
    center,
}: {
    /** Kept for older call sites; brand v2 shows no eyebrow above headings. */
    eyebrow?: string;
    title: ReactNode;
    lead?: ReactNode;
    id?: string;
    center?: boolean;
}) {
    return (
        <div className={cn('mk-reveal max-w-[65ch]', center && 'mx-auto text-center')}>
            <h2 id={id} className="font-display text-[2.25rem] leading-[1.1] sm:text-h1 text-foreground text-balance">
                {title}
            </h2>
            {lead && <p className="mt-4 text-[17px] leading-[1.65] text-muted-foreground text-pretty">{lead}</p>}
        </div>
    );
}

