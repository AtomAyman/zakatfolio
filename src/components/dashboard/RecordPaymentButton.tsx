'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import PaymentForm from '@/components/donations/PaymentForm';
import PlanForm from '@/components/donations/PlanForm';
import { cn } from '@/lib/utils';

/**
 * The dashboard's main action (brand v2 §8): "Record a payment" with a menu
 * for one payment or instalments, so instalments stay visible without a
 * second main button.
 */
export default function RecordPaymentButton({ remaining, year, className }: { remaining: number; year: string; className?: string }) {
    const [open, setOpen] = useState(false);
    const [modal, setModal] = useState<'pay' | 'plan' | null>(null);
    const box = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const close = (e: MouseEvent | KeyboardEvent) => {
            if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener('mousedown', close);
        document.addEventListener('keydown', close);
        return () => {
            document.removeEventListener('mousedown', close);
            document.removeEventListener('keydown', close);
        };
    }, [open]);

    const choose = (m: 'pay' | 'plan') => {
        setOpen(false);
        setModal(m);
    };

    return (
        <div ref={box} className={cn('relative inline-flex', className)}>
            <button
                type="button"
                onClick={() => setModal('pay')}
                className="inline-flex h-11 flex-1 items-center justify-center rounded-l-lg bg-action px-5 text-sm font-medium text-action-foreground hover:bg-action/90 transition-colors duration-[var(--duration-fast)]"
            >
                Record a payment
            </button>
            <button
                type="button"
                aria-label="More ways to pay"
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={() => setOpen((o) => !o)}
                className="inline-flex h-11 items-center justify-center rounded-r-lg border-l border-action-foreground/25 bg-action px-3 text-action-foreground hover:bg-action/90 transition-colors duration-[var(--duration-fast)]"
            >
                <ChevronDown size={16} strokeWidth={1.75} />
            </button>
            {open && (
                <div role="menu" className="absolute right-0 top-[calc(100%+8px)] z-20 w-72 rounded-xl border border-border bg-popover p-1.5 shadow-overlay">
                    <button role="menuitem" type="button" onClick={() => choose('pay')} className="block w-full rounded-lg px-3 py-2.5 text-left hover:bg-accent">
                        <span className="block text-[15px] text-foreground">One payment</span>
                        <span className="block text-[13px] text-muted-foreground">Split across one or more recipients</span>
                    </button>
                    <button role="menuitem" type="button" onClick={() => choose('plan')} className="block w-full rounded-lg px-3 py-2.5 text-left hover:bg-accent">
                        <span className="block text-[15px] text-foreground">In instalments</span>
                        <span className="block text-[13px] text-muted-foreground">Weekly, monthly or another schedule</span>
                    </button>
                </div>
            )}
            {modal === 'pay' && (
                <PaymentForm defaults={{ category: 'Zakat', amount: remaining, title: `Pay Zakat for ${year}` }} onClose={() => setModal(null)} />
            )}
            {modal === 'plan' && <PlanForm defaultTotal={remaining} defaultCategory="Zakat" onClose={() => setModal(null)} />}
        </div>
    );
}
