'use client';

import { useMemo, useState } from 'react';
import { TrendingDown, X } from 'lucide-react';
import { useZakatStore } from '@/lib/store';
import { anniversaryOf, currentHawlStart, hawlAfterNisabDrop, todayIso, type HawlDecision, type NisabDropReport } from '@/lib/hawl';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const fmt = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

/**
 * Change settings and save them to the user's file. A failed save is kept in
 * the queue, retried, and shown by the app's save indicator, so it isn't lost.
 */
function useSaveSettings() {
    const { setSettings, saveCurrentSettings } = useZakatStore();
    return (next: Parameters<typeof setSettings>[0]) => {
        setSettings(next);
        saveCurrentSettings().catch(() => {});
    };
}

/**
 * Overview card: lets the user report that their wealth fell below the Nisab
 * during the Zakat year, and what that means for their Zakat date. While no
 * Zakat year is running (paused), it asks whether wealth is back above.
 */
export default function NisabDropCard() {
    const { settings } = useZakatStore();
    const setSettings = useSaveSettings();
    const [open, setOpen] = useState(false);
    const [recoveredOn, setRecoveredOn] = useState('');
    const [resumeError, setResumeError] = useState<string | null>(null);
    const today = todayIso();
    const hawlStart = useMemo(() => currentHawlStart(settings.anniversaryHijri), [settings.anniversaryHijri]);
    const paused = settings.hawlPausedSince;

    const resume = () => {
        if (!recoveredOn) return;
        // The date picker's limits don't stop a typed date, so check here too.
        if (recoveredOn > today) return setResumeError('That date is in the future. Check the date.');
        if (paused && recoveredOn < paused) return setResumeError(`That's before your wealth fell below the Nisab (${fmt(paused)}). Check the date.`);
        setResumeError(null);
        setSettings({ ...settings, anniversaryHijri: anniversaryOf(recoveredOn), hawlPausedSince: undefined });
        setRecoveredOn('');
    };

    if (paused) {
        return (
            <section className="rounded-xl border border-warning/30 bg-brass-soft p-5">
                <p className="text-sm font-semibold text-foreground">Your Zakat year is paused</p>
                <p className="mt-1 text-sm text-muted-foreground">
                    Your wealth fell below the Nisab (on or after {fmt(paused)}). A new Zakat year starts the day it reaches the Nisab again. Has it?
                </p>
                <div className="mt-3 flex flex-wrap items-end gap-2">
                    <label className="text-xs text-muted-foreground">
                        Date it went back above (an estimate is fine)
                        <input type="date" max={today} min={paused} value={recoveredOn} onChange={(e) => { setRecoveredOn(e.target.value); setResumeError(null); }} className="field mt-1 block" />
                    </label>
                    <button
                        type="button"
                        onClick={resume}
                        disabled={!recoveredOn}
                        className={buttonVariants()}
                    >
                        Start my new Zakat year
                    </button>
                </div>
                {resumeError && <p role="alert" className="mt-2 text-[13px] text-destructive">{resumeError}</p>}
                <p className="mt-2 text-[11px] text-muted-foreground">Pending review by our scholar.</p>
            </section>
        );
    }

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="flex w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left hover:bg-secondary/40 transition-colors"
            >
                <TrendingDown size={18} className="text-muted-foreground shrink-0" />
                <span className="text-sm text-foreground">
                    Has your wealth dropped below the Nisab {hawlStart ? `since ${fmt(hawlStart)}` : 'this Zakat year'}?
                    {settings.nisabDropReportedOn && <span className="text-muted-foreground"> Last reported {fmt(settings.nisabDropReportedOn)}.</span>}
                </span>
            </button>
            {open && <NisabDropDialog hawlStart={hawlStart} onClose={() => setOpen(false)} />}
        </>
    );
}

