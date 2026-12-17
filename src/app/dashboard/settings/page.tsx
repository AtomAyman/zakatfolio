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
                    Used for estimating early withdrawal penalties and marginal tax on retirement accounts (401k, RRSP).
                </p>

                {/* Income Level */}
                <div className="mb-5">
                    <label className="field-label">Yearly income, roughly</label>
                    <div className="flex items-center gap-4">
                        <input
                            type="range"
                            min={0}
                            max={500000}
                            step={5000}
                            value={settings.incomeLevel ?? 75000}
                            onChange={(e) => updateSetting('incomeLevel', parseInt(e.target.value))}
                            className="flex-1 h-2 rounded-full appearance-none bg-secondary border border-border accent-primary cursor-pointer"
                        />
                        <span className="text-sm font-mono font-medium text-foreground min-w-[80px] text-right">
                            ${((settings.incomeLevel ?? 75000) / 1000).toFixed(0)}k
                        </span>
                    </div>
                    <p className="text-[13px] text-muted-foreground mt-2">
                        This is used to estimate your marginal tax rate. It is not stored externally.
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

                {/* Retirement Age Toggle */}
                <div>
                    <label className="flex items-center gap-3 cursor-pointer group">
                        <button
                            onClick={() =>
                                updateSetting('isUnderRetirementAge', !settings.isUnderRetirementAge)
                            }
                            className={`relative w-10 h-5 rounded-full transition-all border ${
                                settings.isUnderRetirementAge
                                    ? 'bg-primary border-primary'
                                    : 'bg-secondary border-border'
                            }`}
                        >
                            <div
                                className={`absolute top-0.5 w-3.5 h-3.5 rounded-full bg-white shadow transition-all ${
                                    settings.isUnderRetirementAge ? 'left-[22px]' : 'left-0.5'
                                }`}
                            />
                        </button>
                        <div>
                            <p className="text-xs font-medium text-foreground transition-colors">
                                Under retirement age (59½ in US / 65 in Canada)
                            </p>
                            <p className="text-[13px] text-muted-foreground mt-0.5">
                                {settings.isUnderRetirementAge
                                    ? 'Early withdrawal penalty will be applied to taxable retirement accounts'
                                    : 'No early withdrawal penalty applied'}
                            </p>
                        </div>
                    </label>
                </div>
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
