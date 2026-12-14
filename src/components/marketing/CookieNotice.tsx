'use client';

import Link from 'next/link';
import { COOKIE_NOTICE_KEY } from './site';
import { btn, useMounted, useStoredString } from './ui';
import { cn } from '@/lib/utils';

/**
 * A small notice, not a consent wall: Zakatfolio sets only essential cookies
 * (sign-in) and keeps a few settings in the browser, so there is nothing to
 * opt in to. It says so plainly once, and remembers that it was seen.
 */
export function CookieNotice() {
    const mounted = useMounted();
    const [seen, setSeen] = useStoredString(COOKIE_NOTICE_KEY);
    if (!mounted || seen) return null;
    // Brand v2: a slim bar at the foot of the screen, not a card over the hero.
    return (
        <div role="region" aria-label="Cookie notice" className="mk-site mk-fade fixed inset-x-3 bottom-3 z-50 sm:inset-x-0 sm:bottom-4 sm:flex sm:justify-center">
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-popover px-4 py-3 text-popover-foreground shadow-overlay sm:max-w-[760px] sm:flex-row sm:items-center sm:gap-5 sm:py-2.5 sm:pl-5 sm:pr-2.5">
                <p className="text-[14px] leading-5 text-muted-foreground">
                    <span className="font-medium text-foreground">Only essential cookies.</span> Cookies only keep you signed in; your browser remembers your
                    theme. We count page visits without cookies. No ads or tracking.
                </p>
                <div className="flex shrink-0 items-center justify-end gap-1">
                    <Link href="/cookies" className={cn(btn.ghost, 'h-9 text-[14px]')}>
                        Cookie policy
                    </Link>
                    <button type="button" className={cn(btn.primary, 'h-9 px-4 text-[14px]')} onClick={() => setSeen(new Date().toISOString().slice(0, 10))}>
                        OK
                    </button>
                </div>
            </div>
        </div>
    );
}
