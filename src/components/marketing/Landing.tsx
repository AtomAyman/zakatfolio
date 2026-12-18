import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { WealthChart } from './WealthChart';
import { MadhabDemo } from './MadhabDemo';
import { CalculatorSheet } from './CalculatorSheet';
import { OnboardingPreview } from './OnboardingPreview';
import { HawlPanel } from './HawlPanel';
import { SignInButton } from './SignInButton';
import { SampleTag, SectionHead, btn, usd } from './base';
import { buildFolio } from './sample-data';
import { HISTORY_TAB } from '@/lib/storage/schema';
import { FAQ } from './faq';

const Wrap = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
    <div className={`mx-auto max-w-[1200px] px-4 sm:px-6 ${className}`}>{children}</div>
);

/** A hairline list item: a short title and a line of explanation (brand v2: typeset, don't box). */
function Line({ n, title, children }: { n?: string; title: string; children: React.ReactNode }) {
    return (
        <li className="grid grid-cols-[2.5rem_1fr] gap-x-2 border-b border-border py-5">
            <span className="text-[13px] leading-6 text-muted-foreground tabular-nums">{n}</span>
            <div>
                <h3 className="text-[17px] font-medium leading-6 text-foreground">{title}</h3>
                <p className="mt-1 max-w-[60ch] text-[15px] leading-6 text-muted-foreground">{children}</p>
            </div>
        </li>
    );
}

/** The Z tile shown as a glazed ceramic object: the one allowed treatment of the mark (brand v2 §3). */
function GlazedTile() {
    return (
        <div className="relative size-[152px] drop-shadow-[0_24px_28px_rgb(16_41_43/0.22)] dark:drop-shadow-[0_24px_28px_rgb(0_0_0/0.45)]" aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element -- a static brand SVG */}
            <img src="/brand/zakatfolio-app-icon-rounded.svg" alt="" width={152} height={152} className="block size-full" />
            <span className="absolute inset-0 rounded-[22.5%] bg-[linear-gradient(135deg,rgb(255_255_255/0.24),transparent_45%,rgb(0_0_0/0.2))] ring-[0.5px] ring-white/20 ring-inset" />
        </div>
    );
}

/** This year's working, worked out by the real engine from the sample portfolio. */
function HeroLedger() {
    const folio = buildFolio();
    const n = (v: number) => Math.round(v).toLocaleString('en-US');
    return (
        <div className="w-full max-w-[460px] tabular-nums">
            <div className="flex justify-between border-b border-border pb-2.5 text-[13px] text-muted-foreground">
                <span>This year&rsquo;s working · Hanafi</span>
                <span>USD</span>
            </div>
            <div className="text-[15px]">
                {folio.rows.map((r) => (
                    <div key={r.key} className="ledger-row">
                        <span className="text-foreground">
                            {r.label}
                            {r.exempt > 0 && <span className="ml-1.5 text-[13px] text-muted-foreground">after tax and penalty <sup className="text-brass">†</sup></span>}
                        </span>
                        <span className="leader" aria-hidden />
                        <span className="text-foreground">{n(r.zakatable)}</span>
                    </div>
                ))}
                <div className="ledger-row ledger-total">
                    <span className="text-foreground">Zakatable wealth</span>
                    <span className="leader" aria-hidden />
                    <span className="text-foreground">{n(folio.zakatable)}</span>
                </div>
                <div className="ledger-row pt-4">
                    <span className="font-display text-[1.25rem] text-foreground">Zakat at 2.5%</span>
                    <span className="leader" aria-hidden />
                    <span className="font-display text-[2.25rem] leading-none text-brass-ink">{usd(folio.zakat)}</span>
                </div>
            </div>
            <p className="mt-3 text-[13px] leading-5 text-muted-foreground">
                <sup className="text-brass">†</sup> Every line explains itself in the app. <SampleTag />.
            </p>
        </div>
    );
}

const PROOF = ['All four madhabs', 'Hijri Zakat date', 'No bank linking'];

