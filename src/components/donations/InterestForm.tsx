'use client';

import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { useState } from 'react';
import { v4 as uuid } from 'uuid';
import { X } from 'lucide-react';
import type { InterestEntry } from '@/lib/types';
import MoneyInput from '@/components/ui/money-input';

const input =
    'field';

/** Record interest an account paid (from a statement), per month, year or other period. */
export default function InterestForm({
    accounts,
    defaultCurrency,
    zakatYear,
    onSave,
    onClose,
}: {
    accounts: { id: string; name: string; currency: string }[];
    defaultCurrency: string;
    zakatYear: string;
    onSave: (entry: InterestEntry) => void;
    onClose: () => void;
}) {
    const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
    const [accountName, setAccountName] = useState('');
    const [currency, setCurrency] = useState(accounts[0]?.currency ?? defaultCurrency);
    const [amount, setAmount] = useState('');
    const [period, setPeriod] = useState<InterestEntry['period']>('month');
    const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
    const [notes, setNotes] = useState('');

    const chosen = accounts.find((a) => a.id === accountId);
    const valid = Number(amount) > 0 && date && (chosen || accountName.trim());

    const save = () => {
        if (!valid) return;
        onSave({
            id: uuid(),
            zakatYear,
            date,
            assetId: chosen?.id,
            accountName: chosen ? chosen.name : accountName.trim(),
            currency: chosen ? chosen.currency : currency,
            amount: Math.round(Number(amount) * 100) / 100,
            period,
            notes,
        });
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
            <div className="absolute inset-0 bg-foreground/25 dark:bg-black/50" onClick={onClose} />
            <div className="absolute inset-x-0 bottom-0 top-16 overflow-y-auto rounded-t-[20px] bg-card text-card-foreground shadow-overlay px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:inset-y-0 sm:left-auto sm:top-0 sm:w-[520px] sm:rounded-none sm:border-l sm:border-border sm:px-8 sm:pt-8 space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="font-display text-[2rem] leading-none text-foreground">Add interest earned</h2>
                    <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground">
                        <X size={18} />
                    </button>
                </div>
                <div>
                    <label className="field-label">Account</label>
                    <select value={accountId} onChange={(e) => {
                        setAccountId(e.target.value);
                        const a = accounts.find((x) => x.id === e.target.value);
                        if (a) setCurrency(a.currency);
                    }} className={input}>
                        {accounts.map((a) => (
                            <option key={a.id} value={a.id}>{a.name}</option>
                        ))}
                        <option value="">Another account…</option>
                    </select>
                    {!chosen && (
                        <div className="grid grid-cols-3 gap-2 mt-2">
                            <input value={accountName} onChange={(e) => setAccountName(e.target.value)} placeholder="Account name" className={`${input} col-span-2`} />
                            <input value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase().slice(0, 3))} placeholder="USD" className={input} />
                        </div>
                    )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="field-label">Interest ({chosen?.currency ?? currency})</label>
                        <MoneyInput currency={currency} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
                    </div>
                    <div>
                        <label className="field-label">For the</label>
                        <select value={period} onChange={(e) => setPeriod(e.target.value as InterestEntry['period'])} className={input}>
                            <option value="month">Month</option>
                            <option value="year">Year</option>
                            <option value="other">Other period</option>
                        </select>
                    </div>
                </div>
                <div>
                    <label className="field-label">Ending on (statement date)</label>
                    <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={input} />
                </div>
                <div>
                    <label className="field-label">Notes (optional)</label>
                    <input value={notes} onChange={(e) => setNotes(e.target.value)} className={input} />
                </div>
                <div className="flex gap-2.5 border-t border-border pt-5">
                    <button onClick={onClose} className={cn(buttonVariants({ variant: 'outline' }), 'flex-1')}>Cancel</button>
                    <button onClick={save} disabled={!valid} className={cn(buttonVariants(), 'flex-1')}>Save</button>
                </div>
            </div>
        </div>
    );
}
