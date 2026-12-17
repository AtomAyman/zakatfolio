'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useZakatStore } from '@/lib/store';
import HoldingLookup from '@/components/flow/HoldingLookup';
import { lookupDate, percentOr } from '@/lib/format';
import { describeLock } from '@/lib/zakat-data/currency';
import JointOwnershipFields, { EMPTY_JOINT_OWNERSHIP, jointOwnershipFields, jointOwnershipFrom, type JointOwnershipValue } from '@/components/JointOwnershipFields';
import { assetGrossInBase, ownershipFraction, resolveRules } from '@/lib/zakat-engine';
import {
    DollarSign,
    Trash2,
    X,
    Landmark,
    TrendingUp,
    Bitcoin,
    ShieldCheck,
    Gem,
    Package,
    FileText,
    Banknote,
    BarChart3,
    Pencil,
    Home,
} from 'lucide-react';
import {
    type Asset,
    type AssetType,
    type StockHoldingType,
    type RetirementType,
    type RetirementAccountType,
    type CryptoIntent,
    type ZakatMethod,
    type WeightUnit,
    CURRENCIES,
    type InterestEntry,
    metalPricesKnown,
} from '@/lib/types';
import { estimateRetirementNets } from '@/lib/retirement-tax';
import { v4 as uuid } from 'uuid';
import YearSelector from '@/components/YearSelector';
import MoneyInput from '@/components/ui/money-input';

// ─── Tab & Type Groupings ─────────────────────────────────

type AssetTab = 'Money' | 'Stocks' | 'Gold & Silver' | 'Property';

/** Asset types that can pay interest (bank accounts, brokerage cash, retirement, loans made). */
const INTEREST_TYPES: AssetType[] = ['Bank', 'Stock', 'Retirement', 'Debt_Receivable'];

const ASSET_TABS: { key: AssetTab; label: string; icon: typeof DollarSign; types: AssetType[] }[] = [
    { key: 'Money', label: 'Money', icon: Banknote, types: ['Cash', 'Bank', 'Debt_Receivable'] },
    { key: 'Stocks', label: 'Investments', icon: BarChart3, types: ['Stock', 'Crypto', 'Retirement', 'Merchandise'] },
    { key: 'Gold & Silver', label: 'Gold & Silver', icon: Gem, types: ['Gold', 'Silver'] },
    { key: 'Property', label: 'Property', icon: Home, types: ['Real_Estate'] },
];

const typeIcons: Record<AssetType, typeof DollarSign> = {
    Cash: DollarSign,
    Bank: Landmark,
    Stock: TrendingUp,
    Crypto: Bitcoin,
    Retirement: ShieldCheck,
    Gold: Gem,
    Silver: Gem,
    Merchandise: Package,
    Debt_Receivable: FileText,
    Real_Estate: Home,
};

const typeLabels: Record<AssetType, string> = {
    Cash: 'Cash',
    Bank: 'Bank account',
    Stock: 'Stocks and funds',
    Crypto: 'Crypto',
    Retirement: 'Retirement account',
    Gold: 'Gold',
    Silver: 'Silver',
    Merchandise: 'Goods you sell',
    Debt_Receivable: 'Money owed to you',
    Real_Estate: 'Property',
};

const shortLabels: Record<AssetType, string> = {
    Cash: 'Cash', Bank: 'Bank', Debt_Receivable: 'Owed to you', Stock: 'Stocks', Crypto: 'Crypto',
    Retirement: 'Retirement', Merchandise: 'Goods', Gold: 'Gold', Silver: 'Silver', Real_Estate: 'Property',
};

/** One line under each type in "What is it?": what happens next, never a ruling. */
const typeHints: Record<AssetType, string> = {
    Cash: 'At home or in a wallet, any currency',
    Bank: 'Current and savings accounts',
    Debt_Receivable: 'Loans you expect to get back',
    Stock: 'We’ll ask whether you’re selling or holding',
    Crypto: 'We’ll ask how you hold it',
    Retirement: '401(k), RRSP and similar; we’ll ask about tax and access',
    Merchandise: 'Business stock, at resale value',
    Gold: 'By weight and purity, or a gold fund',
    Silver: 'By weight and purity, or a silver fund',
    Real_Estate: 'Counted only if you’re holding it to sell',
};

const WEIGHT_UNITS: { value: WeightUnit; label: string; toGrams: number }[] = [
    { value: 'grams', label: 'Grams (g)', toGrams: 1 },
    { value: 'troy_oz', label: 'Troy oz', toGrams: 31.1035 },
    { value: 'tola', label: 'Tola', toGrams: 11.6638038 },
];

const GOLD_PURITIES = [
    { value: 24, label: '24k pure' },
    { value: 22, label: '22k' },
    { value: 21, label: '21k' },
    { value: 18, label: '18k' },
    { value: 14, label: '14k' },
];


// ─── Component ────────────────────────────────────────────

