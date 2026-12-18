'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { CalendarCheck, Wallet, History, HandCoins, LogOut, Moon, Sun, MoreHorizontal, Search, X } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import Logo from '@/components/Logo';
import { useTheme } from 'next-themes';
import { withModuleNavItems, type NavItem } from '@/lib/modules/registry';
import SyncStatus from '@/components/SyncStatus';
import PersonSwitcher from '@/components/PersonSwitcher';
import CommandPalette, { useCommandPalette } from '@/components/CommandPalette';
import { useZakatStore } from '@/lib/store';
import { BRAND } from '@/lib/brand';
import { cn } from '@/lib/utils';

/**
 * Navigation (brand v2 §11): a plain-text menu, the current page in 600 weight
 * with a short brass dash. This year · Assets · Debts · Payments · Past years,
 * then Tools, then Settings. "Find anything" (⌘K) searches every page,
 * setting and help answer. Phones get a bottom tab bar.
 */
interface Item extends NavItem {
    /** Other paths that belong to this item. */
    also?: string[];
    /** Shorter label for the phone tab bar. */
    short?: string;
}

const mainItems: Item[] = [
    { href: '/dashboard', label: 'This year', icon: CalendarCheck, also: ['/dashboard/zakat'] },
    { href: '/dashboard/assets', label: 'Assets', icon: Wallet },
    { href: '/dashboard/liabilities', label: 'Debts', icon: Wallet },
    { href: '/dashboard/donations', label: 'Payments', icon: HandCoins },
    { href: '/dashboard/history', label: 'Past years', icon: History },
];

const toolItems: Item[] = [
    { href: '/dashboard/interest', label: 'Interest', icon: Wallet },
    { href: '/dashboard/import', label: 'Import a statement', icon: Wallet },
];

/** Phone tab bar: This year · Assets · Payments · Past years · More. */
const tabItems: Item[] = [mainItems[0], { ...mainItems[1], also: ['/dashboard/liabilities'] }, mainItems[3], mainItems[4]];

// Companion apps (Wasiyyah, V2) appear just above Settings when their flag is on.
const bottomItems: Item[] = withModuleNavItems([{ href: '/dashboard/settings', label: 'Settings', icon: Wallet }]);

const noopSubscribe = () => () => {};

function isActive(pathname: string | null, item: Item): boolean {
    if (!pathname) return false;
    if (item.href === '/dashboard') return pathname === '/dashboard' || (item.also ?? []).some((h) => pathname.startsWith(h));
    return [item.href, ...(item.also ?? [])].some((h) => pathname === h || pathname.startsWith(`${h}/`));
}

