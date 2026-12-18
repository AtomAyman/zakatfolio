'use client';

import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useZakatStore } from '@/lib/store';

/**
 * Cells in the user's Google Sheet that the app couldn't read. They count as
 * empty (an amount as 0), so the user needs to know rather than get a quietly
 * smaller Zakat. The cells themselves are left as typed.
 */
export default function SheetIssuesBanner() {
    const issues = useZakatStore((s) => s.cellIssues);
    const file = useZakatStore((s) => s.file);
    const [open, setOpen] = useState(false);
    if (!issues.length) return null;

    const unreadable = issues.filter((i) => i.problem === 'unreadable').length;
    const fractions = issues.length - unreadable;
    const summary = [
        unreadable ? `${unreadable} cell${unreadable === 1 ? '' : 's'} in your sheet couldn’t be read, so ${unreadable === 1 ? 'it counts' : 'they count'} as empty` : '',
        fractions ? `${fractions} percentage${fractions === 1 ? ' looks' : 's look'} like a fraction (0.4 instead of 40)` : '',
    ]
        .filter(Boolean)
        .join('; ');

    return (
        <div role="status" className="px-6 lg:px-8 py-3 bg-warning/10 border-b border-warning/20 text-sm">
            <div className="flex flex-wrap items-center gap-3">
                <AlertTriangle size={16} className="text-warning shrink-0" />
                <p className="flex-1 min-w-[200px] text-foreground">
                    {summary}. Fix {issues.length === 1 ? 'it' : 'them'} in the sheet, using plain numbers such as 1250.50 or 40, then reload.
                </p>
                <button onClick={() => setOpen((v) => !v)} className="text-xs font-semibold underline">
                    {open ? 'Hide' : 'Show'} cells
                </button>
                {file?.url && (
                    <a href={file.url} target="_blank" rel="noreferrer" className="text-xs font-semibold underline">
                        Open sheet
                    </a>
                )}
            </div>
            {open && (
                <ul className="mt-2 space-y-1 pl-7 text-xs text-muted-foreground">
                    {issues.map((i) => (
                        <li key={`${i.tab}-${i.row}-${i.column}`}>
                            {i.tab}, row {i.row}, {i.column}: <span className="font-mono text-foreground">“{i.value}”</span>
                            {i.problem === 'fraction_percent' ? ' (did you mean ' + Math.round(Number(i.value) * 10000) / 100 + '%?)' : ''}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
