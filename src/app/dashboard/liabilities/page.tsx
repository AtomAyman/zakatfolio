'use client';

import { useState } from 'react';
import { describeLock, effectiveRates, itemToBase } from '@/lib/zakat-data/currency';
import { useZakatStore } from '@/lib/store';
import Switch from '@/components/ui/switch';
import JointOwnershipFields, { EMPTY_JOINT_OWNERSHIP, jointOwnershipFields, jointOwnershipFrom, type JointOwnershipValue } from '@/components/JointOwnershipFields';
import { calculateLiabilityDeduction, interestMissing, ownershipFraction, resolveRules } from '@/lib/zakat-engine';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
    Trash2,
    Home,
    CreditCard,
    X,
    CircleDollarSign,
    Zap,
    Heart,
    Receipt,
    Building2,
    Landmark,
    GraduationCap,
    Pencil,
} from 'lucide-react';
import { type Liability, type LiabilityType, CURRENCIES } from '@/lib/types';
import { v4 as uuid } from 'uuid';
import YearSelector from '@/components/YearSelector';
import MoneyInput from '@/components/ui/money-input';

// ─── Tab & Type Groupings ─────────────────────────────────

type LiabilityTab = 'Bills' | 'Loans';

const LIABILITY_TABS: { key: LiabilityTab; label: string; icon: typeof CreditCard; types: LiabilityType[] }[] = [
    { key: 'Bills', label: 'Bills and cards', icon: CreditCard, types: ['Credit_Balance', 'Utility_Bills', 'Medical_Bills'] },
    { key: 'Loans', label: 'Loans', icon: Landmark, types: ['Mortgage', 'Student_Loan', 'Personal_Loan', 'Commercial_Loan', 'Dowry', 'Salary_Service_Fee', 'Other'] },
];

const typeIcons: Record<LiabilityType, typeof Home> = {
    Mortgage: Home,
    Utility_Bills: Zap,
    Medical_Bills: Heart,
    Credit_Balance: CreditCard,
    Personal_Loan: CircleDollarSign,
    Student_Loan: GraduationCap,
    Commercial_Loan: Building2,
    Dowry: Heart,
    Salary_Service_Fee: Receipt,
    Other: CircleDollarSign,
};

const typeLabels: Record<LiabilityType, string> = {
    Mortgage: 'Mortgage or rent',
    Utility_Bills: 'Utility bills',
    Medical_Bills: 'Medical bills',
    Credit_Balance: 'Credit card',
    Personal_Loan: 'Personal loan',
    Student_Loan: 'Student loan',
    Commercial_Loan: 'Business loan',
    Dowry: 'Mahr',
    Salary_Service_Fee: 'Wages or fees you owe',
    Other: 'Something else',
};

const typeHints: Record<LiabilityType, string> = {
    Credit_Balance: 'The balance on the statement',
    Utility_Bills: 'Bills you’ve received and not paid',
    Medical_Bills: 'Bills you’ve received and not paid',
    Mortgage: 'We’ll ask for the monthly payment',
    Student_Loan: 'We’ll ask for the monthly payment',
    Personal_Loan: 'Money you borrowed from someone',
    Commercial_Loan: 'We’ll ask for the monthly payment',
    Dowry: 'Deferred mahr you intend to pay',
    Salary_Service_Fee: 'Wages or fees due to someone',
    Other: 'Any other debt',
};


// ─── Component ────────────────────────────────────────────

