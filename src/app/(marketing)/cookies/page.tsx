import type { Metadata } from 'next';
import { BRAND } from '@/lib/brand';
import { A, DocPage, type DocSection } from '@/components/marketing/DocPage';
import { COOKIE_NOTICE_KEY, SITE, mailto } from '@/components/marketing/site';

export const metadata: Metadata = {
    title: 'Cookie policy',
    description: `The cookies and browser storage ${BRAND.name} uses: only what is needed to sign you in and remember your settings. Visits are counted without cookies, and there is no advertising or tracking.`,
    alternates: { canonical: '/cookies' },
};

type Row = { name: string; purpose: string; kind: string; lasts: string };

const COOKIES: Row[] = [
    {
        name: 'next-auth.session-token',
        purpose: 'Keeps you signed in. Holds your encrypted session, including the token that lets the app reach your spreadsheet.',
        kind: 'Essential',
        lasts: '30 days, or until you sign out',
    },
    {
        name: 'next-auth.csrf-token',
        purpose: 'Protects sign-in from cross-site request forgery.',
        kind: 'Essential',
        lasts: 'Until you close the browser',
    },
    {
        name: 'next-auth.callback-url',
        purpose: 'Remembers which page to return to after you sign in.',
        kind: 'Essential',
        lasts: 'Until you close the browser',
    },
];

const STORAGE: Row[] = [
    { name: 'theme', purpose: 'Your light or dark theme choice.', kind: 'Setting', lasts: 'Until you clear it' },
    {
        name: 'nextauth.message',
        purpose: 'Lets your open tabs tell each other when you sign in or out, so they stay in step. Holds no personal information.',
        kind: 'Essential',
        lasts: 'Until you clear it',
    },
    { name: COOKIE_NOTICE_KEY, purpose: 'Remembers that you have seen the cookie notice.', kind: 'Setting', lasts: 'Until you clear it' },
    { name: 'zf.landing.chartView', purpose: 'The chart view you last chose on the home page.', kind: 'Setting', lasts: 'Until you clear it' },
    {
        name: 'zf:…',
        purpose: 'Small yes/no confirmations in the app, for example that you have reviewed a step. Never your figures.',
        kind: 'Setting',
        lasts: 'Until you clear it',
    },
];

function Table({ rows, caption }: { rows: Row[]; caption: string }) {
    return (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[600px] text-[14px]">
                <caption className="sr-only">{caption}</caption>
                <thead>
                    <tr className="border-b border-border text-left text-[12.5px] text-muted-foreground">
                        <th scope="col" className="px-4 py-2.5 font-medium">Name</th>
                        <th scope="col" className="px-4 py-2.5 font-medium">What it does</th>
                        <th scope="col" className="px-4 py-2.5 font-medium">Type</th>
                        <th scope="col" className="px-4 py-2.5 font-medium">How long</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r) => (
                        <tr key={r.name} className="border-b border-border last:border-b-0 align-top">
                            <th scope="row" className="w-[30%] break-all px-4 py-3 text-left font-mono text-[12.5px] font-medium text-foreground">{r.name}</th>
                            <td className="px-4 py-3 text-foreground">{r.purpose}</td>
                            <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{r.kind}</td>
                            <td className="min-w-[150px] px-4 py-3 text-muted-foreground">{r.lasts}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

const SECTIONS: DocSection[] = [
    {
        h: 'The short version',
        body: (
            <p>
                {BRAND.name} uses only the cookies it needs to sign you in, plus a few settings kept in your browser. There are no
                advertising or tracking cookies, our visit counts use no cookies at all, and nothing is shared with advertisers. Because these are all essential or remember choices you made,
                we don&rsquo;t need to ask for consent, but we still want you to know what they are.
            </p>
        ),
    },
    {
        h: 'Cookies we set',
        body: (
            <>
                <p>
                    The session cookie is set when you sign in; the other two are set as soon as a page checks whether you are signed in. None of them tracks you. On the live site their names start with <code className="rounded bg-muted px-1 py-0.5 text-[0.9em]">__Secure-</code>{' '}
                    or <code className="rounded bg-muted px-1 py-0.5 text-[0.9em]">__Host-</code>, which tells your browser to send them only over a
                    secure connection.
                </p>
                <Table rows={COOKIES} caption="Cookies Zakatfolio sets" />
            </>
        ),
    },
    {
        h: 'Settings kept in your browser',
        body: (
            <>
                <p>These are stored in your browser&rsquo;s local storage, not sent to us, and never contain your financial figures.</p>
                <Table rows={STORAGE} caption="Settings Zakatfolio keeps in your browser" />
            </>
        ),
    },
    {
        h: 'Counting visits, without cookies',
        body: (
            <>
                <p>
                    To see which pages help people, we count visits to our public pages with Vercel Web Analytics. It sets no cookies and stores
                    nothing in your browser, so there is nothing to accept or decline.
                </p>
                <p>
                    It receives the page address (without anything after the &ldquo;?&rdquo;), the referring site, and your browser, operating
                    system, device type and country. Vercel tells a visit apart by a hash of the request that it discards after 24 hours, so it
                    can&rsquo;t follow you from day to day or across other sites. Pages in the signed-in app are never counted, and if your browser
                    sends Global Privacy Control, nothing is counted at all.
                </p>
            </>
        ),
    },
    {
        h: 'Google',
        body: (
            <p>
                When you sign in, or choose a shared spreadsheet with Google&rsquo;s file picker, you use Google&rsquo;s own pages, which set
                Google&rsquo;s cookies under Google&rsquo;s{' '}
                <A href="https://policies.google.com/technologies/cookies">cookie policy</A>. We can&rsquo;t read those cookies.
            </p>
        ),
    },
    {
        h: 'Managing cookies',
        body: (
            <p>
                You can delete cookies and site data in your browser&rsquo;s settings at any time. If you block the essential cookies, you can still use
                the try-it calculator, but you won&rsquo;t be able to sign in.
            </p>
        ),
    },
    {
        h: 'Questions',
        body: (
            <p>
                Email <A href={mailto('Cookie question')}>{SITE.email}</A>. If we ever add a cookie that isn&rsquo;t essential, we will update this
                page and ask for your consent first.
            </p>
        ),
    },
];

export default function CookiesPage() {
    return (
        <DocPage
            eyebrow="Cookie policy"
            title={
                <>
                    Only what&rsquo;s needed, nothing that tracks.
                </>
            }
            updated={SITE.legalUpdated}
            sections={SECTIONS}
        />
    );
}