export function Hero() {
    return (
        <section aria-labelledby="hero-title" className="relative">
            <Wrap className="grid items-center gap-14 pb-16 pt-12 sm:pt-16 lg:min-h-[calc(100vh-4rem)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-20 lg:pb-24">
                <div className="max-w-[600px]">
                    <h1 id="hero-title" className="mk-enter font-display display-tight text-[3.5rem] leading-[0.98] tracking-[-0.015em] text-foreground sm:text-[4.5rem] lg:text-[5.25rem]">
                        Zakat, made <em className="text-brass-ink">clear.</em>
                    </h1>
                    <p className="mk-enter mt-6 max-w-[31rem] text-[19px] leading-[30px] text-muted-foreground" style={{ ["--i" as string]: 1 }}>
                        Know what you owe and why, line by line, for your madhab. Your numbers stay in your own Google Sheet.
                    </p>
                    <div className="mk-enter mt-9 flex flex-col gap-3 sm:flex-row" style={{ ["--i" as string]: 2 }}>
                        <SignInButton />
                        <Link href="/try" className={btn.secondary}>
                            Try it without signing up
                        </Link>
                    </div>
                    <ul style={{ ["--i" as string]: 3 }} className="mk-enter mt-14 flex max-w-[31rem] flex-wrap gap-x-7 gap-y-2 border-t border-border pt-5 text-[14px] text-muted-foreground" aria-label="Why people trust Zakatfolio">
                        {PROOF.map((p) => (
                            <li key={p}>{p}</li>
                        ))}
                    </ul>
                </div>
                <div className="flex flex-col items-center gap-9">
                    <GlazedTile />
                    <HeroLedger />
                </div>
            </Wrap>
        </section>
    );
}

export function DemoSection() {
    return (
        <section id="demo" aria-labelledby="demo-title" className="scroll-mt-20 border-t border-border py-20 sm:py-28">
            <Wrap>
                <SectionHead
                    id="demo-title"
                    title={
                        <>
                            Every dollar, accounted for
                        </>
                    }
                    lead="Your dashboard shows where each asset goes: what you keep, what isn't zakatable and why, and the 2.5% that is Zakat. Switch views, hover a flow, or highlight the Zakat."
                />
                <div className="mk-reveal mt-10">
                    <WealthChart />
                </div>
            </Wrap>
        </section>
    );
}

export function SheetSection() {
    return (
        <section id="your-sheet" aria-labelledby="sheet-title" className="scroll-mt-20 border-t border-border py-20 sm:py-28">
            <Wrap>
                <SectionHead
                    id="sheet-title"
                    title={
                        <>
                            Work it out here. Keep it there
                        </>
                    }
                    lead="Change a figure and the Zakat updates as you type, worked out by the same engine the app uses. Save, and it's written to a spreadsheet in your own Drive that you can open, print or copy any time. Try adding some stocks."
                />
                <div className="mk-reveal mt-10">
                    <CalculatorSheet />
                </div>
            </Wrap>
        </section>
    );
}

const STEPS = [
    {
        title: 'Connect your sheet',
        body: 'Sign in with Google. Zakatfolio creates one spreadsheet in your Drive, and that is the only file it can open.',
    },
    {
        title: 'Add what you own',
        body: 'Cash, gold and silver, stocks and funds, retirement and crypto. We explain each line: does it count, and why.',
    },
    {
        title: 'Pay, and keep the record',
        body: 'Record payments as you make them. Finish the year and it is saved to your History, ready to update next year.',
    },
];

export function HowItWorks() {
    return (
        <section id="how" aria-labelledby="how-title" className="scroll-mt-20 border-t border-border py-20 sm:py-28">
            <Wrap>
                <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
                    <SectionHead id="how-title" title="Three steps, once a year" />
                    <ol className="mk-reveal border-t-[1.5px] border-border-strong">
                        {STEPS.map((s, i) => (
                            <Line key={s.title} n={String(i + 1).padStart(2, '0')} title={s.title}>
                                {s.body}
                            </Line>
                        ))}
                    </ol>
                </div>
                <div className="mt-16">
                    <div className="mb-6 max-w-[65ch]">
                        <h3 className="font-display text-h2 text-foreground">Set up in five questions</h3>
                        <p className="mt-2 text-[15px] text-muted-foreground">
                            One decision per screen. Click through the real questions; nothing here is saved.
                        </p>
                    </div>
                    <OnboardingPreview />
                </div>
                <p className="mt-8">
                    <Link href="/how-it-works" className="inline-flex items-center gap-1.5 text-[15px] text-foreground underline decoration-brass underline-offset-[6px]">
                        More on how it works <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden />
                    </Link>
                </p>
            </Wrap>
        </section>
    );
}

