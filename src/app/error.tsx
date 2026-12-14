'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import Logo from '@/components/Logo';
import { btn } from '@/components/marketing/base';
import { SITE, mailto } from '@/components/marketing/site';

/** Shown when a page fails to render. The user's figures live in their sheet, so nothing is lost. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <main id="main" className="mk-site mx-auto flex min-h-[70vh] max-w-[1200px] flex-col justify-center px-4 py-20 sm:px-6">
            <Link href="/" aria-label="Zakatfolio home" className="w-fit rounded-md">
                <Logo variant="lockup" size={28} />
            </Link>
            <div className="mt-12 max-w-[60ch]">
                <p className="text-[14px] font-semibold text-muted-foreground">Something went wrong</p>
                <h1 className="mt-3 font-display text-[2.75rem] leading-[1.05] text-foreground sm:text-[3.5rem]">This page didn&rsquo;t load</h1>
                <p className="mt-5 text-[17px] leading-[1.65] text-muted-foreground">
                    It&rsquo;s a problem on our side. Your figures are safe in your own spreadsheet; nothing you saved is lost. Try again, and if it keeps
                    happening, tell us.
                </p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                    <button type="button" onClick={reset} className={btn.primary}>
                        Try again
                    </button>
                    <Link href="/" className={btn.secondary}>
                        Go to the home page
                    </Link>
                </div>
                <p className="mt-8 text-[13px] text-muted-foreground">
                    Email{' '}
                    <a href={mailto(`Page error${error.digest ? ` ${error.digest}` : ''}`)} className="text-foreground underline decoration-brass underline-offset-4">
                        {SITE.email}
                    </a>
                    {error.digest ? ` and mention reference ${error.digest}.` : '.'}
                </p>
            </div>
        </main>
    );
}
