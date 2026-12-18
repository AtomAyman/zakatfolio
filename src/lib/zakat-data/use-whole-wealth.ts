'use client';

import { useEffect, useMemo, useState } from 'react';
import { engineInputFor, useZakatStore } from '../store';
import { zakatData, type WholeWealthResult } from './client';

/**
 * The backend's whole-wealth Zakat for a year, worked out on the device.
 * `null` while it runs, or when the published engine doesn't have it yet
 * (`state: 'unsupported'`): screens then show the app's own figures.
 */
export function useWholeWealth(year: string): {
    state: 'loading' | 'ready' | 'unsupported' | 'error';
    data: WholeWealthResult | null;
} {
    const settings = useZakatStore((s) => s.settings);
    const allAssets = useZakatStore((s) => s.assets);
    const allLiabilities = useZakatStore((s) => s.liabilities);
    const prices = useZakatStore((s) => s.prices);
    const donations = useZakatStore((s) => s.donations);
    const interest = useZakatStore((s) => s.interest);

    // The same input as Overview and History (store engineInputFor), interest to give away included.
    const input = useMemo(
        () => engineInputFor({ settings, assets: allAssets, liabilities: allLiabilities, prices, donations, interest }, year).input,
        [settings, allAssets, allLiabilities, prices, donations, interest, year]
    );
    const key = JSON.stringify(input);

    const [data, setData] = useState<WholeWealthResult | null>(null);
    useEffect(() => {
        let live = true;
        // Short pause so typing a figure doesn't recalculate on every key.
        const t = setTimeout(() => {
            zakatData()
                .calculate(input)
                .then((r) => {
                    if (live) setData(r);
                });
        }, 250);
        return () => {
            live = false;
            clearTimeout(t);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    if (!data) return { state: 'loading', data: null };
    if (data.ok) return { state: 'ready', data };
    if (data.code === 'engine_missing') return { state: 'unsupported', data };
    return { state: 'error', data };
}
