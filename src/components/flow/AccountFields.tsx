'use client';

/**
 * Account type and the optional details the backend's withdrawal estimate uses
 * (zakatfolio-backend src/accounts: 33 US, Canada and UK account types).
 * Shows what the user would have in hand if they cashed the account out on
 * the Zakat date, with each tax, penalty and grant line.
 */

import Switch from '@/components/ui/switch';
import MoneyInput from '@/components/ui/money-input';
import { accountGroups, accountInfo, type EngineAccountType } from '@/lib/accounts';
import type { RetirementNet } from '@/lib/retirement-tax';
import type { Asset, Country } from '@/lib/types';

export interface AccountFormValue {
    accountType: EngineAccountType;
    unvested: string;
    contributions: string;
    grants: string;
    qualifyingUse: boolean;
    separatedAt55: boolean;
    simpleFirstTwoYears: boolean;
    locked: boolean;
    inHand: string;
    notMine: boolean;
}

export function defaultAccountType(country?: Country): EngineAccountType {
    return country === 'CA' ? 'CA_RRSP' : country === 'UK' ? 'UK_DC_PENSION' : 'US_401K';
}

export function emptyAccountForm(country?: Country): AccountFormValue {
    return {
        accountType: defaultAccountType(country),
        unvested: '',
        contributions: '',
        grants: '',
        qualifyingUse: false,
        separatedAt55: false,
        simpleFirstTwoYears: false,
        locked: false,
        inHand: '',
        notMine: false,
    };
}

const text = (n: number | undefined) => (typeof n === 'number' && Number.isFinite(n) ? String(n) : '');

export function accountFormFrom(asset: Asset, type: EngineAccountType | undefined, country?: Country): AccountFormValue {
    return {
        accountType: type ?? defaultAccountType(country),
        unvested: text(asset.accountUnvested),
        contributions: text(asset.accountContributions),
        grants: text(asset.accountGrantsToRepay),
        qualifyingUse: !!asset.accountQualifyingUse,
        separatedAt55: !!asset.accountSeparatedAt55,
        simpleFirstTwoYears: !!asset.accountSimpleFirstTwoYears,
        locked: !!asset.accountLocked,
        inHand: text(asset.accountInHand),
        notMine: !!asset.accountNotMine,
    };
}

/** A typed amount: empty or not a non-negative number → not set. */
function amount(s: string): number | undefined {
    if (s.trim() === '') return undefined;
    const n = Number(s);
    return Number.isFinite(n) && n >= 0 ? n : undefined;
}

/** The asset fields for this form; details the account type doesn't use are left unset. */
export function accountFieldsOf(v: AccountFormValue): Partial<Asset> {
    const info = accountInfo(v.accountType)!;
    const has = (d: (typeof info.details)[number]) => info.details.includes(d);
    return {
        accountType: v.accountType,
        accountUnvested: has('unvested') ? amount(v.unvested) : undefined,
        accountContributions: has('contributions') ? amount(v.contributions) : undefined,
        accountGrantsToRepay: has('grants') ? amount(v.grants) : undefined,
        accountQualifyingUse: has('qualifyingUse') && v.qualifyingUse ? true : undefined,
        accountSeparatedAt55: has('ruleOf55') && v.separatedAt55 ? true : undefined,
        accountSimpleFirstTwoYears: has('simpleFirstTwoYears') && v.simpleFirstTwoYears ? true : undefined,
        accountLocked: !info.alwaysLocked && v.locked ? true : undefined,
        accountInHand: amount(v.inHand),
        accountNotMine: v.notMine ? true : undefined,
    };
}

function Toggle({ checked, onChange, label, help }: { checked: boolean; onChange: (v: boolean) => void; label: string; help?: string }) {
    return (
        <div className="flex items-start gap-3">
            <Switch checked={checked} onChange={onChange} label={label} className="mt-0.5" />
            <div>
                <p className="text-sm text-foreground">{label}</p>
                {help && <p className="field-help">{help}</p>}
            </div>
        </div>
    );
}