const PRIVACY = [
    {
        title: 'One file, in your Drive',
        body: 'We ask Google for the drive.file permission, which only covers files the app creates or you open with it. We can’t see the rest of your Drive.',
    },
    {
        title: 'No bank linking',
        body: 'You enter your own figures. We never connect to, or see, your bank, brokerage or retirement accounts.',
    },
    {
        title: 'Nothing kept on our servers',
        body: 'When you save, your figures pass through our server on their way to your sheet and aren’t kept there. We have no database of your finances, and nothing to sell or share.',
    },
    {
        title: 'Yours to leave with',
        body: 'It’s an ordinary spreadsheet. Download it, share it with your scholar or accountant, or delete it. No lock-in.',
    },
];

export function PrivacySection() {
    return (
        <section id="privacy" aria-labelledby="privacy-title" className="scroll-mt-20 border-t border-border py-20 sm:py-28">
            <Wrap>
                <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
                    <div>
                        <SectionHead
                            id="privacy-title"
                            title="Your figures live in your own Google Sheet"
                            lead="We write to your Google Sheet, and that is where your figures live. We never connect to your bank, and we don't keep a copy of your numbers."
                        />
                        <Link href="/privacy" className="mt-6 inline-flex items-center gap-1.5 text-[15px] text-foreground underline decoration-brass underline-offset-[6px]">
                            Read the privacy summary <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden />
                        </Link>
                    </div>
                    <ul className="border-t-[1.5px] border-border-strong">
                        {PRIVACY.map((p) => (
                            <Line key={p.title} title={p.title}>
                                {p.body}
                            </Line>
                        ))}
                    </ul>
                </div>
            </Wrap>
        </section>
    );
}

const SOURCES = [
    {
        title: 'Rules with sources',
        body: 'The rules follow a published guide to Zakat. If you follow AMJA or Sheikh Joe Bradford, we can apply their published position on retirement accounts and show where it comes from.',
    },
    {
        title: 'Investments, properly',
        body: 'For long-term shares and funds, Zakat depends on what the company holds. We ask for each holding’s Zakatable figure and show where it comes from; figures read from company filings are being added.',
    },
    {
        title: 'Guidance, not a fatwa',
        body: 'Zakatfolio shows its working so you can check it. For anything unusual, ask a scholar you trust; your sheet makes it easy to share.',
    },
];

export function MadhabSection() {
    return (
        <section id="madhabs" aria-labelledby="madhab-title" className="scroll-mt-20 border-t border-border py-20 sm:py-28">
            <Wrap>
                <SectionHead
                    id="madhab-title"
                    title="Where scholars differ, we say so"
                    lead="The four schools agree on most of Zakat. Where they differ, on worn jewellery and on which debts to deduct, we follow your choice and show the difference. Pick one below."
                />
                <div className="mk-reveal mt-10">
                    <MadhabDemo />
                </div>
                <ul className="mk-reveal mt-12 grid gap-x-10 border-t-[1.5px] border-border-strong md:grid-cols-3">
                    {SOURCES.map((c) => (
                        <li key={c.title} className="border-b border-border py-5">
                            <h3 className="text-[17px] font-medium text-foreground">{c.title}</h3>
                            <p className="mt-1 text-[15px] leading-6 text-muted-foreground">{c.body}</p>
                        </li>
                    ))}
                </ul>
            </Wrap>
        </section>
    );
}

const HAWL_POINTS = [
    'Pick your date on the Hijri calendar, or use 1 Ramadan each year.',
    'A countdown on your dashboard, so the date never sneaks up on you.',
    'Opt in and we email you 30 days before, 7 days before and on your Zakat date. They never contain your figures.',
];

export function HawlSection() {
    return (
        <section id="hawl" aria-labelledby="hawl-title" className="scroll-mt-20 border-t border-border py-20 sm:py-28">
            <Wrap>
                <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
                    <div>
                        <SectionHead
                            id="hawl-title"
                            title="Never miss your Zakat date"
                            lead="Zakat falls due once a lunar year has passed on your wealth: your Hawl. Set it on the Hijri calendar and your dashboard counts down to it, with the Gregorian date beside it."
                        />
                        <ul className="mt-6 border-t border-border text-[15px] leading-6 text-muted-foreground">
                            {HAWL_POINTS.map((t) => (
                                <li key={t} className="border-b border-border py-3">
                                    {t}
                                </li>
                            ))}
                        </ul>
                    </div>
                    <HawlPanel />
                </div>
            </Wrap>
        </section>
    );
}

