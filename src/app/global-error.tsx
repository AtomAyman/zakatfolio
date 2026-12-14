'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';
import './globals.css';

/**
 * Last resort, when the root layout itself fails. It replaces the whole
 * document, so it brings its own <html> and <body> and keeps to plain markup.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => {
        Sentry.captureException(error);
    }, [error]);

    return (
        <html lang="en">
            <body className="bg-background font-sans text-foreground antialiased">
                <main className="mx-auto flex min-h-screen max-w-[640px] flex-col justify-center px-6 py-20">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/brand/zakatfolio-lockup.svg" alt="Zakatfolio" width={150} height={32} />
                    <h1 className="mt-12 font-display text-[2.5rem] leading-[1.1]">Zakatfolio didn&rsquo;t load</h1>
                    <p className="mt-4 text-[17px] leading-[1.65] text-muted-foreground">
                        Something went wrong on our side. Your figures are safe in your own spreadsheet. Please try again in a moment.
                    </p>
                    <div className="mt-8 flex gap-3">
                        <button
                            type="button"
                            onClick={reset}
                            className="inline-flex h-11 items-center rounded-lg bg-action px-5 text-[15px] font-semibold text-action-foreground"
                        >
                            Try again
                        </button>
                        {/* A full page load, since the app itself failed */}
                        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                        <a href="/" className="inline-flex h-11 items-center rounded-lg border border-border-strong px-5 text-[15px] font-semibold">
                            Home
                        </a>
                    </div>
                    {error.digest && <p className="mt-8 text-[13px] text-muted-foreground">Reference {error.digest}</p>}
                </main>
            </body>
        </html>
    );
}
