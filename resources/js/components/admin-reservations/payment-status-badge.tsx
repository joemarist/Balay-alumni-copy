import { AlertCircle, CheckCircle, Clock, Wallet } from 'lucide-react';
import type { PaymentSummaryStatus } from './types';

const styles: Record<PaymentSummaryStatus, string> = {
    Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
    Pending:
        'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
    'Partially Paid':
        'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
    Unpaid: 'bg-neutral-100 text-neutral-600 border-neutral-200 dark:bg-neutral-800 dark:text-neutral-400 dark:border-neutral-700',
};

const icons = {
    Paid: CheckCircle,
    Pending: Clock,
    'Partially Paid': Wallet,
    Unpaid: AlertCircle,
} as const;

export function PaymentStatusBadge({ status }: { status: PaymentSummaryStatus }) {
    const Icon = icons[status];

    return (
        <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-bold ${styles[status]}`}
        >
            <Icon className="size-3" />
            Payment: {status}
        </span>
    );
}
