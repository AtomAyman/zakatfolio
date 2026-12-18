'use client';

import { useZakatStore } from '@/lib/store';
import {
    type Madhab,
    type NisabStandard,
    type CalcBasis,
    CURRENCIES,
} from '@/lib/types';
import { HIJRI_MONTHS, gregorianToHijri, formatHijriDate } from '@/lib/hijri-calendar';
import { ALL_STATES_PROVINCES } from '@/lib/tax-data';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Save, Check, ExternalLink, MapPin, Wrench, ShieldCheck } from 'lucide-react';
import { useState, useMemo } from 'react';
import CalculationRules from '@/components/CalculationRules';
import Switch from '@/components/ui/switch';
import MoneyInput from '@/components/ui/money-input';
import { ASSUMED_INCOME } from '@/lib/retirement-tax';
import type { Settings } from '@/lib/types';
import ReminderSetting from '@/components/ReminderSetting';

export default function SettingsPage() {
    const { settings, setSettings, saveCurrentSettings, file, repairFile } = useZakatStore();
    const [repairing, setRepairing] = useState(false);
    const [repairMessage, setRepairMessage] = useState<{ ok: boolean; text: string } | null>(null);

    const handleRepair = async () => {
        setRepairing(true);
        setRepairMessage(null);
        try {
            const report = await repairFile();
            const fixes = [
                report.tabsCreated.length ? `restored ${report.tabsCreated.length} missing tab(s)` : '',
                report.columnsAdded.length ? `restored ${report.columnsAdded.length} missing column(s)` : '',
                report.rowsFixed ? `fixed ${report.rowsFixed} row(s)` : '',
            ].filter(Boolean);
            setRepairMessage({
                ok: true,
                text: fixes.length
                    ? `Done: ${fixes.join(', ')}. Formatting refreshed.`
                    : 'Your sheet was in good shape. Formatting refreshed.',
            });
        } catch (e) {
            setRepairMessage({ ok: false, text: e instanceof Error ? e.message : 'Repair failed. Please try again.' });
        } finally {
            setRepairing(false);
        }
    };
    const [saved, setSaved] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);

    const currentHijri = useMemo(() => {
        const h = gregorianToHijri(new Date());
        return formatHijriDate(h);
    }, []);

    // Parse existing anniversary
    const annivMonth = settings.anniversaryHijri ? parseInt(settings.anniversaryHijri.split('-')[0]) : 0;
    const annivDay = settings.anniversaryHijri ? parseInt(settings.anniversaryHijri.split('-')[1]) : 1;

    const updateSetting = <K extends keyof typeof settings>(
        key: K,
        value: (typeof settings)[K]
    ) => {
        setSettings({ ...settings, [key]: value });
    };

    const handleSave = async () => {
        setSaving(true);
        setSaveError(null);
        try {
            await saveCurrentSettings();
            setSaved(true);
            setTimeout(() => setSaved(false), 2000);
        } catch {
            setSaveError('Could not save to your sheet. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="mx-auto max-w-[860px] space-y-5 pb-10">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="font-display text-[2.5rem] leading-none text-foreground sm:text-title">Settings</h1>
                    <p className="mt-2.5 text-[15px] text-muted-foreground">
                        How your Zakat is worked out, and where it’s kept
                    </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className={`flex h-11 items-center gap-2 px-5 rounded-lg font-medium text-sm transition-all disabled:opacity-60 ${saved
                        ? 'border-primary bg-primary/8 text-foreground'
                        : 'bg-action hover:bg-action/90 text-action-foreground '
                        }`}
                >
                    {saved ? <Check size={14} /> : <Save size={14} />}
                    {saved ? 'Saved' : saving ? 'Saving…' : 'Save settings'}
                </button>
                {saveError && (
                    <p role="alert" className="text-xs text-destructive">{saveError}</p>
                )}
                </div>
            </div>

            {/* Madhab */}
            <section className="rounded-xl bg-card border border-border px-5 py-6 sm:px-7">
                <h2 className="font-display text-[1.5rem] leading-none text-foreground mb-2">
                    School of thought
                </h2>
                <p className="text-[15px] leading-6 text-muted-foreground mb-4">
                    Sets the defaults for debts and jewellery. You can change each one under Calculation rules.
                </p>
                <div className="grid grid-cols-2 gap-3">
                    {(
                        [
                            { value: 'Hanafi', desc: 'Takes off 12 months of debt payments. Worn jewellery is zakatable.' },
                            { value: 'Shafi', label: "Shafi'i", desc: 'Takes off only debts due now. Worn jewellery isn’t zakatable.' },
                            { value: 'Maliki', desc: 'Takes off only debts due now. Worn jewellery isn’t zakatable.' },
                            { value: 'Hanbali', desc: 'Takes off only debts due now. Worn jewellery isn’t zakatable.' },
                        ] as { value: Madhab; label?: string; desc: string }[]
                    ).map((m) => (
                        <button
                            key={m.value}
                            onClick={() => updateSetting('madhab', m.value)}
                            className={`text-left p-4 rounded-lg transition-all ${settings.madhab === m.value
                                ? 'border border-primary bg-primary/8 ring-1 ring-primary'
                                : 'bg-background border border-border hover:bg-accent'
                                }`}
                        >
                            <p
                                className={`text-sm font-semibold mb-1 text-foreground`}
                            >
                                {m.label ?? m.value}
                            </p>
                            <p className="field-help">{m.desc}</p>
                        </button>
                    ))}
                </div>
            </section>

            <CalculationRules settings={settings} onChange={setSettings} />

            {/* Nisab */}
            <section className="rounded-xl bg-card border border-border px-5 py-6 sm:px-7">
                <h2 className="font-display text-[1.5rem] leading-none text-foreground mb-2">
                    Nisab
                </h2>
                <p className="text-[15px] leading-6 text-muted-foreground mb-4">
                    The minimum wealth threshold. Gold nisab is recommended for those with mixed assets (gold + silver + cash).
                </p>
                <div className="grid grid-cols-2 gap-3">
                    {(
                        [
                            { value: 'Gold', desc: '87.48 g of gold (7.5 tolas)' },
                            { value: 'Silver', desc: '612.36 g of silver (52.5 tolas)' },
                        ] as { value: NisabStandard; desc: string }[]
                    ).map((n) => (
                        <button
                            key={n.value}
                            onClick={() => updateSetting('nisabStandard', n.value)}
                            className={`text-left p-4 rounded-lg transition-all ${settings.nisabStandard === n.value
                                ? 'border border-primary bg-primary/8 ring-1 ring-primary'
                                : 'bg-background border border-border hover:bg-accent'
                                }`}
                        >
                            <p
                                className={`text-sm font-semibold mb-0.5 text-foreground`}
                            >
                                {n.value}
                            </p>
                            <p className="field-help">{n.desc}</p>
                        </button>
                    ))}
                </div>
            </section>

            {/* Calculation Basis */}
            <section className="rounded-xl bg-card border border-border px-5 py-6 sm:px-7">
                <h2 className="font-display text-[1.5rem] leading-none text-foreground mb-2">
                    Which year you count
                </h2>
                <p className="text-[15px] leading-6 text-muted-foreground mb-4">
                    Islāmic (Hijri) year is the standard. Gregorian option adjusts rate for the extra ~11 days.
                </p>
                <div className="grid grid-cols-2 gap-3">
                    {(
                        [
                            { value: 'Hijri', rate: '2.5%', days: '354 days (lunar)' },
                            { value: 'Gregorian', rate: '2.577%', days: '365 days (solar)' },
                        ] as { value: CalcBasis; rate: string; days: string }[]
                    ).map((c) => (
                        <button
                            key={c.value}
                            onClick={() => updateSetting('calculationBasis', c.value)}
                            className={`text-left p-4 rounded-lg transition-all ${settings.calculationBasis === c.value
                                ? 'border border-primary bg-primary/8 ring-1 ring-primary'
                                : 'bg-background border border-border hover:bg-accent'
                                }`}
                        >
                            <p
                                className={`text-sm font-semibold mb-0.5 text-foreground`}
                            >
                                {c.value}
                            </p>
                            <p className="field-help">
                                {c.days} · Rate: {c.rate}
                            </p>
                        </button>
                    ))}
                </div>
            </section>

            {/* Your currency */}
            <section className="rounded-xl bg-card border border-border px-5 py-6 sm:px-7">
                <h2 className="font-display text-[1.5rem] leading-none text-foreground mb-2">
                    Your currency
                </h2>
                <p className="text-[15px] leading-6 text-muted-foreground mb-4">
                    All values will be converted to this currency for Zakat calculation
                </p>
                <div className="grid grid-cols-4 gap-2">
                    {CURRENCIES.map((cur) => (
                        <button
                            key={cur}
                            onClick={() => updateSetting('baseCurrency', cur)}
                            className={`px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${settings.baseCurrency === cur
                                ? 'border border-primary bg-primary/8 ring-1 ring-primary text-foreground'
                                : 'bg-background text-muted-foreground border border-border hover:bg-accent'
                                }`}
                        >
                            {cur}
                        </button>
                    ))}
                </div>
            </section>

            {/* Zakat Anniversary (Hijri) */}
            <section className="rounded-xl bg-card border border-border px-5 py-6 sm:px-7">
                <div className="flex items-center gap-2 mb-1">
                    
                    <h2 className="font-display text-[1.5rem] leading-none text-foreground">
                        Your Zakat date (hawl)
                    </h2>
                </div>
                <p className="text-xs text-muted-foreground mb-1">
                    The Hijri date when your wealth first crossed Nisab. Your Hawl cycle resets annually on this date.
                </p>
                <p className="text-[13px] text-muted-foreground mb-4">
                    Today: {currentHijri}
                </p>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="field-label">Hijri month</label>
                        <select
                            value={annivMonth}
                            onChange={(e) => {
                                const m = parseInt(e.target.value);
                                updateSetting('anniversaryHijri', m > 0 ? `${m}-${annivDay}` : undefined);
                            }}
                            className="field w-full"
                        >
                            <option value={0}>Not set</option>
                            {HIJRI_MONTHS.map((name, idx) => (
                                <option key={idx} value={idx + 1}>
                                    {idx + 1}. {name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="field-label">Hijri day</label>
                        <select
                            value={annivDay}
                            onChange={(e) => {
                                const d = parseInt(e.target.value);
                                if (annivMonth > 0) {
                                    updateSetting('anniversaryHijri', `${annivMonth}-${d}`);
                                }
                            }}
                            disabled={annivMonth === 0}
                            className="field w-full"
                        >
                            {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
                                <option key={d} value={d}>{d}</option>
                            ))}
                        </select>
                    </div>
                </div>

                {annivMonth > 0 && (
                    <p className="text-[13px] text-foreground mt-3">
                        Anniversary: {annivDay} {HIJRI_MONTHS[annivMonth - 1]} each year
                    </p>
                )}

                <ReminderSetting />
            </section>

            {/* Tax and retirement */}
            <section className="rounded-xl bg-card border border-border px-5 py-6 sm:px-7">
                <div className="flex items-center gap-2 mb-1">
                    
                    <h2 className="font-display text-[1.5rem] leading-none text-foreground">
                        Tax and retirement
                    </h2>
                </div>
                <p className="text-xs text-muted-foreground mb-5">
                    Used to estimate what you&apos;d have in hand from retirement and investment accounts (401(k), IRA, RRSP, ISA, pensions and more):
                    income tax, early-withdrawal penalties and grant repayments, from the published tax tables.
                </p>

                {/* Country of tax residence */}
                <div className="mb-5">
                    <label className="field-label" htmlFor="tax-country">Where you pay tax</label>
                    <select
                        id="tax-country"
                        value={settings.country ?? ''}
                        onChange={(e) => updateSetting('country', (e.target.value || undefined) as Settings['country'])}
                        className="field w-full"
                    >
                        <option value="">Not set</option>
                        <option value="US">United States</option>
                        <option value="CA">Canada</option>
                        <option value="UK">United Kingdom</option>
                        <option value="Other">Somewhere else</option>
                    </select>
                    {(!settings.country || settings.country === 'Other') && (
                        <p className="field-help">Tax tables cover the US, Canada and the UK. Elsewhere, account values are a rough estimate.</p>
                    )}
                </div>

                {/* Income Level */}
                <div className="mb-5">
                    <label className="field-label">Yearly income, roughly</label>
                    <div className="flex items-center gap-4">
                        <input
                            type="range"
                            min={0}
                            max={500000}
                            step={5000}
                            value={settings.incomeLevel ?? ASSUMED_INCOME}
                            onChange={(e) => updateSetting('incomeLevel', parseInt(e.target.value))}
                            className="flex-1 h-2 rounded-full appearance-none bg-secondary border border-border accent-primary cursor-pointer"
                        />
                        <span className="text-sm font-mono font-medium text-foreground min-w-[80px] text-right">
                            {settings.incomeLevel === undefined ? 'Not set' : `${(settings.incomeLevel / 1000).toFixed(0)}k`}
                        </span>
                    </div>
                    <p className="text-[13px] text-muted-foreground mt-2">
                        Other income this year, in your local currency, to work out the tax on a withdrawal.
                        {settings.incomeLevel === undefined && ` Until you set it, ${(ASSUMED_INCOME / 1000).toFixed(0)}k is assumed and account figures are marked as estimates.`}
                    </p>
                </div>

                {/* State/Province */}
                <div className="mb-5">
                    <div className="flex items-center gap-2 mb-1.5">
                        <MapPin size={12} className="text-muted-foreground" />
                        <label className="text-xs text-muted-foreground">State or province</label>
                    </div>
                    <select
                        value={settings.stateProvince ?? ''}
                        onChange={(e) =>
                            updateSetting('stateProvince', e.target.value || undefined)
                        }
                        className="field w-full"
                    >
                        <option value="">Not set (federal only)</option>
                        <optgroup label="🇺🇸 United States">
                            {ALL_STATES_PROVINCES
                                .filter((s) => s.country === 'US')
                                .map((s) => (
                                    <option key={s.code} value={s.code}>
                                        {s.name} ({(s.rate * 100).toFixed(1)}%)
                                    </option>
                                ))}
                        </optgroup>
                        <optgroup label="🇨🇦 Canada">
                            {ALL_STATES_PROVINCES
                                .filter((s) => s.country === 'CA')
                                .map((s) => (
                                    <option key={s.code} value={s.code}>
                                        {s.name} ({(s.rate * 100).toFixed(1)}%)
                                    </option>
                                ))}
                        </optgroup>
                    </select>
                </div>

                {/* Age */}
                <div className="mb-5">
                    <label className="field-label" htmlFor="birth-month">Month and year you were born</label>
                    <input
                        id="birth-month"
                        type="month"
                        value={settings.birthMonth ?? ''}
                        onChange={(e) => updateSetting('birthMonth', e.target.value || undefined)}
                        className="field w-full"
                    />
                    <p className="field-help">
                        Penalties end at different ages: 55 (rule of 55, UK pensions), 59½ (US), 60 (Lifetime ISA), 65 (HSA). Only used for those cut-offs.
                    </p>
                </div>

                {!settings.birthMonth && (
                    <div className="mb-5 flex items-start gap-3">
                        <Switch
                            checked={settings.isUnderRetirementAge !== false}
                            onChange={(v) => updateSetting('isUnderRetirementAge', v)}
                            label="Under retirement age"
                            className="mt-0.5"
                        />
                        <div>
                            <p className="text-sm text-foreground">Under retirement age</p>
                            <p className="field-help">
                                Used only while your birth month isn&apos;t set.{' '}
                                {settings.isUnderRetirementAge !== false
                                    ? 'Early-withdrawal penalties are applied.'
                                    : 'No early-withdrawal penalty is applied.'}
                            </p>
                        </div>
                    </div>
                )}

                {/* US person */}
                <div className="flex items-start gap-3">
                    <Switch
                        checked={settings.usPerson ?? settings.country === 'US'}
                        onChange={(v) => updateSetting('usPerson', v)}
                        label="US citizen or green-card holder"
                        className="mt-0.5"
                    />
                    <div>
                        <p className="text-sm text-foreground">US citizen or green-card holder</p>
                        <p className="field-help">The US taxes its citizens wherever they live, so withdrawals abroad can owe US tax too.</p>
                    </div>
                </div>
            </section>

            {/* Prices and other currencies */}
            <section className="rounded-xl bg-card border border-border px-5 py-6 sm:px-7">
                <h2 className="font-display text-[1.5rem] leading-none text-foreground mb-2">
                    Prices and other currencies
                </h2>
                <p className="text-[15px] leading-6 text-muted-foreground mb-5">
                    Leave the prices empty to use the published market price on your Zakat date.
                </p>

                <div className="grid gap-4 sm:grid-cols-2 mb-6">
                    {(['Gold', 'Silver'] as const).map((metal) => {
                        const key = metal === 'Gold' ? 'goldPricePerGram' : 'silverPricePerGram';
                        const v = settings[key];
                        return (
                            <div key={metal}>
                                <label className="field-label" htmlFor={key}>My {metal.toLowerCase()} price per gram (optional)</label>
                                <MoneyInput
                                    id={key}
                                    currency={settings.baseCurrency || 'USD'}
                                    value={v ?? ''}
                                    placeholder="Market price"
                                    onChange={(e) => {
                                        const n = Number(e.target.value);
                                        updateSetting(key, e.target.value.trim() !== '' && Number.isFinite(n) && n > 0 ? n : undefined);
                                    }}
                                />
                                <p className="field-help">Per gram of pure {metal.toLowerCase()}, e.g. a local dealer&apos;s quote. Used for your Nisab and your {metal.toLowerCase()}.</p>
                            </div>
                        );
                    })}
                </div>

                <p className="text-xs font-semibold text-foreground mb-2">Amounts in other currencies are valued at</p>
                <div className="grid gap-2 sm:grid-cols-2">
                    {([
                        { value: 'locked', label: 'The rate when you added them', desc: 'Each amount keeps the exchange rate saved when you entered it. The default.' },
                        { value: 'zakat_date', label: 'The rate on your Zakat date', desc: 'Every amount is converted at the published rate for your Zakat date.' },
                    ] as const).map((c) => {
                        const active = (settings.currencyValuation ?? 'locked') === c.value;
                        return (
                            <button
                                key={c.value}
                                type="button"
                                onClick={() => updateSetting('currencyValuation', c.value === 'locked' ? undefined : c.value)}
                                className={`text-left p-3 rounded-lg transition-all ${active ? 'border border-primary bg-primary/8 ring-1 ring-primary' : 'bg-background border border-border hover:bg-accent'}`}
                            >
                                <p className="text-sm font-medium text-foreground">{c.label}</p>
                                <p className="field-help">{c.desc}</p>
                            </button>
                        );
                    })}
                </div>
                <p className="field-help mt-2">Which one the Guide intends is on our list of questions for the Muftī.</p>
            </section>

            {/* Data Storage & Backups */}
            <section className="rounded-xl bg-card border border-border px-5 py-6 sm:px-7">
                <h2 className="font-display text-[1.5rem] leading-none text-foreground mb-2">
                    Your data
                </h2>
                <p className="text-[15px] leading-6 text-muted-foreground mb-4">
                    Everything you enter is saved to a spreadsheet in your own {file?.providerName ?? 'Google'} account.
                    We don&apos;t keep a copy on our servers, and nothing is stored in this browser after you close the tab.
                </p>
                <div className="grid gap-3">
                    <a
                        href={file?.url ?? '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between p-4 rounded-lg transition-all bg-background border border-border hover:bg-accent group"
                    >
                        <div>
                            <p className="text-sm font-semibold text-foreground underline decoration-brass underline-offset-4 mb-0.5">
                                Open my spreadsheet
                            </p>
                            <p className="text-[13px] text-muted-foreground group-hover:text-foreground transition-colors">
                                Start with the Summary tab. Make changes here in the app so nothing gets out of step.
                            </p>
                        </div>
                        <ExternalLink size={16} className="text-muted-foreground group-hover:text-foreground transition-colors" />
                    </a>

                    <div className="flex items-start gap-3 p-4 rounded-xl bg-background border border-border">
                        <ShieldCheck size={16} className="text-primary mt-0.5 shrink-0" />
                        <div>
                            <p className="text-sm font-semibold text-foreground mb-0.5">Automatic weekly backup</p>
                            <p className="field-help">
                                In any week you use the app, we save a full copy of your spreadsheet to your Drive, named
                                &quot;(automatic backup)&quot;. The previous backup goes to your Drive trash, where it stays
                                recoverable for 30 days.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-background border border-border">
                        <div>
                            <p className="text-sm font-semibold text-foreground mb-0.5">Repair my spreadsheet</p>
                            <p className="field-help">
                                Restores missing tabs or columns, dropdowns and formatting if something was changed by
                                accident. Your data is never deleted.
                            </p>
                        </div>
                        <button
                            onClick={handleRepair}
                            disabled={repairing || !file}
                            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'shrink-0')}
                        >
                            <Wrench size={14} /> {repairing ? 'Repairing…' : 'Repair'}
                        </button>
                    </div>
                    {repairMessage && (
                        <p role="status" className={`text-xs ${repairMessage.ok ? 'text-success' : 'text-destructive'}`}>
                            {repairMessage.text}
                        </p>
                    )}
                </div>
            </section>
        </div>
    );
}
