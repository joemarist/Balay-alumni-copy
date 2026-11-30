import type { ReactNode } from 'react';
import { formatPeso } from '@/lib/guest-booking-utils';

type PriceRowProps = {
    label: ReactNode;
    amount: number;
    className?: string;
};

// One line in the price breakdown, className lets each row set its own spacing
export function PriceRow({
    label,
    amount,
    className = 'flex justify-between text-sm text-neutral-600',
}: PriceRowProps) {
    return (
        <div className={className}>
            <span>{label}</span>
            <span>{formatPeso(amount)}</span>
        </div>
    );
}
