'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { HELP_TOPICS } from '@/components/marketing/help-articles';
import { cn } from '@/lib/utils';

/**
 * Find anything (brand v2 §11): one box that jumps to any page, setting or
 * common action, plus the help articles. A shortcut, never the only way in:
 * everything here is also reachable from the menu or the page itself.
 */
interface Entry {
    group: 'Pages' | 'Actions' | 'Settings' | 'Help';
    title: string;
    href: string;
    hint?: string;
    keywords?: string;
}

const ENTRIES: Entry[] = [
    { group: 'Pages', title: 'This year', href: '/dashboard', keywords: 'overview dashboard folio zakat due home' },
    { group: 'Pages', title: 'This year’s steps', href: '/dashboard/zakat', keywords: 'review pay finalize own owe steps' },
    { group: 'Pages', title: 'Assets', href: '/dashboard/assets', keywords: 'what i own cash gold silver stocks crypto retirement property' },
    { group: 'Pages', title: 'Debts', href: '/dashboard/liabilities', keywords: 'what i owe liabilities mortgage loan credit card' },
    { group: 'Pages', title: 'Payments', href: '/dashboard/donations', keywords: 'donations sadaqah recipients ledger plan instalments' },
    { group: 'Pages', title: 'Past years', href: '/dashboard/history', keywords: 'history folios finalized previous' },
    { group: 'Pages', title: 'Interest to give away', href: '/dashboard/interest', keywords: 'riba interest earned' },
    { group: 'Pages', title: 'Import a statement', href: '/dashboard/import', keywords: 'csv brokerage upload ocr pdf' },
    { group: 'Pages', title: 'Settings', href: '/dashboard/settings', keywords: 'preferences' },
    { group: 'Actions', title: 'Add an asset', href: '/dashboard/assets', hint: 'Assets', keywords: 'add gold silver cash bank stock crypto' },
    { group: 'Actions', title: 'Add a debt', href: '/dashboard/liabilities', hint: 'Debts', keywords: 'add loan mortgage credit card' },
    { group: 'Actions', title: 'Record a payment', href: '/dashboard/donations', hint: 'Payments', keywords: 'pay mark paid instalments plan' },
    { group: 'Actions', title: 'Review this year’s figures', href: '/dashboard/zakat', hint: 'Steps', keywords: 'check finalize' },
    { group: 'Actions', title: 'Answer the setup questions again', href: '/dashboard/setup', hint: 'Setup', keywords: 'onboarding wizard' },
    { group: 'Settings', title: 'Change madhab', href: '/dashboard/settings', hint: 'Settings', keywords: 'hanafi shafi maliki hanbali school' },
    { group: 'Settings', title: 'Gold or silver nisab', href: '/dashboard/settings', hint: 'Settings', keywords: 'nisab standard' },
    { group: 'Settings', title: 'Your Zakat date', href: '/dashboard/settings', hint: 'Settings', keywords: 'hawl anniversary ramadan hijri' },
    { group: 'Settings', title: 'Base currency', href: '/dashboard/settings', hint: 'Settings', keywords: 'usd cad gbp exchange rates' },
    { group: 'Settings', title: 'Retirement and tax', href: '/dashboard/settings', hint: 'Settings', keywords: '401k rrsp penalty income' },
];

const HELP: Entry[] = HELP_TOPICS.flatMap((t) =>
    t.articles.map((a) => ({ group: 'Help' as const, title: a.q, href: `/help/${a.id}`, hint: t.title, keywords: a.a.join(' ') }))
);

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ’']/g, '');

export function useCommandPalette() {
    const [open, setOpen] = useState(false);
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setOpen((o) => !o);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);
    return { open, setOpen };
}

export default function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
    // Mounted only while open, so each opening starts with an empty box.
    return open ? <Palette onClose={onClose} /> : null;
}

function Palette({ onClose }: { onClose: () => void }) {
    const router = useRouter();
    const [q, setQ] = useState('');
    const [active, setActive] = useState(0);
    const input = useRef<HTMLInputElement>(null);

    const results = useMemo(() => {
        const words = norm(q).split(/\s+/).filter(Boolean);
        const pool = words.length ? [...ENTRIES, ...HELP] : ENTRIES.filter((e) => e.group !== 'Settings');
        if (!words.length) return pool;
        return pool
            .map((e) => {
                const title = norm(e.title);
                const all = `${title} ${norm(e.keywords ?? '')} ${norm(e.hint ?? '')}`;
                if (!words.every((w) => all.includes(w))) return null;
                const score = (words.every((w) => title.includes(w)) ? 0 : 1) + (e.group === 'Help' ? 2 : 0);
                return { e, score };
            })
            .filter((x): x is { e: Entry; score: number } => x !== null)
            .sort((a, b) => a.score - b.score)
            .slice(0, 12)
            .map((x) => x.e);
    }, [q]);

    useEffect(() => {
        input.current?.focus();
    }, []);

    const go = (e: Entry) => {
        onClose();
        router.push(e.href);
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Find anything">
            <div className="absolute inset-0 bg-foreground/25 dark:bg-black/50" onClick={onClose} />
            <div className="relative w-full max-w-[560px] overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-overlay">
                <div className="flex items-center gap-3 border-b border-border px-4">
                    <Search size={18} strokeWidth={1.75} className="shrink-0 text-muted-foreground" aria-hidden />
                    <input
                        ref={input}
                        value={q}
                        onChange={(e) => {
                            setQ(e.target.value);
                            setActive(0);
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Escape') onClose();
                            else if (e.key === 'ArrowDown') {
                                e.preventDefault();
                                setActive((a) => Math.min(a + 1, results.length - 1));
                            } else if (e.key === 'ArrowUp') {
                                e.preventDefault();
                                setActive((a) => Math.max(a - 1, 0));
                            } else if (e.key === 'Enter' && results[active]) go(results[active]);
                        }}
                        placeholder="Find a page, setting or answer"
                        aria-label="Find anything"
                        aria-controls="find-results"
                        aria-activedescendant={results[active] ? `find-${active}` : undefined}
                        className="h-14 flex-1 bg-transparent text-[16px] text-foreground outline-none placeholder:text-muted-foreground"
                    />
                    <kbd className="rounded border border-border px-1.5 text-[11px] text-muted-foreground">Esc</kbd>
                </div>
                <ul id="find-results" role="listbox" className="max-h-[52vh] overflow-y-auto p-2">
                    {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted-foreground">Nothing matches &ldquo;{q}&rdquo;</li>}
                    {results.map((e, i) => {
                        const head = i === 0 || results[i - 1].group !== e.group ? e.group : null;
                        return (
                            <li key={`${e.group}-${e.title}`} role="presentation">
                                {head && <p className="px-3 pt-3 pb-1 text-[12px] text-muted-foreground">{head}</p>}
                                <button
                                    id={`find-${i}`}
                                    role="option"
                                    aria-selected={i === active}
                                    onMouseMove={() => setActive(i)}
                                    onClick={() => go(e)}
                                    className={cn(
                                        'flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-[15px]',
                                        i === active ? 'bg-accent text-foreground' : 'text-foreground'
                                    )}
                                >
                                    <span className="min-w-0 truncate">{e.title}</span>
                                    {e.hint && <span className="shrink-0 text-[13px] text-muted-foreground">{e.hint}</span>}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </div>
    );
}
