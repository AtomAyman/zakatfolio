import { SITE } from './site';

/**
 * Zakatfolio's official profiles, shown in the site footer. The links come
 * from SITE.sameAs, which also feeds the structured data, so add or change
 * a profile there. Icons are the networks' marks from Simple Icons (CC0),
 * drawn in the text colour.
 */
const NETWORKS: { match: string; label: string; path: string }[] = [
    {
        match: 'linkedin.com',
        label: 'LinkedIn',
        path: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
    },
    {
        match: 'instagram.com',
        label: 'Instagram',
        path: 'M12 2.163c3.204 0 3.584.012 4.85.07 1.17.054 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.058 1.266.07 1.646.07 4.85s-.012 3.584-.07 4.85c-.054 1.17-.249 1.805-.413 2.227-.217.562-.477.96-.896 1.382-.42.419-.819.679-1.382.896-.422.164-1.057.36-2.227.413-1.266.058-1.646.07-4.85.07s-3.584-.012-4.85-.07c-1.17-.054-1.805-.249-2.227-.413a3.71 3.71 0 0 1-1.381-.896 3.71 3.71 0 0 1-.896-1.382c-.164-.422-.36-1.057-.413-2.227-.058-1.266-.07-1.646-.07-4.85s.012-3.584.07-4.85c.054-1.17.249-1.805.413-2.227.217-.562.477-.96.896-1.381.42-.419.819-.679 1.381-.896.422-.166 1.057-.361 2.227-.415 1.266-.058 1.646-.07 4.85-.07M12 0C8.741 0 8.333.014 7.053.072 5.775.131 4.902.333 4.14.63a5.88 5.88 0 0 0-2.126 1.384A5.88 5.88 0 0 0 .63 4.14C.333 4.902.131 5.775.072 7.053.014 8.333 0 8.741 0 12s.014 3.668.072 4.948c.059 1.277.261 2.15.558 2.913a5.88 5.88 0 0 0 1.384 2.126A5.88 5.88 0 0 0 4.14 23.37c.763.297 1.636.499 2.913.558C8.333 23.986 8.741 24 12 24s3.668-.014 4.948-.072c1.277-.059 2.15-.261 2.913-.558a5.88 5.88 0 0 0 2.126-1.384 5.88 5.88 0 0 0 1.384-2.126c.297-.763.499-1.636.558-2.913.058-1.28.072-1.689.072-4.948s-.014-3.667-.072-4.947c-.059-1.277-.261-2.151-.558-2.913a5.88 5.88 0 0 0-1.384-2.126A5.88 5.88 0 0 0 19.86.63c-.763-.297-1.636-.499-2.913-.558C15.667.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z',
    },
    {
        match: 'x.com',
        label: 'X',
        path: 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932 6.064-6.933zm-1.291 19.49h2.039L6.486 3.24H4.298L17.61 20.643z',
    },
];

export function SocialLinks({ className = '' }: { className?: string }) {
    const links = SITE.sameAs
        .map((href) => ({ href, net: NETWORKS.find((n) => new URL(href).hostname.endsWith(n.match)) }))
        .filter((l): l is { href: string; net: (typeof NETWORKS)[number] } => !!l.net);
    if (!links.length) return null;
    return (
        <ul className={`flex items-center gap-1 ${className}`} aria-label="Zakatfolio on social media">
            {links.map(({ href, net }) => (
                <li key={href}>
                    <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer me"
                        aria-label={`Zakatfolio on ${net.label}`}
                        className="inline-flex size-10 items-center justify-center rounded-md text-muted-foreground transition-colors duration-[120ms] hover:text-primary focus-visible:outline-2 focus-visible:outline-ring"
                    >
                        <svg viewBox="0 0 24 24" width={18} height={18} fill="currentColor" aria-hidden="true">
                            <path d={net.path} />
                        </svg>
                    </a>
                </li>
            ))}
        </ul>
    );
}
