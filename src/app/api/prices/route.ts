import { NextResponse } from 'next/server';
import { getMetalPrices } from '@/lib/price-service';

/**
 * Prices are the same for everyone, so the CDN keeps a copy for 5 minutes.
 * That also means a flood of requests reaches the CDN, not Yahoo Finance.
 */
const CACHE = { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' };

export async function GET() {
    try {
        const prices = await getMetalPrices();
        return NextResponse.json({ data: prices }, { headers: CACHE });
    } catch (error) {
        console.error('Price fetch error:', error);
        // No fallback figures: without today's gold and silver prices Nisab can't
        // be worked out, and the app says so instead of using an old price.
        return NextResponse.json({ data: null, error: 'prices_unavailable' }, { status: 503 });
    }
}
