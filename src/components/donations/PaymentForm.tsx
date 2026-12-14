'use client';

import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useZakatStore } from '@/lib/store';
import { allocationProblems } from '@/lib/donations';
import type { DonationCategory } from '@/lib/types';
import MoneyInput from '@/components/ui/money-input';

export interface PaymentDefaults {
    category?: DonationCategory;
    amount?: number;
    planId?: string;
    title?: string;
}

const CATEGORIES: { value: DonationCategory; label: string; active: string }[] = [
    { value: 'Zakat', label: 'Zakat', active: 'border-primary bg-primary/8 text-foreground' },
    { value: 'Sadaqah', label: 'Sadaqah', active: 'border-primary bg-primary/8 text-foreground' },
    { value: 'Interest', label: 'Interest', active: 'border-primary bg-primary/8 text-foreground' },
    { value: 'Other', label: 'Other', active: 'border-primary bg-primary/8 text-foreground' },
];

const input =
    'field';

/**
 * Record one payment, split across one or more recipients. Each recipient is
 * saved as its own row in the Donations tab, linked by a payment ID.
 */
export default function PaymentForm({ defaults, onClose }: { defaults?: PaymentDefaults; onClose: () => void }) {
    const { savePayment, selectedYear, settings } = useZakatStore();
    const [category, setCategory] = useState<DonationCategory>(defaults?.category ?? 'Zakat');
    const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
    const [notes, setNotes] = useState('');
    const [rows, setRows] = useState([{ recipient: '', amount: defaults?.amount ? defaults.amount.toFixed(2) : '' }]);
    const [problems, setProblems] = useState<string[]>([]);
    const [saving, setSaving] = useState(false);

    const total = useMemo(() => rows.reduce((s, r) => s + (Number(r.amount) || 0), 0), [rows]);
    const fmt = (n: number) =>
        new Intl.NumberFormat('en-US', { style: 'currency', currency: settings.baseCurrency || 'USD' }).format(n);

    const update = (i: number, patch: Partial<(typeof rows)[number]>) =>
        setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));

    const submit = async () => {
        const allocations = rows.map((r) => ({ recipient: r.recipient, amount: Number(r.amount) || 0 }));
        const found = allocationProblems(allocations);
        if (!date) found.push('Choose the payment date.');
        setProblems(found);
        if (found.length) return;
        setSaving(true);
        const saved = savePayment({
            date,
            zakatYear: selectedYear,
            category,
            notes,
            planId: category === defaults?.category ? defaults?.planId : undefined,
            allocations,
        });
        // Added to the ledger immediately; a failed save stays queued (retry banner).
        onClose();
        await saved.catch(() => {});
    };

    return (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
            <div className="absolute inset-0 bg-foreground/25 dark:bg-black/50" onClick={onClose} />
            <div className="absolute inset-x-0 bottom-0 top-16 overflow-y-auto rounded-t-[20px] bg-card text-card-foreground shadow-overlay px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:inset-y-0 sm:left-auto sm:top-0 sm:w-[520px] sm:rounded-none sm:border-l sm:border-border sm:px-8 sm:pt-8 space-y-5">
                <div className="flex items-center justify-between">
                    <h2 className="font-display text-[2rem] leading-none text-foreground">{defaults?.title ?? 'Record a payment'}</h2>
                    <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground">
                        <X size={18} />
                    </button>
                </div>

                <div>
                    <label className="field-label">What is it for?</label>
                    <div className="grid grid-cols-4 gap-2">
                        {CATEGORIES.map((c) => (
                            <button
                                key={c.value}
                                type="button"
                                onClick={() => setCategory(c.value)}
                                className={`px-2 py-2 rounded-lg text-sm font-medium border transition-all ${category === c.value ? c.active : 'border-border text-muted-foreground hover:bg-accent hover:text-foreground'}`}
                            >
                                {c.label}
                            </button>
                        ))}
                    </div>
                    {category === 'Interest' && (
                        <p className="mt-2 text-xs text-muted-foreground">
                            Giving away interest clears it from your accounts. It does not count as Zakat or Sadaqah.
                        </p>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="field-label">Date</label>
                        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={input} />
                    </div>
                    <div>
                        <label className="field-label">Counts toward</label>
                        <input value={`Zakat year ${selectedYear}`} readOnly className={`${input} text-muted-foreground`} />
                    </div>
                </div>

                <div>
                    <label className="field-label">
                        Where is it going? ({settings.baseCurrency})
                    </label>
                    <div className="space-y-2">
                        {rows.map((r, i) => (
                            <div key={i} className="flex gap-2">
                                <input
                                    value={r.recipient}
                                    onChange={(e) => update(i, { recipient: e.target.value })}
                                    placeholder="e.g. Local masjid, food bank"
                                    className={`${input} flex-1 min-w-0`}
                                />
                                <MoneyInput
                                    currency={settings.baseCurrency}
                                    value={r.amount}
                                    onChange={(e) => update(i, { amount: e.target.value })}
                                    placeholder="0.00"
                                    aria-label="Amount"
                                    className="w-36 shrink-0"
                                />
                                {rows.length > 1 && (
                                    <button
                                        type="button"
                                        aria-label="Remove recipient"
                                        onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}
                                        className="p-2.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                    <div className="flex items-center justify-between mt-3">
                        <button
                            type="button"
                            onClick={() => setRows((rs) => [...rs, { recipient: '', amount: '' }])}
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline decoration-brass underline-offset-4"
                        >
                            <Plus size={14} /> Add another recipient
                        </button>
                        <p className="text-sm text-muted-foreground">
                            Total <span className="font-semibold text-foreground tabular-nums">{fmt(total)}</span>
                        </p>
                    </div>
                </div>

                <div>
                    <label className="field-label">Notes (optional)</label>
                    <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className={`${input} resize-none`} />
                </div>

                {problems.length > 0 && (
                    <ul className="text-sm text-destructive list-disc pl-5 space-y-1">
                        {problems.map((p) => (
                            <li key={p}>{p}</li>
                        ))}
                    </ul>
                )}

                <div className="flex gap-2.5 border-t border-border pt-5">
                    <button onClick={onClose} className={cn(buttonVariants({ variant: 'outline' }), 'flex-1')}>
                        Cancel
                    </button>
                    <button
                        onClick={submit}
                        disabled={saving}
                        className={cn(buttonVariants(), 'flex-1')}
                    >
                        Save payment
                    </button>
                </div>
            </div>
        </div>
    );
}