export function BackupSection() {
    return (
        <section id="backup" aria-labelledby="backup-title" className="scroll-mt-20 border-t border-border py-20 sm:py-28">
            <Wrap>
                <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
                    <SectionHead
                        id="backup-title"
                        title="Every year, accounted for"
                        lead="When you finish a year, its totals and payments are saved to the History tab. Next year starts from last year's folio, ready to update."
                    />
                    <ul className="border-t-[1.5px] border-border-strong">
                        <Line title="Your history, in one place">Each finished year keeps its total assets, debts, nisab used, Zakat and who you paid.</Line>
                        <Line title="An automatic backup copy">
                            In any week you use the app, it saves a copy of your sheet in your Drive, replacing the previous copy, so a mistake is never final.
                        </Line>
                    </ul>
                </div>
                <HistoryStrip />
            </Wrap>
        </section>
    );
}

const HISTORY_KEYS = ['year', 'dateFinalized', 'totalAssets', 'netZakatable', 'nisabThresholdUsed', 'zakatPaid'] as const;
const HISTORY_SAMPLE: Record<(typeof HISTORY_KEYS)[number], string>[] = [
    { year: '2024', dateFinalized: '2024-03-11', totalAssets: usd(402300, true), netZakatable: usd(348400, true), nisabThresholdUsed: usd(6510, true), zakatPaid: usd(8710, true) },
    { year: '2025', dateFinalized: '2025-03-01', totalAssets: usd(455800, true), netZakatable: usd(398400, true), nisabThresholdUsed: usd(7740, true), zakatPaid: usd(9960, true) },
    { year: '2026', dateFinalized: '2026-02-18', totalAssets: usd(481900, true), netZakatable: usd(419200, true), nisabThresholdUsed: usd(9420, true), zakatPaid: usd(10480, true) },
];

/** The History tab of the sheet, with headers from the real schema. */
function HistoryStrip() {
    const cols = HISTORY_KEYS.map((k) => HISTORY_TAB.columns.find((c) => c.key === k)!);
    return (
        <div className="mt-10 overflow-hidden rounded-xl border border-border bg-card">
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
                <p className="text-sm font-semibold text-foreground">
                    Zakatfolio <span className="font-normal text-muted-foreground">· History tab</span>
                </p>
                <SampleTag />
            </div>
            <div className="overflow-x-auto" role="region" aria-label="Sample History tab" tabIndex={0}>
                <table className="w-full min-w-[640px] text-[13px]">
                    <thead>
                        <tr className="bg-muted/60">
                            {cols.map((c) => (
                                <th key={c.key} scope="col" className="whitespace-nowrap border-b border-r border-border px-3 py-2 text-left font-semibold text-foreground last:border-r-0">
                                    {c.header}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {HISTORY_SAMPLE.map((r) => (
                            <tr key={r.year}>
                                {HISTORY_KEYS.map((k, i) => (
                                    <td key={k} className={`whitespace-nowrap border-b border-r border-border px-3 py-2 text-foreground last:border-r-0 ${i > 1 ? 'text-right' : ''}`}>
                                        {r[k]}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export function FinalCTA() {
    return (
        <section aria-labelledby="cta-title" className="border-t border-border py-20 sm:py-28">
            <Wrap className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <h2 id="cta-title" className="font-display text-[2.5rem] leading-[1.05] text-foreground sm:text-h1">
                        Ready before Ramadan
                    </h2>
                    <p className="mt-3 max-w-[48ch] text-[17px] leading-relaxed text-muted-foreground">
                        Set up in five questions, and keep every year’s record in your own Google Sheet.
                    </p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                    <SignInButton />
                    <Link href="/try" className={btn.secondary}>
                        Try it without signing up
                    </Link>
                </div>
            </Wrap>
        </section>
    );
}

export function Landing() {
    return (
        <>
            <Hero />
            <DemoSection />
            <SheetSection />
            <HowItWorks />
            <PrivacySection />
            <MadhabSection />
            <HawlSection />
            <BackupSection />
            <FAQ />
            <FinalCTA />
        </>
    );
}