export default function AccountFields({
    value,
    onChange,
    country,
    currency,
    estimate,
    formatMoney,
}: {
    value: AccountFormValue;
    onChange: (v: AccountFormValue) => void;
    country?: Country;
    /** Currency the amounts below are typed in (the account's value currency). */
    currency: string;
    /** The withdrawal estimate for this account as it stands in the form. */
    estimate?: RetirementNet;
    formatMoney: (n: number) => string;
}) {
    const info = accountInfo(value.accountType)!;
    const set = (patch: Partial<AccountFormValue>) => onChange({ ...value, ...patch });
    const has = (d: (typeof info.details)[number]) => info.details.includes(d);

    return (
        <div className="space-y-4">
            <div>
                <label className="field-label" htmlFor="account-type">Account type</label>
                <select
                    id="account-type"
                    className="field w-full"
                    value={value.accountType}
                    onChange={(e) => {
                        const next = accountInfo(e.target.value as EngineAccountType)!;
                        set({ accountType: next.type, notMine: !!next.usuallyNotMine });
                    }}
                >
                    {accountGroups(country).map((g) => (
                        <optgroup key={g.country} label={g.label}>
                            {g.types.map((t) => (
                                <option key={t.type} value={t.type}>{t.label}</option>
                            ))}
                        </optgroup>
                    ))}
                </select>
            </div>

            {info.usuallyNotMine && (
                <Toggle
                    checked={value.notMine}
                    onChange={(v) => set({ notMine: v })}
                    label="It belongs to someone else"
                    help={`${info.usuallyNotMine} Wealth that isn’t yours isn’t counted in your Zakat.`}
                />
            )}

            {!value.notMine && (
                <>
                    {has('unvested') && (
                        <div>
                            <label className="field-label">Unvested employer money (optional)</label>
                            <MoneyInput currency={currency} value={value.unvested} onChange={(e) => set({ unvested: e.target.value })} placeholder="0" />
                            <p className="field-help">Employer contributions in the balance that aren’t yours yet. They aren’t counted.</p>
                        </div>
                    )}
                    {has('contributions') && (
                        <div>
                            <label className="field-label">Your total contributions (optional)</label>
                            <MoneyInput currency={currency} value={value.contributions} onChange={(e) => set({ contributions: e.target.value })} placeholder="0" />
                            <p className="field-help">What you put in comes back without tax or penalty, so the estimate is closer with it.</p>
                        </div>
                    )}
                    {has('grants') && (
                        <div>
                            <label className="field-label">Government grants you’d repay (optional)</label>
                            <MoneyInput currency={currency} value={value.grants} onChange={(e) => set({ grants: e.target.value })} placeholder="0" />
                            <p className="field-help">
                                {value.accountType === 'CA_RDSP' ? 'Grants and bonds paid in the last 10 years.' : 'Canada Education Savings Grant and Canada Learning Bond.'}
                            </p>
                        </div>
                    )}
                    {has('qualifyingUse') && (
                        <Toggle checked={value.qualifyingUse} onChange={(v) => set({ qualifyingUse: v })} label={info.qualifyingUseLabel ?? 'It will go to the account’s intended use'} help="Withdrawals for this use have no penalty or extra tax." />
                    )}
                    {has('ruleOf55') && (
                        <Toggle checked={value.separatedAt55} onChange={(v) => set({ separatedAt55: v })} label="I left this employer in or after the year I turned 55" help="The rule of 55: no early-withdrawal penalty from this plan." />
                    )}
                    {has('simpleFirstTwoYears') && (
                        <Toggle checked={value.simpleFirstTwoYears} onChange={(v) => set({ simpleFirstTwoYears: v })} label="Opened less than two years ago" help="The early-withdrawal tax is 25% instead of 10% in the first two years." />
                    )}
                    {info.alwaysLocked ? (
                        <p className="text-[13px] leading-5 text-muted-foreground border-l-2 border-warning/50 pl-3">
                            A locked-in plan: it can’t be cashed out before retirement, so it isn’t due while locked (unless your setting is to note it now and pay on access). If you can unlock part of it, add that part as an RRSP.
                        </p>
                    ) : (
                        <Toggle checked={value.locked} onChange={(v) => set({ locked: v })} label="I can’t withdraw from this account" help="For example a plan that allows no withdrawal while you work there." />
                    )}
                    <div>
                        <label className="field-label">What your plan says you’d receive (optional)</label>
                        <MoneyInput currency={currency} value={value.inHand} onChange={(e) => set({ inHand: e.target.value })} placeholder="Leave empty to estimate" />
                        <p className="field-help">If your plan has quoted a full-withdrawal payout, it replaces the tax and penalty estimate.</p>
                    </div>

                    {estimate && (
                        <div className="rounded-lg bg-secondary/40 border border-border p-3 space-y-1">
                            <p className="text-[11px] font-medium text-foreground">If you cashed it out on your Zakat date</p>
                            {estimate.locked ? (
                                <p className="text-[13px] text-muted-foreground">{estimate.lockedReason ?? 'Not withdrawable right now.'}</p>
                            ) : (
                                <>
                                    {estimate.lines.filter((l) => l.amount > 0).map((l) => (
                                        <div key={l.label} className="flex justify-between gap-3 text-[11px]">
                                            <span className="text-muted-foreground">{l.label}</span>
                                            <span className="text-destructive tabular-nums">−{formatMoney(l.amount)}</span>
                                        </div>
                                    ))}
                                    <div className="flex justify-between text-[11px] font-semibold pt-1 border-t border-border">
                                        <span className="text-foreground">In hand</span>
                                        <span className="text-foreground tabular-nums">{formatMoney(estimate.netInBase)}</span>
                                    </div>
                                </>
                            )}
                            {estimate.warnings.map((w) => (
                                <p key={w} className="text-[12px] text-muted-foreground">{w}</p>
                            ))}
                            <p className="text-[12px] text-muted-foreground mt-1">
                                {estimate.approximate ? 'Estimate. ' : ''}{estimate.source}. Income, state or province, age and US citizenship are set in Settings.
                            </p>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