export default function LiabilitiesPage() {
    const { addLiability, updateLiability, removeLiability, settings, dashboard, prices, selectedYear, getLiabilitiesForYear } =
        useZakatStore();
    const yearLiabilities = getLiabilitiesForYear(selectedYear);
    const [activeTab, setActiveTab] = useState<LiabilityTab>('Bills');
    const [showForm, setShowForm] = useState(false);
    const [picking, setPicking] = useState(false);
    const [editingLiability, setEditingLiability] = useState<Liability | null>(null);

    const activeTabConfig = LIABILITY_TABS.find((t) => t.key === activeTab)!;

    const [newType, setNewType] = useState<LiabilityType>(activeTabConfig.types[0]);
    const [newName, setNewName] = useState('');
    const [newTotal, setNewTotal] = useState('');
    const [newMonthly, setNewMonthly] = useState('');
    // '' = not entered; '0' = confirmed interest-free
    const [newInterest, setNewInterest] = useState('');
    const [newCurrency, setNewCurrency] = useState(settings.baseCurrency);
    const [newIsImmediate, setNewIsImmediate] = useState(false);
    const [joint, setJoint] = useState<JointOwnershipValue>(EMPTY_JOINT_OWNERSHIP);

    const formatCurrency = (n: number) =>
        new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: settings.baseCurrency || 'USD',
            maximumFractionDigits: 0,
        }).format(n);

    const resetForm = () => {
        setNewName('');
        setNewTotal('');
        setNewMonthly('');
        setNewInterest('');
        setNewIsImmediate(false);
        setJoint(EMPTY_JOINT_OWNERSHIP);
    };

    const openFormForTab = (tab?: LiabilityTab) => {
        setEditingLiability(null);
        const key = tab ?? activeTab;
        setActiveTab(key);
        setNewType(LIABILITY_TABS.find((t) => t.key === key)!.types[0]);
        setNewCurrency(settings.baseCurrency);
        resetForm();
        setPicking(!tab);
        setShowForm(true);
    };

    const pickType = (t: LiabilityType) => {
        setActiveTab(LIABILITY_TABS.find((g) => g.types.includes(t))!.key);
        setNewType(t);
        setPicking(false);
    };

    const closeForm = () => {
        setShowForm(false);
        setEditingLiability(null);
        setPicking(false);
    };

    const interestField = (): Pick<Liability, 'monthlyInterest'> =>
        newInterest.trim() === '' ? {} : { monthlyInterest: Math.max(0, Number(newInterest) || 0) };
    const interestTooHigh = newInterest.trim() !== '' && (Number(newInterest) || 0) > (Number(newMonthly) || 0);

    const openEditModal = (liability: Liability) => {
        setEditingLiability(liability);
        setActiveTab(LIABILITY_TABS.find((t) => t.types.includes(liability.type))?.key ?? activeTab);
        setPicking(false);
        setNewType(liability.type);
        setNewName(liability.name);
        setNewTotal(liability.totalAmount.toString());
        setNewMonthly(liability.monthlyPayment.toString());
        setNewInterest(liability.monthlyInterest === undefined ? '' : liability.monthlyInterest.toString());
        setNewCurrency(liability.currency);
        setNewIsImmediate(liability.isImmediate || false);
        setJoint(jointOwnershipFrom(liability));
        setShowForm(true);
    };

    const handleAdd = () => {
        const liability: Liability = {
            id: uuid(),
            zakatYear: selectedYear,
            type: newType,
            name: newName || typeLabels[newType],
            currency: newCurrency,
            totalAmount: Math.max(0, Number(newTotal) || 0),
            monthlyPayment: Math.max(0, Number(newMonthly) || 0),
            ...interestField(),
            isImmediate: newIsImmediate,
            ...jointOwnershipFields(joint, false),
        };

        addLiability(liability);

        resetForm();
        setShowForm(false);
    };

    const handleUpdate = () => {
        if (!editingLiability) return;
        const liability: Liability = {
            id: editingLiability.id,
            zakatYear: selectedYear,
            type: newType,
            name: newName || typeLabels[newType],
            currency: newCurrency,
            totalAmount: Math.max(0, Number(newTotal) || 0),
            monthlyPayment: Math.max(0, Number(newMonthly) || 0),
            ...interestField(),
            isImmediate: newIsImmediate,
            ...jointOwnershipFields(joint, false),
        };

        updateLiability(liability);

        setEditingLiability(null);
        setShowForm(false);
    };

    const handleDelete = (id: string) => {
        removeLiability(id);
    };

    // Each debt in the home currency, at the rate locked when it was entered; your share of joint debts only.
    const rates = effectiveRates(prices.exchangeRates, settings.fxRates, settings.baseCurrency);
    const inBase = (amount: number, l: Liability) => itemToBase(amount, l, settings.baseCurrency, rates) * ownershipFraction(l);
    const totalDebt = yearLiabilities.reduce((s, l) => s + inBase(l.totalAmount, l), 0);
    const rule = resolveRules(settings).debtRule;
    const ruleName = settings.debtRule ? 'Your setting' : `${settings.madhab} school`;
    const ruleLine =
        rule === 'Twelve_Months'
            ? 'Debts due now are taken off in full; for longer debts, twelve months of payments.'
            : 'Only debts due now are taken off.';
    // Per debt, the same function the dashboard total uses, so the rows add up to it.
    const takenOff = (l: Liability) => calculateLiabilityDeduction([l], rule, settings.baseCurrency, rates);
    const reasonOf = (l: Liability): string => {
        if (l.isImmediate) return 'due now, taken off in full';
        if (rule === 'Due_Now') return 'not due yet, not taken off';
        if (!(l.monthlyPayment > 0)) return 'no monthly payment entered, nothing taken off';
        return l.monthlyInterest ? '12 months of payments taken off, less interest' : '12 months of payments taken off';
    };
    const n0 = (v: number) => Math.round(v).toLocaleString('en-US');

    return (
        <div className="mx-auto max-w-[1160px] space-y-5 pb-10">
            <header className="flex flex-col gap-5 pb-2 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <h1 className="font-display text-[2.5rem] leading-none text-foreground sm:text-title">What you owe</h1>
                    <p className="mt-2.5 text-[15px] text-muted-foreground">
                        Folio {selectedYear} · {ruleName}: {ruleLine.charAt(0).toLowerCase() + ruleLine.slice(1)}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    <YearSelector />
                    <button type="button" onClick={() => openFormForTab()} className={cn(buttonVariants(), 'order-first w-full sm:order-none sm:w-auto')}>
                        Add a debt
                    </button>
                </div>
            </header>

            {yearLiabilities.length > 0 && (
                <section className="grid grid-cols-2 gap-x-8 gap-y-4 rounded-xl border border-border bg-card px-5 py-5 tabular-nums sm:px-7 lg:grid-cols-3" aria-label="Totals">
                    <div>
                        <p className="text-sm text-muted-foreground">Everything you owe</p>
                        <p className="mt-1 text-total font-medium text-foreground">{formatCurrency(totalDebt)}</p>
                    </div>
                    <div>
                        <p className="text-sm text-muted-foreground">Taken off this year</p>
                        <p className="mt-1 text-total font-medium text-foreground">−{formatCurrency(dashboard.liabilityDeduction)}</p>
                    </div>
                    <div className="col-span-2 lg:col-span-1">
                        <p className="text-sm text-muted-foreground">Your rule</p>
                        <p className="mt-1 text-[15px] leading-6 text-foreground">
                            {ruleName}.{' '}
                            <Link href="/dashboard/settings" className="underline decoration-brass underline-offset-4">
                                Change
                            </Link>
                        </p>
                    </div>
                </section>
            )}

            {LIABILITY_TABS.map((group) => {
                const items = yearLiabilities.filter((l) => group.types.includes(l.type));
                if (items.length === 0) return null;
                return (
                    <section key={group.key} className="rounded-xl border border-border bg-card px-5 pt-2 pb-3 sm:px-7" aria-label={group.label}>
                        <div className="flex items-baseline justify-between border-b border-border pt-4 pb-3">
                            <h2 className="font-display text-[1.6rem] leading-none text-foreground">{group.label}</h2>
                            <span className="text-sm text-muted-foreground tabular-nums">{formatCurrency(items.reduce((t, l) => t + inBase(l.totalAmount, l), 0))}</span>
                        </div>
                        <div className="hidden grid-cols-[1fr_120px_120px_130px_72px] gap-4 pt-3 pb-1.5 text-[13px] text-muted-foreground md:grid">
                            <span>Debt</span>
                            <span className="text-right">Owed</span>
                            <span className="text-right">Monthly</span>
                            <span className="text-right">Taken off</span>
                            <span />
                        </div>
                        {items.map((l) => {
                            const lock = describeLock(l, settings.baseCurrency);
                            const off = takenOff(l);
                            const bits = [typeLabels[l.type], reasonOf(l)];
                            if (l.ownership === 'Joint') bits.push(`joint, my share ${Math.round(ownershipFraction(l) * 100)}%${l.coOwnerName ? ` with ${l.coOwnerName}` : ''}`);
                            if (lock) bits.push(`${l.currency} ${l.totalAmount.toLocaleString()} at ${lock}`);
                            else if (l.currency !== settings.baseCurrency) bits.push(l.currency);
                            if (l.monthlyInterest) bits.push(`incl. ${l.currency} ${l.monthlyInterest.toLocaleString()} a month interest, not taken off`);
                            return (
                                <div
                                    key={l.id}
                                    className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-t border-border py-3.5 text-[15px] tabular-nums first-of-type:border-t-0 md:grid-cols-[1fr_120px_120px_130px_72px]"
                                >
                                    <div className="min-w-0">
                                        <p className="text-foreground"><button type="button" onClick={() => openEditModal(l)} className="text-left md:pointer-events-none">{l.name}</button></p>
                                        <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">{bits.join(' · ')}</p>
                                        {interestMissing(l) && (
                                            <button
                                                type="button"
                                                onClick={() => openEditModal(l)}
                                                className="mt-2 w-full rounded-lg border border-warning/40 bg-brass-soft px-3 py-2 text-left text-[13px] leading-5 text-foreground"
                                            >
                                                <span className="font-semibold">Does this payment include interest?</span> Interest isn&rsquo;t taken off your Zakat, so add the interest part, or 0 if there&rsquo;s none.
                                            </button>
                                        )}
                                    </div>
                                    <span className="text-right text-foreground">{n0(inBase(l.totalAmount, l))}</span>
                                    <span className="hidden text-right text-muted-foreground md:block">{l.monthlyPayment > 0 ? n0(inBase(l.monthlyPayment, l)) : '–'}</span>
                                    <span className="hidden text-right text-foreground md:block">{off > 0.5 ? `−${n0(off)}` : '–'}</span>
                                    <span className="hidden justify-end gap-0.5 md:flex">
                                        <button
                                            type="button"
                                            onClick={() => openEditModal(l)}
                                            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                                            aria-label={`Edit ${l.name}`}
                                        >
                                            <Pencil size={16} strokeWidth={1.75} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(l.id)}
                                            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                                            aria-label={`Delete ${l.name}`}
                                        >
                                            <Trash2 size={16} strokeWidth={1.75} />
                                        </button>
                                    </span>
                                </div>
                            );
                        })}
                        <button
                            type="button"
                            onClick={() => openFormForTab(group.key)}
                            className="flex w-full items-center gap-2 border-t border-border pt-3.5 pb-1.5 text-left text-sm text-muted-foreground"
                        >
                            +{' '}
                            <span className="text-foreground underline decoration-brass underline-offset-4">
                                Add {group.key === 'Bills' ? 'a bill or card' : 'a loan'}
                            </span>
                        </button>
                    </section>
                );
            })}

            {yearLiabilities.length === 0 && (
                <section className="rounded-xl border border-dashed border-border-strong bg-card px-6 py-12 text-center">
                    <h2 className="font-display text-[1.75rem] text-foreground">No debts for {selectedYear}</h2>
                    <p className="mx-auto mt-2 max-w-md text-[15px] leading-6 text-muted-foreground">
                        If you owe money, add it here. {ruleLine}
                    </p>
                    <div className="mt-6 flex justify-center">
                        <button type="button" onClick={() => openFormForTab()} className={buttonVariants()}>
                            Add a debt
                        </button>
                    </div>
                </section>
            )}

            {/* ─── Add / Edit Form Modal ───────────────────────── */}
            {showForm && (
                <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="debt-panel-title">
                    <div className="absolute inset-0 bg-foreground/25 dark:bg-black/50" onClick={closeForm} />
                    <div className="absolute inset-x-0 bottom-0 top-16 flex flex-col rounded-t-[20px] bg-card shadow-overlay sm:inset-y-0 sm:left-auto sm:top-0 sm:w-[520px] sm:rounded-none sm:border-l sm:border-border">
                        <div className="border-b border-border px-6 pt-5 pb-4 sm:px-8 sm:pt-7">
                            <div className="mb-2 flex items-center justify-between text-[13px] text-muted-foreground">
                                {editingLiability ? (
                                    <span>Edit · {typeLabels[newType]}</span>
                                ) : picking ? (
                                    <span>Add a debt · 1 of 2</span>
                                ) : (
                                    <button type="button" onClick={() => setPicking(true)} className="hover:text-foreground">
                                        ‹ {typeLabels[newType]} · 2 of 2
                                    </button>
                                )}
                                <button type="button" onClick={closeForm} className="rounded-lg p-1.5 hover:bg-accent hover:text-foreground" aria-label="Close">
                                    <X size={18} />
                                </button>
                            </div>
                            <h2 id="debt-panel-title" className="font-display text-[2rem] leading-none text-foreground">
                                {editingLiability ? editingLiability.name : picking ? 'What is it?' : typeLabels[newType]}
                            </h2>
                        </div>

                        {picking ? (
                            <div className="flex-1 overflow-y-auto px-6 py-5 sm:px-8">
                                {LIABILITY_TABS.map((group) => (
                                    <div key={group.key} className="mb-4">
                                        <p className="mb-2 text-[13px] text-muted-foreground">{group.label}</p>
                                        {group.types.map((t) => {
                                            const Icon = typeIcons[t];
                                            return (
                                                <button
                                                    key={t}
                                                    type="button"
                                                    onClick={() => pickType(t)}
                                                    className="mb-2 flex w-full items-center gap-4 rounded-lg border border-border px-4 py-3 text-left transition-colors hover:border-primary hover:bg-primary/5"
                                                >
                                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/8 text-primary">
                                                        <Icon size={18} strokeWidth={1.6} />
                                                    </span>
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block text-[15px] font-medium text-foreground">{typeLabels[t]}</span>
                                                        <span className="block text-[13px] text-muted-foreground">{typeHints[t]}</span>
                                                    </span>
                                                    <span className="text-muted-foreground" aria-hidden>›</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                ))}
                            </div>
                        ) : (
                        <>
                        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6 sm:px-8">
                            {/* Type — only show types for current tab */}
                            <div>
                                <label className="field-label">Type</label>
                                <div className="grid grid-cols-2 gap-2">
                                    {activeTabConfig.types.map((t) => (
                                        <button
                                            key={t}
                                            type="button"
                                            onClick={() => setNewType(t)}
                                            className={`h-10 px-3 rounded-lg text-sm font-medium transition-colors border ${newType === t
                                                ? 'border-primary bg-primary/8 text-foreground'
                                                : 'border-border text-muted-foreground hover:bg-accent hover:text-foreground'
                                                }`}
                                        >
                                            {typeLabels[t]}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Name */}
                            <div>
                                <label className="field-label">Name</label>
                                <input
                                    type="text"
                                    value={newName}
                                    onChange={(e) => setNewName(e.target.value)}
                                    placeholder={typeLabels[newType]}
                                    className="field w-full"
                                />
                            </div>

                            {/* Currency & Amounts Row */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                <div className="sm:col-span-2">
                                    <label className="field-label">Currency</label>
                                    <div className="flex flex-wrap gap-2">
                                        {CURRENCIES.map((cur) => (
                                            <button
                                                key={cur}
                                                type="button"
                                                onClick={() => setNewCurrency(cur)}
                                                className={`h-9 px-3 rounded-lg text-[13px] font-medium transition-all border ${newCurrency === cur
                                                    ? 'border-primary bg-primary/8 text-foreground'
                                                    : 'border-border text-muted-foreground hover:bg-accent hover:text-foreground'
                                                    }`}
                                            >
                                                {cur}
                                            </button>
                                        ))}
                                    </div>
                                    {newCurrency !== settings.baseCurrency && (
                                            <p className="mt-2 text-xs text-muted-foreground">
                                                Converted to {settings.baseCurrency} once, at today&apos;s rate, and kept. It only changes if you edit the amount or currency.
                                            </p>
                                        )}
                                </div>

                                <div>
                                    <label className="field-label">Total owed</label>
                                    <MoneyInput currency={newCurrency} value={newTotal} onChange={(e) => setNewTotal(e.target.value)} placeholder="0" />
                                </div>

                                <div>
                                    <label className="field-label">Monthly payment</label>
                                    <MoneyInput currency={newCurrency} value={newMonthly} onChange={(e) => setNewMonthly(e.target.value)} placeholder="0" />
                                </div>

                                {!newIsImmediate && (
                                    <div className="sm:col-span-2">
                                        <label className="field-label">Interest part of the monthly payment</label>
                                        <MoneyInput currency={newCurrency} value={newInterest} onChange={(e) => setNewInterest(e.target.value)} placeholder="Leave blank if you don't know" />
                                        <p className="field-help mt-1">
                                            Interest isn&rsquo;t taken off your Zakat, only the rest of the payment is. Your lender&rsquo;s statement shows the split. Enter 0 if the loan is interest-free.
                                        </p>
                                        {interestTooHigh && (
                                            <p className="mt-1 text-[13px] text-destructive">The interest part can&rsquo;t be more than the whole monthly payment.</p>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Ownership: only me / joint */}
                            <JointOwnershipFields value={joint} onChange={setJoint} kind="liability" />

                            {/* Due this year: deducted in full */}
                            <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
                                <div>
                                    <p className="text-sm font-medium text-foreground">Due now</p>
                                    <p className="field-help">
                                        {rule === 'Twelve_Months'
                                            ? 'Taken off in full. Otherwise twelve months of payments are taken off.'
                                            : 'Taken off in full. Debts that aren’t due yet aren’t taken off in your school.'}
                                    </p>
                                </div>
                                <Switch checked={newIsImmediate} onChange={setNewIsImmediate} label="Due now" />
                            </div>

                        </div>
                        <div className="flex items-center justify-end gap-2.5 border-t border-border px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8">
                            {editingLiability ? (
                                <button
                                    type="button"
                                    onClick={() => { handleDelete(editingLiability.id); closeForm(); }}
                                    className="mr-auto text-sm text-destructive underline-offset-4 hover:underline"
                                >
                                    Delete
                                </button>
                            ) : (
                                <span className="mr-auto hidden text-[13px] text-muted-foreground sm:block">Saved to your sheet</span>
                            )}
                            <button type="button" onClick={closeForm} className={cn(buttonVariants({ variant: 'outline' }), 'hidden sm:inline-flex')}>
                                Cancel
                            </button>
                            <button type="button" onClick={editingLiability ? handleUpdate : handleAdd} disabled={interestTooHigh} className={cn(buttonVariants(), 'flex-1 disabled:opacity-50 sm:flex-none')}>
                                {editingLiability ? 'Save changes' : `Add ${typeLabels[newType].toLowerCase()}`}
                            </button>
                        </div>
                        </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