export default function AssetsPage() {
    const { addAsset, updateAsset, removeAsset, settings, dashboard, prices, selectedYear, getAssetsForYear, interest, saveInterest } = useZakatStore();
    const yearAssets = getAssetsForYear(selectedYear);
    const [activeTab, setActiveTab] = useState<AssetTab>('Money');
    const [showForm, setShowForm] = useState(false);
    // Adding starts with "What is it?" (brand v2 §12); editing goes straight to the form.
    const [picking, setPicking] = useState(false);
    const [editingAsset, setEditingAsset] = useState<Asset | null>(null);

    // Form state
    const activeTabConfig = ASSET_TABS.find((t) => t.key === activeTab)!;

    const [newType, setNewType] = useState<AssetType>(activeTabConfig.types[0]);
    const [newName, setNewName] = useState('');
    const [newValue, setNewValue] = useState('');
    const [newCurrency, setNewCurrency] = useState(settings.baseCurrency);
    const [newValuation, setNewValuation] = useState('100');
    const [isJewelry, setIsJewelry] = useState(false);
    const [isETF, setIsETF] = useState(false);
    const [weightInput, setWeightInput] = useState('');
    const [weightUnit, setWeightUnit] = useState<WeightUnit>('grams');
    const [goldPurity, setGoldPurity] = useState(24);
    const [stockHoldingType, setStockHoldingType] = useState<StockHoldingType>('Short_Term');
    const [zakatableAssetPercent, setZakatableAssetPercent] = useState('40');
    const [retirementType, setRetirementType] = useState<RetirementType>('Voluntary');
    const [retirementAccountType, setRetirementAccountType] = useState<RetirementAccountType>('Taxable_401k');
    const [zakatMethod, setZakatMethod] = useState<ZakatMethod>('Market');
    // Long-term holdings: ticker and the filings evidence behind the figure (if any)
    const [ticker, setTicker] = useState('');
    const [filings, setFilings] = useState<Pick<Asset, 'filingsMethod' | 'filingPeriodEnd' | 'filingAccession'>>({});
    const [filingsPercent, setFilingsPercent] = useState<number | undefined>(undefined);
    const [cryptoIntent, setCryptoIntent] = useState<CryptoIntent>('Currency');
    const [debtStrength, setDebtStrength] = useState<'Strong' | 'Weak' | 'Intermediate'>('Strong');
    // Interest earned on this account (recorded in the Interest tab; must be given away)
    const [earnsInterest, setEarnsInterest] = useState(false);
    const [interestAmount, setInterestAmount] = useState('');
    const [interestPeriod, setInterestPeriod] = useState<InterestEntry['period']>('year');
    const [joint, setJoint] = useState<JointOwnershipValue>(EMPTY_JOINT_OWNERSHIP);
    const [isForSale, setIsForSale] = useState(false);

    const isGoldSilver = newType === 'Gold' || newType === 'Silver';

    const computedValue = useMemo(() => {
        if (!isGoldSilver || isETF || !weightInput) return null;
        const unitInfo = WEIGHT_UNITS.find((u) => u.value === weightUnit);
        if (!unitInfo) return null;
        const grams = Number(weightInput) * unitInfo.toGrams;
        const pricePerGram = newType === 'Gold' ? prices.goldPerGram : prices.silverPerGram;
        const purityMult = newType === 'Gold' ? goldPurity / 24 : 1;
        return grams * pricePerGram * purityMult;
    }, [isGoldSilver, isETF, weightInput, weightUnit, goldPurity, newType, prices]);

    const formatCurrency = (n: number) =>
        new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: settings.baseCurrency || 'USD',
            maximumFractionDigits: 0,
        }).format(n);

    const resetForm = () => {
        setNewName('');
        setNewValue('');
        setNewValuation('100');
        setIsJewelry(false);
        setIsETF(false);
        setWeightInput('');
        setWeightUnit('grams');
        setGoldPurity(24);
        setStockHoldingType('Short_Term');
        setZakatableAssetPercent('40');
        setRetirementType('Voluntary');
        setRetirementAccountType('Taxable_401k');
        setZakatMethod('Market');
        setTicker('');
        setFilings({});
        setFilingsPercent(undefined);
        setCryptoIntent('Currency');
        setDebtStrength('Strong');
        setEarnsInterest(false);
        setInterestAmount('');
        setInterestPeriod('year');
        setJoint(EMPTY_JOINT_OWNERSHIP);
        setIsForSale(false);
    };

    const openFormForTab = (tab?: AssetTab) => {
        setEditingAsset(null);
        const key = tab ?? activeTab;
        setActiveTab(key);
        setNewType(ASSET_TABS.find((t) => t.key === key)!.types[0]);
        setNewCurrency(settings.baseCurrency);
        resetForm();
        setPicking(!tab);
        setShowForm(true);
    };

    const pickType = (t: AssetType) => {
        const tab = ASSET_TABS.find((g) => g.types.includes(t))!;
        setActiveTab(tab.key);
        setNewType(t);
        setPicking(false);
    };

    const closeForm = () => {
        setShowForm(false);
        setEditingAsset(null);
        setPicking(false);
    };

    const openEditModal = (asset: Asset) => {
        setEditingAsset(asset);
        setActiveTab(ASSET_TABS.find((t) => t.types.includes(asset.type))?.key ?? activeTab);
        setPicking(false);
        setNewType(asset.type);
        setNewName(asset.name);
        setNewValue(asset.grossValue.toString());
        setNewCurrency(asset.currency);
        setNewValuation(asset.valuationPercent.toString());
        setIsJewelry(asset.isJewelry || false);
        setIsETF(asset.isETF || false);
        setStockHoldingType(asset.stockHoldingType || 'Short_Term');
        setZakatableAssetPercent((asset.zakatableAssetPercent ?? 40).toString());
        setRetirementType(asset.retirementType || 'Voluntary');
        setRetirementAccountType(asset.retirementAccountType || 'Taxable_401k');
        setZakatMethod(asset.zakatMethod || 'Market');
        setTicker(asset.ticker || '');
        setFilings({ filingsMethod: asset.filingsMethod, filingPeriodEnd: asset.filingPeriodEnd, filingAccession: asset.filingAccession });
        setFilingsPercent(asset.zakatMethod === 'Filings' ? asset.zakatableAssetPercent : undefined);
        setCryptoIntent(asset.cryptoIntent || 'Currency');
        setDebtStrength(asset.debtStrength || 'Strong');
        setEarnsInterest(asset.earnsInterest || false);
        setInterestAmount('');
        setInterestPeriod('year');
        setJoint(jointOwnershipFrom(asset));
        setIsForSale(asset.isForSale ?? false);
        if (asset.weightGrams && !asset.isETF) {
            const unit = asset.weightUnit || 'grams';
            const unitInfo = WEIGHT_UNITS.find((u) => u.value === unit);
            setWeightUnit(unit);
            setWeightInput((asset.weightGrams / (unitInfo?.toGrams ?? 1)).toString());
        } else {
            setWeightInput('');
            setWeightUnit('grams');
        }
        setGoldPurity(asset.goldPurity || 24);
        setShowForm(true);
    };

    // Accounts that can pay interest. "Interest" on a mandatory employer pension is
    // not ribā (A Guide to Zakāt, "Zakāt on Retirement Accounts"), so it is excluded.
    const canEarnInterest =
        INTEREST_TYPES.includes(newType) && !(newType === 'Retirement' && retirementType === 'Mandatory');
    const interestRecorded = editingAsset
        ? interest.filter((e) => e.assetId === editingAsset.id).reduce((s, e) => s + e.amount, 0)
        : 0;

    const buildAssetFromForm = (id: string): Asset => {
        let grossValue = Math.max(0, Number(newValue) || 0);
        let weightGrams: number | undefined;

        if (isGoldSilver && !isETF && weightInput) {
            const unitInfo = WEIGHT_UNITS.find((u) => u.value === weightUnit);
            weightGrams = Number(weightInput) * (unitInfo?.toGrams ?? 1);
            const pricePerGram = newType === 'Gold' ? prices.goldPerGram : prices.silverPerGram;
            const purityMult = newType === 'Gold' ? goldPurity / 24 : 1;
            grossValue = weightGrams * pricePerGram * purityMult;
        }

        return {
            id,
            zakatYear: selectedYear,
            type: newType,
            name: newName || typeLabels[newType],
            currency: isGoldSilver && !isETF ? 'USD' : newCurrency,
            grossValue,
            zakatMethod: newType === 'Stock' && stockHoldingType === 'Long_Term'
                ? zakatMethod
                : newType === 'Stock' ? 'Market' : 'Market',
            valuationPercent:
                newType === 'Stock' && stockHoldingType === 'Long_Term'
                    ? zakatMethod === 'Filings' ? 100
                    : zakatMethod === 'Passive_Proxy' ? 30
                        : zakatMethod === 'Commodity_ETF' ? 100
                            : percentOr(newValuation, 100)
                    : percentOr(newValuation, 100),
            isJewelry: isGoldSilver ? isJewelry : undefined,
            isETF: isGoldSilver ? isETF : undefined,
            weightGrams: isGoldSilver && !isETF ? weightGrams : undefined,
            weightUnit: isGoldSilver && !isETF ? weightUnit : undefined,
            goldPurity: newType === 'Gold' ? goldPurity : undefined,
            stockHoldingType: newType === 'Stock' ? stockHoldingType : undefined,
            ticker: newType === 'Stock' && ticker.trim() ? ticker.trim().toUpperCase() : undefined,
            ...(newType === 'Stock' && stockHoldingType === 'Long_Term' && zakatMethod === 'Filings' ? filings : {}),
            zakatableAssetPercent:
                (newType === 'Stock' && stockHoldingType === 'Long_Term')
                    // Filings with no figure yet stays empty: the holding shows as pending, never a guess.
                    ? (zakatMethod === 'Filings' ? filingsPercent
                    : zakatMethod === 'Passive_Proxy' ? 30
                        : zakatMethod === 'Commodity_ETF' ? 100
                            : percentOr(zakatableAssetPercent, 40))
                    : (newType === 'Retirement' && retirementType === 'Voluntary')
                        ? percentOr(zakatableAssetPercent, 40)
                        : undefined,
            retirementType: newType === 'Retirement' ? retirementType : undefined,
            retirementAccountType: newType === 'Retirement' && retirementType === 'Voluntary'
                ? retirementAccountType : undefined,
            cryptoIntent: newType === 'Crypto' ? cryptoIntent : undefined,
            debtStrength: newType === 'Debt_Receivable' ? debtStrength : undefined,
            earnsInterest: canEarnInterest ? earnsInterest : undefined,
            isForSale: newType === 'Real_Estate' ? isForSale : undefined,
            ...jointOwnershipFields(joint, true),
            deductibleTaxPenalty: 0,
            netZakatableValue: 0,
        };
    };

    /** Interest typed into the form becomes an entry in the Interest tab, linked to the account. */
    const recordInterest = (asset: Asset) => {
        const amount = Number(interestAmount);
        if (!canEarnInterest || !earnsInterest || !(amount > 0)) return;
        saveInterest({
            id: uuid(),
            zakatYear: selectedYear,
            date: new Date().toISOString().slice(0, 10),
            assetId: asset.id,
            accountName: asset.name,
            currency: asset.currency,
            amount: Math.round(amount * 100) / 100,
            period: interestPeriod,
            notes: 'Added with the account',
        }).catch(() => {});
    };

    const handleAdd = () => {
        const asset = buildAssetFromForm(uuid());
        addAsset(asset);
        recordInterest(asset);
        resetForm();
        setShowForm(false);
    };

    const handleUpdate = () => {
        if (!editingAsset) return;
        const asset = buildAssetFromForm(editingAsset.id);
        updateAsset(asset);
        recordInterest(asset);
        setEditingAsset(null);
        setShowForm(false);
    };

    const handleDelete = (id: string) => {
        removeAsset(id);
    };

    const pendingIds = new Set((dashboard.pendingHoldings ?? []).map((h) => h.id));
    const n0 = (v: number) => Math.round(v).toLocaleString('en-US');
    const grossOf = (asset: Asset) => ((asset as typeof asset & { _computedGross?: number })._computedGross || asset.grossValue) * ownershipFraction(asset);
    const detailOf = (asset: Asset): string => {
        const bits: string[] = [typeLabels[asset.type]];
        if (asset.isETF) bits.push('fund');
        if (asset.weightGrams && !asset.isETF) bits.push(`${+asset.weightGrams.toFixed(2)} g${asset.goldPurity && asset.goldPurity < 24 ? ` · ${asset.goldPurity}k` : asset.type === 'Gold' ? ' · 24k' : ''}`);
        if (asset.isJewelry) bits.push('jewellery worn regularly');
        if (asset.type === 'Stock' && asset.stockHoldingType === 'Long_Term') {
            // Mirrors assetZakatValue in the engine, method by method.
            if (asset.zakatMethod === 'Passive_Proxy') bits.push('held long term, 30% proxy');
            else if (asset.zakatMethod === 'Commodity_ETF') bits.push('commodity fund, counted in full');
            else if (asset.zakatMethod === 'Filings') {
                if (!pendingIds.has(asset.id)) bits.push(`held long term, ${asset.zakatableAssetPercent}% zakatable from filings`);
                else bits.push('held long term, figure from filings not found yet');
            } else bits.push(`held long term, ${asset.zakatableAssetPercent ?? 40}% zakatable`);
        }
        else if (asset.type === 'Stock') bits.push('selling within the year, counted in full');
        if (asset.retirementType === 'Mandatory') bits.push('mandatory plan, not zakatable');
        if (asset.cryptoIntent === 'Platform_Token') bits.push('platform token, not zakatable');
        if (asset.type === 'Real_Estate') bits.push(asset.isForSale ? 'held to sell' : 'not for sale, not zakatable');
        if (asset.debtStrength) bits.push(`${asset.debtStrength.toLowerCase()} debt`);
        if (asset.valuationPercent < 100) bits.push(`${asset.valuationPercent}% zakatable`);
        if (asset.ownership === 'Joint') bits.push(`joint, my share ${Math.round(ownershipFraction(asset) * 100)}%${asset.coOwnerName ? ` with ${asset.coOwnerName}` : ''}`);
        const lock = describeLock(asset, settings.baseCurrency);
        if (lock) bits.push(`${asset.currency} ${asset.grossValue.toLocaleString()} at ${lock}`);
        else if (asset.currency !== settings.baseCurrency) bits.push(asset.currency);
        return bits.join(' · ');
    };
    const pendingCount = pendingIds.size;
    const zakatOnAssets = dashboard.totalNetZakatableAssets * (dashboard.zakatRate || 0.025);

    return (
        <div className="mx-auto max-w-[1160px] space-y-5 pb-10">
            <header className="flex flex-col gap-5 pb-2 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <h1 className="font-display text-[2.5rem] leading-none text-foreground sm:text-title">What you own</h1>
                    <p className="mt-2.5 text-[15px] text-muted-foreground">
                        Folio {selectedYear} · values in {settings.baseCurrency} at today&rsquo;s prices
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    <YearSelector showCopyPrompt={false} />
                    <Link href="/dashboard/import" className={buttonVariants({ variant: 'outline' })}>
                        Import a statement
                    </Link>
                    <button type="button" onClick={() => openFormForTab()} className={cn(buttonVariants(), 'order-first w-full sm:order-none sm:w-auto')}>
                        Add an asset
                    </button>
                </div>
            </header>

            {yearAssets.length > 0 && (
                <section className="grid grid-cols-2 gap-x-8 gap-y-4 rounded-xl border border-border bg-card px-5 py-5 tabular-nums sm:px-7 lg:grid-cols-4" aria-label="Totals">
                    <div>
                        <p className="text-sm text-muted-foreground">Everything you own</p>
                        <p className="mt-1 text-total font-medium text-foreground">{formatCurrency(dashboard.totalGrossAssets)}</p>
                    </div>
                    <div>
                        <p className="text-sm text-muted-foreground">Not zakatable</p>
                        <p className="mt-1 text-total font-medium text-foreground">−{formatCurrency(dashboard.totalDeductions)}</p>
                    </div>
                    <div>
                        <p className="text-sm text-muted-foreground">{pendingCount > 0 ? 'Zakatable, at least' : 'Zakatable'}</p>
                        <p className="mt-1 text-total font-medium text-foreground">{formatCurrency(dashboard.totalNetZakatableAssets)}</p>
                    </div>
                    <div>
                        <p className="flex items-center gap-2 text-sm text-muted-foreground"><span className="portion-mark" aria-hidden />Zakat on these, before debts</p>
                        <p className="mt-1 text-total font-semibold text-brass-ink">{formatCurrency(zakatOnAssets)}</p>
                    </div>
                </section>
            )}

            {ASSET_TABS.map((group) => {
                const items = yearAssets.filter((a) => group.types.includes(a.type));
                if (items.length === 0) return null;
                const groupGross = items.reduce((t, a) => t + grossOf(a), 0);
                return (
                    <section key={group.key} className="rounded-xl border border-border bg-card px-5 pt-2 pb-3 sm:px-7" aria-label={group.label}>
                        <div className="flex items-baseline justify-between border-b border-border pt-4 pb-3">
                            <h2 className="font-display text-[1.6rem] leading-none text-foreground">{group.label === 'Gold & Silver' ? 'Gold and silver' : group.label}</h2>
                            <span className="text-sm text-muted-foreground tabular-nums">{formatCurrency(groupGross)}</span>
                        </div>
                        <div className="hidden grid-cols-[1fr_120px_130px_130px_72px] gap-4 pt-3 pb-1.5 text-[13px] text-muted-foreground md:grid">
                            <span>Asset</span>
                            <span className="text-right">Value</span>
                            <span className="text-right">Not zakatable</span>
                            <span className="text-right">Zakatable</span>
                            <span />
                        </div>
                        {items.map((asset) => {
                            const gross = grossOf(asset);
                            const pending = pendingIds.has(asset.id);
                            const notZ = Math.max(0, gross - asset.netZakatableValue);
                            return (
                                <div
                                    key={asset.id}
                                    className={cn(
                                        'group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-t border-border py-3.5 text-[15px] tabular-nums first-of-type:border-t-0 md:grid-cols-[1fr_120px_130px_130px_72px]',
                                        pending && '-mx-5 bg-warning/5 px-5 sm:-mx-7 sm:px-7'
                                    )}
                                >
                                    <div className="min-w-0">
                                        <p className="flex flex-wrap items-center gap-2 text-foreground">
                                            <button type="button" onClick={() => openEditModal(asset)} className="text-left md:pointer-events-none">
                                                {asset.name}
                                            </button>
                                            {pending && <Badge variant="warning">Needs a figure</Badge>}
                                        </p>
                                        <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">
                                            {detailOf(asset)}
                                            {pending && (
                                                <>
                                                    {' '}·{' '}
                                                    <button type="button" onClick={() => openEditModal(asset)} className="text-foreground underline decoration-brass underline-offset-4">
                                                        Add the figure
                                                    </button>
                                                </>
                                            )}
                                        </p>
                                    </div>
                                    <span className="text-right text-foreground md:order-none">{n0(gross)}</span>
                                    <span className="hidden text-right text-muted-foreground md:block">{notZ > 0.5 ? `−${n0(notZ)}` : '–'}</span>
                                    <span className={cn('hidden text-right md:block', pending ? 'text-muted-foreground' : 'text-foreground')}>{pending ? 'pending' : n0(asset.netZakatableValue)}</span>
                                    <span className="hidden justify-end gap-0.5 md:flex">
                                        <button
                                            type="button"
                                            onClick={() => openEditModal(asset)}
                                            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                                            aria-label={`Edit ${asset.name}`}
                                        >
                                            <Pencil size={16} strokeWidth={1.75} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(asset.id)}
                                            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                                            aria-label={`Delete ${asset.name}`}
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
                                Add {group.key === 'Gold & Silver' ? 'gold or silver' : group.key === 'Stocks' ? 'an investment' : group.key === 'Property' ? 'property' : 'money'}
                            </span>
                        </button>
                    </section>
                );
            })}

            {yearAssets.length === 0 && (
                <section className="rounded-xl border border-dashed border-border-strong bg-card px-6 py-12 text-center">
                    <h2 className="font-display text-[1.75rem] text-foreground">Nothing added for {selectedYear} yet</h2>
                    <p className="mx-auto mt-2 max-w-md text-[15px] leading-6 text-muted-foreground">
                        Add what you own and we&rsquo;ll work out which parts count. You can also import a statement or copy last year&rsquo;s folio.
                    </p>
                    <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
                        <button type="button" onClick={() => openFormForTab()} className={buttonVariants()}>
                            Add an asset
                        </button>
                        <Link href="/dashboard/import" className={buttonVariants({ variant: 'outline' })}>
                            Import a statement
                        </Link>
                    </div>
                </section>
            )}

            {/* ─── Add / Edit Form Modal ───────────────────────── */}
            {showForm && (
                <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="asset-panel-title">
                    <div className="absolute inset-0 bg-foreground/25 dark:bg-black/50" onClick={closeForm} />
                    <div className="absolute inset-x-0 bottom-0 top-16 flex flex-col rounded-t-[20px] bg-card shadow-overlay sm:inset-y-0 sm:left-auto sm:top-0 sm:w-[520px] sm:rounded-none sm:border-l sm:border-border">
                        <div className="border-b border-border px-6 pt-5 pb-4 sm:px-8 sm:pt-7">
                            <div className="mb-2 flex items-center justify-between text-[13px] text-muted-foreground">
                                {editingAsset ? (
                                    <span>Edit · {typeLabels[newType]}</span>
                                ) : picking ? (
                                    <span>Add an asset · 1 of 2</span>
                                ) : (
                                    <button type="button" onClick={() => setPicking(true)} className="hover:text-foreground">
                                        ‹ {typeLabels[newType]} · 2 of 2
                                    </button>
                                )}
                                <button type="button" onClick={closeForm} className="rounded-lg p-1.5 hover:bg-accent hover:text-foreground" aria-label="Close">
                                    <X size={18} />
                                </button>
                            </div>
                            <h2 id="asset-panel-title" className="font-display text-[2rem] leading-none text-foreground">
                                {editingAsset ? editingAsset.name : picking ? 'What is it?' : typeLabels[newType]}
                            </h2>
                        </div>

                        {picking ? (
                            <div className="flex-1 overflow-y-auto px-6 py-5 sm:px-8">
                                {ASSET_TABS.map((group) => (
                                    <div key={group.key} className="mb-4">
                                        <p className="mb-2 text-[13px] text-muted-foreground">{group.label === 'Gold & Silver' ? 'Gold and silver' : group.label}</p>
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
                            <div className={activeTabConfig.types.length < 2 ? 'hidden' : undefined}>
                                <label className="field-label">Type</label>
                                <div className="grid grid-cols-2 gap-1 rounded-lg border border-border p-1 sm:grid-cols-4">
                                    {activeTabConfig.types.map((t) => (
                                        <button
                                            key={t}
                                            type="button"
                                            onClick={() => { setNewType(t); setIsETF(false); setWeightInput(''); }}
                                            className={`h-9 rounded-md px-2 text-[13px] transition-colors ${newType === t
                                                ? 'bg-action font-medium text-action-foreground'
                                                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                                                }`}
                                        >
                                            {shortLabels[t]}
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

                            {/* ═══ GOLD/SILVER: ETF Toggle + Weight/Value Input ═══ */}
                            {isGoldSilver && (
                                <div className="space-y-4">
                                    <div className="flex items-center gap-3">
                                        <button type="button" onClick={() => setIsETF(!isETF)}
                                            className={`w-10 h-6 rounded-full transition-all relative ${isETF ? 'bg-primary' : 'bg-border-strong'}`}
                                        >
                                            <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${isETF ? 'left-5' : 'left-1'}`} />
                                        </button>
                                        <label className="text-sm text-foreground">
                                            It’s a {newType.toLowerCase()} fund (enter its value)
                                        </label>
                                    </div>

                                    {isETF ? (
                                        <>
                                            <div>
                                                <label className="field-label">Currency</label>
                                                <div className="grid grid-cols-4 gap-2">
                                                    {CURRENCIES.map((cur) => (
                                                        <button key={cur} type="button" onClick={() => setNewCurrency(cur)}
                                                            className={`px-2 py-2 rounded-lg text-[13px] font-medium transition-all ${newCurrency === cur
                                                                ? 'border border-primary bg-primary/8 font-medium text-foreground'
                                                                : 'border border-border text-muted-foreground hover:bg-accent hover:text-foreground'}`}
                                                        >{cur}</button>
                                                    ))}
                                                </div>
                                            </div>
                                            <div>
                                                <label className="field-label">Fund value ({newCurrency})</label>
                                                <MoneyInput currency={newCurrency} value={newValue} onChange={(e) => setNewValue(e.target.value)} placeholder="0" />
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <div>
                                                <label className="field-label">Weight unit</label>
                                                <div className="grid grid-cols-3 gap-2">
                                                    {WEIGHT_UNITS.map((u) => (
                                                        <button key={u.value} type="button" onClick={() => setWeightUnit(u.value)}
                                                            className={`h-10 px-3 rounded-lg text-[13px] transition-all ${weightUnit === u.value
                                                                ? 'border border-primary bg-primary/8 font-medium text-foreground'
                                                                : 'border border-border text-muted-foreground hover:bg-accent hover:text-foreground'}`}
                                                        >{u.label}</button>
                                                    ))}
                                                </div>
                                            </div>
                                            <div>
                                                <label className="field-label">
                                                    Weight ({WEIGHT_UNITS.find((u) => u.value === weightUnit)?.label || weightUnit})
                                                </label>
                                                <input type="number" value={weightInput} onChange={(e) => setWeightInput(e.target.value)} placeholder="0"
                                                    className="field w-full"
                                                />
                                                {weightInput && (
                                                    <p className="field-help">
                                                        = {(Number(weightInput) * (WEIGHT_UNITS.find((u) => u.value === weightUnit)?.toGrams ?? 1)).toFixed(2)} grams
                                                    </p>
                                                )}
                                            </div>
                                            {newType === 'Gold' && (
                                                <div>
                                                    <label className="field-label">Purity</label>
                                                    <div className="grid grid-cols-5 gap-2">
                                                        {GOLD_PURITIES.map((p) => (
                                                            <button key={p.value} type="button" onClick={() => setGoldPurity(p.value)}
                                                                className={`px-2 py-2 rounded-lg text-[13px] font-medium transition-all ${goldPurity === p.value
                                                                    ? 'border border-primary bg-primary/8 font-medium text-foreground'
                                                                    : 'border border-border text-muted-foreground hover:bg-accent hover:text-foreground'}`}
                                                            >{p.label}</button>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                            {computedValue !== null && (
                                                <div className="mt-4 rounded-lg border border-border px-4 py-3">
                                                    <p className="text-[13px] text-muted-foreground">Worth today</p>
                                                    <p className="text-total font-medium tabular-nums text-foreground">
                                                        {metalPricesKnown(prices)
                                                            ? `$${computedValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
                                                            : '—'}
                                                    </p>
                                                    <p className="field-help">
                                                        {!metalPricesKnown(prices)
                                                            ? 'Today’s price hasn’t loaded. The weight is saved and valued once it does.'
                                                            : newType === 'Gold' ? `Gold $${prices.goldPerGram.toFixed(2)}/g` : `Silver $${prices.silverPerGram.toFixed(2)}/g`}
                                                        {newType === 'Gold' && goldPurity < 24 && ` · ${goldPurity}k (${((goldPurity / 24) * 100).toFixed(0)}% pure)`}
                                                    </p>
                                                </div>
                                            )}
                                        </>
                                    )}

                                    {/* Jewelry toggle */}
                                    <div className="flex items-center gap-3">
                                        <button type="button" onClick={() => setIsJewelry(!isJewelry)}
                                            className={`w-10 h-6 rounded-full transition-all relative ${isJewelry ? 'bg-primary' : 'bg-border-strong'}`}
                                        >
                                            <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${isJewelry ? 'left-5' : 'left-1'}`} />
                                        </button>
                                        <label className="text-sm text-foreground">
                                            It’s jewellery
                                            {resolveRules(settings).jewelryRule === 'Exempt' && ' (not zakatable if worn, per your school)'}
                                        </label>
                                    </div>
                                </div>
                            )}

                            {/* ═══ NON GOLD/SILVER: Currency + Value ═══ */}
                            {(!['Gold', 'Silver'].includes(newType) || (['Gold', 'Silver'].includes(newType) && isETF)) && (
                                <>
                                    <div>
                                        <label className="field-label">Currency</label>
                                        <div className="grid grid-cols-4 gap-2">
                                            {CURRENCIES.map((cur) => (
                                                <button key={cur} type="button" onClick={() => setNewCurrency(cur)}
                                                    className={`px-2 py-2 rounded-lg text-[13px] font-medium transition-all ${newCurrency === cur
                                                        ? 'border border-primary bg-primary/8 font-medium text-foreground'
                                                        : 'border border-border text-muted-foreground hover:bg-accent hover:text-foreground'}`}
                                                >{cur}</button>
                                            ))}
                                        </div>
                                        {newCurrency !== settings.baseCurrency && (
                                            <p className="mt-2 text-xs text-muted-foreground">
                                                Converted to {settings.baseCurrency} once, at today&apos;s rate, and kept. It only changes if you edit the amount or currency.
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <label className="field-label">Value ({newCurrency})</label>
                                        <MoneyInput currency={newCurrency} value={newValue} onChange={(e) => setNewValue(e.target.value)} placeholder="0" />
                                    </div>
                                </>
                            )}

                            {/* Stock-specific — Zoya methodology */}
                            {newType === 'Stock' && (
                                <div className="space-y-4">
                                    <label className="field-label">How you hold it</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <button type="button" onClick={() => { setStockHoldingType('Short_Term'); setZakatMethod('Market'); }}
                                            className={`h-11 px-3 rounded-lg text-[13px] transition-all ${stockHoldingType === 'Short_Term'
                                                ? 'border border-primary bg-primary/8 font-medium text-foreground'
                                                : 'border border-border text-muted-foreground hover:bg-accent hover:text-foreground'}`}
                                        >Selling within a year</button>
                                        <button type="button" onClick={() => { setStockHoldingType('Long_Term'); if (zakatMethod === 'Market') setZakatMethod('Filings'); }}
                                            className={`h-11 px-3 rounded-lg text-[13px] transition-all ${stockHoldingType === 'Long_Term'
                                                ? 'border border-primary bg-primary/8 font-medium text-foreground'
                                                : 'border border-border text-muted-foreground hover:bg-accent hover:text-foreground'}`}
                                        >Holding long term</button>
                                    </div>

                                    {stockHoldingType === 'Short_Term' && (
                                        <p className="text-[13px] leading-5 text-muted-foreground border-l-2 border-warning/50 pl-3">
                                            Counted like cash: the full market value is zakatable.
                                        </p>
                                    )}

                                    {stockHoldingType === 'Long_Term' && (
                                        <>
                                            <label className="field-label">How to work it out</label>
                                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                                {([
                                                    { val: 'Filings' as ZakatMethod, label: 'From filings', desc: 'Exact, from the company’s balance sheet' },
                                                    { val: 'Manual' as ZakatMethod, label: 'Manual %', desc: 'Enter exact current assets ratio' },
                                                    { val: 'Passive_Proxy' as ZakatMethod, label: 'Proxy 30%', desc: 'Scholar-approved approximation' },
                                                    { val: 'Commodity_ETF' as ZakatMethod, label: 'Commodity ETF', desc: '100% of market value' },
                                                ]).map((m) => (
                                                    <button key={m.val} type="button"
                                                        onClick={() => setZakatMethod(m.val)}
                                                        className={`p-2.5 rounded-lg text-center transition-all ${
                                                            zakatMethod === m.val
                                                                ? 'border border-primary bg-primary/8 font-medium text-foreground'
                                                                : 'border border-border text-muted-foreground hover:bg-accent hover:text-foreground'
                                                        }`}
                                                    >
                                                        <p className="text-[13px]">{m.label}</p>
                                                        <p className={`text-[11px] mt-0.5 font-normal text-muted-foreground`}>{m.desc}</p>
                                                    </button>
                                                ))}
                                            </div>

                                            {zakatMethod === 'Filings' && (
                                                <div className="space-y-2">
                                                    {filingsPercent !== undefined ? (
                                                        <p className="text-xs text-foreground bg-success/5 border border-success/30 p-2 rounded-lg">
                                                            Using <strong>{filingsPercent}%</strong>
                                                            {filings.filingPeriodEnd ? ` from the balance sheet of ${filings.filingPeriodEnd}` : ''}. Look it up again to refresh it.
                                                        </p>
                                                    ) : (
                                                        <p className="text-xs text-muted-foreground">
                                                            Look up the ticker to get the exact figure. Until then this holding counts as zero and is flagged for review.
                                                        </p>
                                                    )}
                                                    <HoldingLookup
                                                        compact
                                                        ticker={ticker}
                                                        asOf={lookupDate(selectedYear)}
                                                        onApply={(patch) => {
                                                            if (patch.ticker) setTicker(patch.ticker);
                                                            if (patch.zakatMethod) setZakatMethod(patch.zakatMethod);
                                                            if (patch.zakatMethod === 'Filings') {
                                                                setFilingsPercent(patch.zakatableAssetPercent);
                                                                setFilings({ filingsMethod: patch.filingsMethod, filingPeriodEnd: patch.filingPeriodEnd, filingAccession: patch.filingAccession });
                                                            } else if (patch.zakatMethod === 'Manual' && patch.zakatableAssetPercent !== undefined) {
                                                                setZakatableAssetPercent(String(patch.zakatableAssetPercent));
                                                            }
                                                        }}
                                                    />
                                                </div>
                                            )}
                                            {zakatMethod === 'Manual' && (
                                                <div>
                                                    <label className="field-label">Zakatable share of the company, %</label>
                                                    <input type="number" value={zakatableAssetPercent}
                                                        onChange={(e) => setZakatableAssetPercent(e.target.value)} placeholder="40"
                                                        className="field w-full"
                                                    />
                                                    <p className="field-help">
                                                        Current Assets × (Shares Owned / Outstanding) × 2.5%
                                                    </p>
                                                </div>
                                            )}
                                            {zakatMethod === 'Passive_Proxy' && (
                                                <p className="text-[13px] leading-5 text-muted-foreground border-l-2 border-chart-5/50 pl-3">
                                                    Scholar-approved: <strong>30% of market value</strong> used as proxy for current assets when data is unavailable.
                                                </p>
                                            )}
                                            {zakatMethod === 'Commodity_ETF' && (
                                                <p className="text-[13px] leading-5 text-muted-foreground border-l-2 border-warning/50 pl-3">
                                                    Commodity ETFs hold physical goods. <strong>100% of market value</strong> is zakatable.
                                                </p>
                                            )}
                                        </>
                                    )}
                                </div>
                            )}

                            {/* Retirement-specific */}
                            {newType === 'Retirement' && (
                                <div className="space-y-4">
                                    <label className="field-label">Kind of plan</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <button type="button" onClick={() => setRetirementType('Mandatory')}
                                            className={`h-11 px-3 rounded-lg text-[13px] transition-all ${retirementType === 'Mandatory'
                                                ? 'border border-primary bg-primary/8 font-medium text-foreground'
                                                : 'border border-border text-muted-foreground hover:bg-accent hover:text-foreground'}`}
                                        >Mandatory (pension)</button>
                                        <button type="button" onClick={() => setRetirementType('Voluntary')}
                                            className={`h-11 px-3 rounded-lg text-[13px] transition-all ${retirementType === 'Voluntary'
                                                ? 'border border-primary bg-primary/8 font-medium text-foreground'
                                                : 'border border-border text-muted-foreground hover:bg-accent hover:text-foreground'}`}
                                        >Voluntary (401k/IRA)</button>
                                    </div>
                                    {retirementType === 'Mandatory' && (
                                        <p className="text-[13px] leading-5 text-muted-foreground border-l-2 border-warning/50 pl-3">
                                            Per the ruling: mandatory retirement funds are <strong>not zakatable</strong> until received by the employee.
                                        </p>
                                    )}
                                    {retirementType === 'Voluntary' && (
                                        <>
                                            {/* Account Type */}
                                            <label className="field-label">Account type</label>
                                            <div className="grid grid-cols-2 gap-2">
                                                {([
                                                    { val: 'Taxable_401k' as RetirementAccountType, label: '401(k) / IRA', tag: 'Taxable' },
                                                    { val: 'Taxable_RRSP' as RetirementAccountType, label: 'RRSP (Canada)', tag: 'Taxable' },
                                                    { val: 'NonTaxable_Roth' as RetirementAccountType, label: 'Roth IRA', tag: 'Tax-Free' },
                                                    { val: 'NonTaxable_TFSA' as RetirementAccountType, label: 'TFSA (Canada)', tag: 'Tax-Free' },
                                                    { val: 'NonTaxable_Brokerage' as RetirementAccountType, label: 'Brokerage', tag: 'Tax-Free' },
                                                ]).map((a) => (
                                                    <button key={a.val} type="button"
                                                        onClick={() => setRetirementAccountType(a.val)}
                                                        className={`p-2.5 rounded-lg text-left transition-all ${
                                                            retirementAccountType === a.val
                                                                ? a.val.startsWith('Taxable')
                                                                    ? 'border border-primary bg-primary/8 font-medium text-foreground'
                                                                    : 'border border-primary bg-primary/8 font-medium text-foreground'
                                                                : 'border border-border text-muted-foreground hover:bg-accent hover:text-foreground'
                                                        }`}
                                                    >
                                                        <p className="text-[13px]">{a.label}</p>
                                                        <p className={`text-[11px] mt-0.5 font-normal text-muted-foreground`}>{a.tag}</p>
                                                    </button>
                                                ))}
                                            </div>

                                            {/* Tax Preview for taxable accounts */}
                                            {retirementAccountType?.startsWith('Taxable') && (
                                                <div className="rounded-lg bg-secondary/40 border border-border p-3 space-y-1">
                                                    <p className="text-[11px] font-medium text-foreground">If you cashed it out today</p>
                                                    {(() => {
                                                        const draft: Asset = {
                                                            id: editingAsset?.id ?? 'preview', zakatYear: selectedYear, type: 'Retirement', name: '',
                                                            currency: newCurrency, grossValue: Number(newValue) || 0, zakatMethod: 'Market', valuationPercent: 100,
                                                            retirementType: 'Voluntary', retirementAccountType, deductibleTaxPenalty: 0, netZakatableValue: 0,
                                                        };
                                                        const gross = assetGrossInBase(draft, settings, prices.exchangeRates, prices);
                                                        const est = estimateRetirementNets([draft], settings, prices.exchangeRates, () => gross).get(draft.id);
                                                        if (!est) return null;
                                                        return (
                                                            <>
                                                                {est.lines.filter((l) => l.amount > 0).map((l) => (
                                                                    <div key={l.label} className="flex justify-between gap-3 text-[11px]">
                                                                        <span className="text-muted-foreground">{l.label}</span>
                                                                        <span className="text-destructive tabular-nums">−{formatCurrency(l.amount)}</span>
                                                                    </div>
                                                                ))}
                                                                <div className="flex justify-between text-[11px] font-semibold pt-1 border-t border-border">
                                                                    <span className="text-foreground">In hand</span>
                                                                    <span className="text-foreground tabular-nums">{formatCurrency(est.netInBase)}</span>
                                                                </div>
                                                                <p className="text-[13px] text-muted-foreground mt-1">
                                                                    {est.approximate ? 'Estimate. ' : ''}{est.source}. Income, state/province and age are set in Settings.
                                                                </p>
                                                            </>
                                                        );
                                                    })()}
                                                </div>
                                            )}

                                            {retirementAccountType && !retirementAccountType.startsWith('Taxable') && (
                                                <p className="text-[10px] text-primary/60 bg-primary/5 p-2 rounded-lg">
                                                    Tax-free account — full value is zakatable with no penalty deductions.
                                                </p>
                                            )}

                                            <div className="mt-4">
                                                <label className="field-label">Zakatable share, %</label>
                                                <input type="number" value={zakatableAssetPercent} onChange={(e) => setZakatableAssetPercent(e.target.value)} placeholder="40"
                                                    className="field w-full"
                                                />
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}

                            {/* Crypto intent */}
                            {newType === 'Crypto' && (
                                <div className="space-y-3">
                                    <label className="field-label">Intent</label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {(['Currency', 'Resale', 'Platform_Token'] as CryptoIntent[]).map((i) => (
                                            <button key={i} type="button" onClick={() => setCryptoIntent(i)}
                                                className={`px-2 py-2 rounded-lg text-[13px] font-medium transition-all ${cryptoIntent === i
                                                    ? 'border border-primary bg-primary/8 font-medium text-foreground'
                                                    : 'border border-border text-muted-foreground hover:bg-accent hover:text-foreground'}`}
                                            >{i === 'Platform_Token' ? 'Platform' : i}</button>
                                        ))}
                                    </div>
                                    {cryptoIntent === 'Platform_Token' && (
                                        <p className="text-[13px] leading-5 text-muted-foreground border-l-2 border-warning/50 pl-3">
                                            Platform tokens used within their platform (not for resale) are <strong>not zakatable</strong>.
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* Debt receivable strength */}
                            {newType === 'Debt_Receivable' && (
                                <div className="space-y-3">
                                    <label className="field-label">How likely you are to get it back</label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {(['Strong', 'Intermediate', 'Weak'] as const).map((s) => (
                                            <button key={s} type="button" onClick={() => setDebtStrength(s)}
                                                className={`px-2 py-2 rounded-lg text-[13px] font-medium transition-all ${debtStrength === s
                                                    ? 'border border-primary bg-primary/8 font-medium text-foreground'
                                                    : 'border border-border text-muted-foreground hover:bg-accent hover:text-foreground'}`}
                                            >{s}</button>
                                        ))}
                                    </div>
                                    <p className="field-help">
                                        {debtStrength === 'Strong' && 'Debt for merchandise or loaned cash — zakatable immediately.'}
                                        {debtStrength === 'Intermediate' && 'Debt for non-trade goods — zakatable only after received.'}
                                        {debtStrength === 'Weak' && 'Inheritance, mahr, wages not yet received — zakatable only after received.'}
                                    </p>
                                </div>
                            )}

                            {/* Interest earned */}
                            {canEarnInterest && (
                                <div className="rounded-lg border border-border p-3 space-y-3">
                                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                                        <span>
                                            <span className="block text-sm font-medium text-foreground">This account earns interest</span>
                                            <span className="block text-[11px] text-muted-foreground">
                                                Track it so you can give all of it away. It is not counted as your wealth.
                                            </span>
                                        </span>
                                        <input
                                            type="checkbox"
                                            checked={earnsInterest}
                                            onChange={(e) => setEarnsInterest(e.target.checked)}
                                            className="h-5 w-5 accent-primary"
                                        />
                                    </label>
                                    {earnsInterest && (
                                        <div className="space-y-2">
                                            <div className="grid grid-cols-2 gap-2">
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    value={interestAmount}
                                                    onChange={(e) => setInterestAmount(e.target.value)}
                                                    placeholder={`Amount (${newCurrency})`}
                                                    className="field w-full"
                                                />
                                                <select
                                                    value={interestPeriod}
                                                    onChange={(e) => setInterestPeriod(e.target.value as InterestEntry['period'])}
                                                    className="field w-full"
                                                >
                                                    <option value="month">this month</option>
                                                    <option value="year">this year</option>
                                                    <option value="other">other period</option>
                                                </select>
                                            </div>
                                            <p className="field-help">
                                                {interestRecorded > 0
                                                    ? `Already recorded for this account: ${interestRecorded.toFixed(2)} ${newCurrency}. Anything you enter here is added. `
                                                    : 'Optional: enter it now, or add statements later. '}
                                                See everything on the <a href="/dashboard/interest" className="underline">Interest</a> page.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Real estate: only Zakatable when held to sell */}
                            {newType === 'Real_Estate' && (
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border">
                                        <div>
                                            <p className="text-sm font-medium text-foreground">Planning to sell it?</p>
                                            <p className="field-help">Bought or now held to sell, not to live in or rent out.</p>
                                        </div>
                                        <button type="button" role="switch" aria-checked={isForSale} aria-label="Planning to sell it"
                                            onClick={() => setIsForSale(!isForSale)}
                                            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${isForSale ? 'bg-primary' : 'bg-muted'}`}>
                                            <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${isForSale ? 'translate-x-5' : 'translate-x-0'}`} />
                                        </button>
                                    </div>
                                    <p className="field-help">
                                        {isForSale
                                            ? 'Zakat is due on its full market value.'
                                            : 'No Zakat on your home or a rental property itself. Rent you’ve saved is already counted in your cash and bank balances.'}
                                    </p>
                                </div>
                            )}

                            {/* Ownership: only me / joint */}
                            <JointOwnershipFields value={joint} onChange={setJoint} kind="asset" />

                            {/* Valuation % */}
                            {!isGoldSilver && newType !== 'Retirement' && newType !== 'Crypto' && newType !== 'Debt_Receivable' && newType !== 'Real_Estate' && (
                                <div className="mt-4">
                                    <label className="field-label">Zakatable % (default 100%)</label>
                                    <input type="number" value={newValuation} onChange={(e) => setNewValuation(e.target.value)} placeholder="100"
                                        className="field w-full"
                                    />
                                </div>
                            )}

                        </div>
                        <div className="flex items-center justify-end gap-2.5 border-t border-border px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8">
                            {editingAsset ? (
                                <button
                                    type="button"
                                    onClick={() => { handleDelete(editingAsset.id); closeForm(); }}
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
                            <button
                                type="button"
                                onClick={editingAsset ? handleUpdate : handleAdd}
                                disabled={isGoldSilver && !isETF && !weightInput}
                                className={cn(buttonVariants(), 'flex-1 sm:flex-none')}
                            >
                                {editingAsset ? 'Save changes' : `Add ${isGoldSilver ? newType.toLowerCase() : typeLabels[newType].toLowerCase()}`}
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