function NavLink({ item, pathname, onClick, count }: { item: Item; pathname: string | null; onClick?: () => void; count?: string }) {
    const active = isActive(pathname, item);
    return (
        <Link
            href={item.href}
            {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            onClick={onClick}
            aria-current={active ? 'page' : undefined}
            className={cn(
                'flex h-9 items-center gap-2.5 rounded-lg px-2 text-[15px] transition-colors duration-[var(--duration-fast)]',
                active ? 'font-semibold text-foreground' : 'text-muted-foreground hover:text-foreground'
            )}
        >
            <span className={cn('h-px w-3.5 shrink-0', active ? 'bg-brass' : 'bg-transparent')} aria-hidden />
            <span className="min-w-0 truncate">{item.label}</span>
            {count && <span className="ml-auto shrink-0 text-[12px] font-normal text-warning">{count}</span>}
        </Link>
    );
}

export default function Sidebar() {
    const pathname = usePathname();
    const { data: session } = useSession();
    const [moreOpen, setMoreOpen] = useState(false);
    const find = useCommandPalette();
    const pending = useZakatStore((s) => s.dashboard.pendingHoldings?.length ?? 0);
    // True only in the browser, so the theme button doesn't flash a wrong icon on the server render.
    const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
    const { theme, setTheme } = useTheme();
    const isMac = mounted && /Mac|iPhone|iPad/.test(navigator.platform);

    const close = () => setMoreOpen(false);
    const countFor = (item: Item) => (item.href === '/dashboard/assets' && pending > 0 ? `${pending} need${pending === 1 ? 's' : ''} a figure` : undefined);

    const panel = (
        <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-2 px-5 pt-6 pb-5">
                <Link href="/dashboard" className="min-w-0" aria-label={`${BRAND.name} home`}>
                    <Logo size={26} variant="lockup" />
                </Link>
                {mounted && (
                    <button
                        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                        className="shrink-0 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                        title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                    >
                        {theme === 'dark' ? <Sun size={17} strokeWidth={1.75} /> : <Moon size={17} strokeWidth={1.75} />}
                    </button>
                )}
            </div>

            <div className="px-4">
                <button
                    type="button"
                    onClick={() => {
                        close();
                        find.setOpen(true);
                    }}
                    className="flex h-9 w-full items-center gap-2 rounded-lg border border-border bg-card px-2.5 text-left text-[14px] text-muted-foreground transition-colors hover:border-border-strong"
                >
                    <Search size={15} strokeWidth={1.75} aria-hidden />
                    Find anything
                    <kbd className="ml-auto rounded border border-border px-1.5 text-[11px] leading-[18px]">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
                </button>
            </div>

            <PersonSwitcher />

            <nav className="flex-1 overflow-y-auto px-3 pt-4 pb-4" aria-label="Main menu">
                <div className="space-y-0.5">
                    {mainItems.map((item) => (
                        <NavLink key={item.href} item={item} pathname={pathname} onClick={close} count={countFor(item)} />
                    ))}
                </div>
                <p className="mt-6 mb-1.5 px-2 text-[13px] text-muted-foreground">Tools</p>
                <div className="space-y-0.5">
                    {toolItems.map((item) => (
                        <NavLink key={item.href} item={item} pathname={pathname} onClick={close} />
                    ))}
                </div>
                <div className="mt-6 space-y-0.5 border-t border-border pt-4">
                    {bottomItems.map((item) => (
                        <NavLink key={item.href} item={item} pathname={pathname} onClick={close} />
                    ))}
                </div>
            </nav>

            <div className="border-t border-border px-4 pt-3 pb-4">
                <Link
                    href="/?site"
                    onClick={close}
                    className="mb-2 block rounded-lg px-1 py-1 text-xs text-muted-foreground transition-colors duration-[var(--duration-fast)] hover:text-foreground"
                >
                    {BRAND.name} website
                </Link>
                <SyncStatus />
                <div className="flex items-center gap-3 px-1">
                    {session?.user?.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={session.user.image} alt="" className="size-8 rounded-full" />
                    ) : (
                        <div className="flex size-8 items-center justify-center rounded-full bg-accent text-[13px] text-muted-foreground">
                            {session?.user?.name?.charAt(0) || 'U'}
                        </div>
                    )}
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-foreground">{session?.user?.name || 'User'}</p>
                        <p className="truncate text-xs text-muted-foreground">{session?.user?.email}</p>
                    </div>
                    <button
                        onClick={() => {
                            // Clear in-memory data before leaving.
                            useZakatStore.getState().reset();
                            signOut({ callbackUrl: '/' });
                        }}
                        className="shrink-0 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                        title="Sign out"
                    >
                        <LogOut size={16} strokeWidth={1.75} />
                    </button>
                </div>
            </div>
        </div>
    );

    return (
        <>
            {/* Desktop: fixed side panel */}
            <aside className="fixed left-0 top-0 z-40 hidden h-full w-60 border-r border-sidebar-border bg-sidebar lg:block">{panel}</aside>

            {/* Phone: the same panel as a sheet, opened from "More" */}
            {moreOpen && (
                <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
                    <div className="absolute inset-0 bg-foreground/25 dark:bg-black/50" onClick={close} />
                    <aside className="absolute left-0 top-0 h-full w-[85%] max-w-80 border-r border-border bg-sidebar shadow-overlay">
                        <button onClick={close} className="absolute right-3 top-5 z-10 rounded-lg p-2 text-muted-foreground hover:bg-accent" aria-label="Close menu">
                            <X size={18} />
                        </button>
                        {panel}
                    </aside>
                </div>
            )}

            <CommandPalette open={find.open} onClose={() => find.setOpen(false)} />

            {/* Phone: bottom tabs for the four main places, plus More */}
            <nav aria-label="Main tabs" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
                <div className="grid grid-cols-5">
                    {tabItems.map((item) => {
                        const active = isActive(pathname, item);
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                aria-current={active ? 'page' : undefined}
                                className={cn(
                                    'flex min-h-14 flex-col items-center justify-center gap-1 py-2 text-[11px] transition-colors duration-[var(--duration-fast)]',
                                    active ? 'font-semibold text-foreground' : 'text-muted-foreground'
                                )}
                            >
                                <Icon size={20} strokeWidth={1.75} className={active ? 'text-primary' : undefined} />
                                <span className="max-w-full truncate px-1">{item.short ?? item.label}</span>
                            </Link>
                        );
                    })}
                    <button
                        onClick={() => setMoreOpen(true)}
                        aria-haspopup="dialog"
                        aria-expanded={moreOpen}
                        className={cn(
                            'flex min-h-14 flex-col items-center justify-center gap-1 py-2 text-[11px]',
                            !tabItems.some((t) => isActive(pathname, t)) ? 'font-semibold text-foreground' : 'text-muted-foreground'
                        )}
                    >
                        <MoreHorizontal size={20} strokeWidth={1.75} />
                        More
                    </button>
                </div>
            </nav>
        </>
    );
}