function NisabDropDialog({ hawlStart, onClose }: { hawlStart: string | null; onClose: () => void }) {
    const { settings } = useZakatStore();
    const setSettings = useSaveSettings();
    const today = todayIso();
    const [droppedOn, setDroppedOn] = useState('');
    const [backAbove, setBackAbove] = useState<NisabDropReport['backAbove'] | null>(null);
    const [backAboveOn, setBackAboveOn] = useState('');
    const [lostEverything, setLostEverything] = useState(false);
    const hanafiRule = settings.madhab === 'Hanafi';

    const decision: HawlDecision | null = useMemo(() => {
        if (!hawlStart || !backAbove) return null;
        return hawlAfterNisabDrop({
            madhab: settings.madhab,
            hawlStart,
            today,
            ...(droppedOn ? { droppedOn } : {}),
            backAbove,
            ...(backAbove === 'yes' && backAboveOn ? { backAboveOn } : {}),
            lostEverything: hanafiRule && lostEverything,
        });
    }, [hawlStart, backAbove, droppedOn, backAboveOn, lostEverything, hanafiRule, settings.madhab, today]);

    const apply = () => {
        if (!decision) return;
        const base = { ...settings, nisabDropReportedOn: today };
        if (decision.status === 'restarts' && decision.hawlStart) {
            setSettings({ ...base, anniversaryHijri: anniversaryOf(decision.hawlStart), hawlPausedSince: undefined });
        } else if (decision.status === 'paused') {
            // Drop date unknown: it was some time after the year began, so recovery can be any date since then.
            setSettings({ ...base, hawlPausedSince: droppedOn || hawlStart || today });
        } else {
            setSettings(base);
        }
        onClose();
    };

    const choice = (v: NisabDropReport['backAbove'], label: string) => (
        <button
            type="button"
            onClick={() => setBackAbove(v)}
            className={`h-10 px-3 rounded-[10px] text-sm font-medium border transition-colors ${backAbove === v ? 'bg-primary-soft text-primary border-primary/30' : 'bg-background text-muted-foreground border-border hover:bg-secondary/50'}`}
        >
            {label}
        </button>
    );

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="nisab-drop-title">
            <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={onClose} />
            <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-card text-card-foreground border border-border shadow-overlay p-6 space-y-5">
                <div className="flex items-center justify-between">
                    <h2 id="nisab-drop-title" className="text-lg font-semibold text-foreground">Wealth below the Nisab</h2>
                    <button onClick={onClose} className="p-2 rounded-lg hover:bg-secondary text-muted-foreground" aria-label="Close"><X size={18} /></button>
                </div>

                {!hawlStart ? (
                    <p className="text-sm text-muted-foreground">Set your Zakat date in Settings first, so we know when your Zakat year started.</p>
                ) : (
                    <>
                        <div>
                            <label className="field-label">When did it fall below the Nisab?</label>
                            <input type="date" min={hawlStart} max={today} value={droppedOn} onChange={(e) => setDroppedOn(e.target.value)} className="field w-full" />
                            <p className="field-help mt-1">Leave blank if you don&apos;t know.</p>
                        </div>

                        <div>
                            <label className="field-label">Has it gone back above the Nisab since?</label>
                            <div className="grid grid-cols-3 gap-2">
                                {choice('yes', 'Yes')}
                                {choice('no', 'No')}
                                {choice('not_sure', 'Not sure')}
                            </div>
                        </div>

                        {backAbove === 'yes' && (
                            <div>
                                <label className="field-label">When did it go back above?</label>
                                <input type="date" min={droppedOn || hawlStart} max={today} value={backAboveOn} onChange={(e) => setBackAboveOn(e.target.value)} className="field w-full" />
                                <p className="field-help mt-1">An estimate is fine.</p>
                            </div>
                        )}

                        {hanafiRule && (
                            <label className="flex items-start gap-2 text-sm text-foreground">
                                <input type="checkbox" checked={lostEverything} onChange={(e) => setLostEverything(e.target.checked)} className="mt-1" />
                                My wealth fell to nothing at all, not just below the Nisab
                            </label>
                        )}

                        {decision && (
                            <div className="rounded-lg border border-border bg-secondary/40 p-3 text-sm">
                                <p className="text-foreground">{decision.ask ?? decision.explanation}</p>
                                {decision.status === 'restarts' && decision.hawlStart && (
                                    <p className="mt-1 text-muted-foreground">Your Zakat date will move to the anniversary of {fmt(decision.hawlStart)}.</p>
                                )}
                                <p className="mt-2 text-[11px] text-muted-foreground">These rules are pending review by our scholar.</p>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={apply}
                            disabled={!decision || decision.status === 'needs_date'}
                            className={cn(buttonVariants(), 'w-full')}
                        >
                            Save
                        </button>
                    </>
                )}
            </div>
        </div>
    );
}
