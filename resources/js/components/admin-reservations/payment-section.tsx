import { ExternalLink, Plus } from 'lucide-react';
import { useState } from 'react';
import { formatPeso } from '@/lib/guest-booking-utils';
import { PaymentStatusBadge } from './payment-status-badge';
import type {
    AdminPayment,
    AdminPaymentStatus,
    AdminReservation,
    ManualPaymentValues,
} from './types';

type Props = {
    reservation: AdminReservation;
    isUpdating: boolean;
    onReviewPayment: (
        payment: AdminPayment,
        status: 'Confirmed' | 'Rejected',
        remarks: string,
    ) => void;
    onRecordPayment: (values: ManualPaymentValues, onDone: () => void) => void;
};

const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-800 placeholder:text-neutral-400 focus:border-[#6B1E28] focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200';
const smallButton =
    'rounded-lg px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-50';

const itemStatusStyles: Record<AdminPaymentStatus, string> = {
    Pending:
        'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
    Confirmed:
        'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
    Rejected:
        'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
};

const typeLabels: Record<string, string> = {
    full: 'Full Payment',
    downpayment: 'Downpayment',
    balance: 'Balance',
};

const paymentMethods = ['Cash', 'GCash', 'Bank Transfer'];


// Small number box in the payment summary
function SummaryItem({
    label,
    value,
    valueClassName = 'text-neutral-900 dark:text-neutral-100',
}: {
    label: string;
    value: number;
    valueClassName?: string;
}) {
    return (
        <div>
            <p className="text-[11px] text-neutral-400">{label}</p>
            <p className={`text-sm font-bold ${valueClassName}`}>
                {formatPeso(value)}
            </p>
        </div>
    );
}

// One payment, pending ones can be confirmed or rejected with a reason
function PaymentItem({
    payment,
    isUpdating,
    onReview,
}: {
    payment: AdminPayment;
    isUpdating: boolean;
    onReview: Props['onReviewPayment'];
}) {
    const [isRejecting, setIsRejecting] = useState(false);
    const [reason, setReason] = useState('');

    return (
        <li className="rounded-xl border border-neutral-200/80 bg-white p-3 dark:border-neutral-700 dark:bg-neutral-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    {typeLabels[payment.paymentType] ?? payment.paymentType} ·{' '}
                    {formatPeso(payment.amount)}
                </span>
                <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${itemStatusStyles[payment.status]}`}
                >
                    {payment.status}
                </span>
            </div>

            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                {payment.paymentMethod} · Ref: {payment.referenceNumber}
            </p>

            {payment.remarks && (
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                    Guest remarks: {payment.remarks}
                </p>
            )}

            {payment.adminRemarks && (
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                    Admin remarks: {payment.adminRemarks}
                </p>
            )}

            {payment.reviewerName && (
                <p className="mt-1 text-[11px] text-neutral-400">
                    Reviewed by {payment.reviewerName}
                </p>
            )}

            {payment.proofUrl && (
                <a
                    href={payment.proofUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#6B1E28] hover:underline dark:text-[#F7E3E0]"
                >
                    <ExternalLink className="size-3.5" />
                    View proof
                </a>
            )}

            {payment.status === 'Pending' && !isRejecting && (
                <div className="mt-3 flex gap-2">
                    <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => onReview(payment, 'Confirmed', '')}
                        className={`${smallButton} bg-emerald-600 text-white hover:bg-emerald-700`}
                    >
                        Confirm Payment
                    </button>
                    <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => setIsRejecting(true)}
                        className={`${smallButton} border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900/40 dark:bg-rose-950/40 dark:text-rose-300`}
                    >
                        Reject
                    </button>
                </div>
            )}

            {payment.status === 'Pending' && isRejecting && (
                <div className="mt-3 space-y-2">
                    <textarea
                        rows={2}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Reason for rejecting, the guest will see this"
                        className={inputClass}
                    />
                    <div className="flex gap-2">
                        <button
                            type="button"
                            disabled={isUpdating || reason.trim() === ''}
                            onClick={() => onReview(payment, 'Rejected', reason.trim())}
                            className={`${smallButton} bg-rose-600 text-white hover:bg-rose-700`}
                        >
                            Send Rejection
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsRejecting(false)}
                            className={`${smallButton} border border-neutral-200 text-neutral-600 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800`}
                        >
                            Back
                        </button>
                    </div>
                </div>
            )}
        </li>
    );
}

// Form for a payment the admin received directly, like cash at the venue
function RecordPaymentForm({
    remaining,
    isUpdating,
    onSubmit,
}: {
    remaining: number;
    isUpdating: boolean;
    onSubmit: Props['onRecordPayment'];
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [values, setValues] = useState<ManualPaymentValues>({
        paymentMethod: '',
        amount: '',
        referenceNumber: '',
        remarks: '',
    });

    const amount = Number(values.amount);
    const isValid = values.paymentMethod !== '' && amount > 0 && amount <= remaining;

    function update<K extends keyof ManualPaymentValues>(
        key: K,
        value: ManualPaymentValues[K],
    ) {
        setValues((current) => ({ ...current, [key]: value }));
    }

    function reset() {
        setValues({ paymentMethod: '', amount: '', referenceNumber: '', remarks: '' });
        setIsOpen(false);
    }

    if (!isOpen) {
        return (
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                className={`${smallButton} inline-flex items-center gap-1.5 border border-neutral-200 text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800`}
            >
                <Plus className="size-3.5" />
                Record Payment
            </button>
        );
    }

    return (
        <div className="space-y-2.5 rounded-xl border border-neutral-200/80 bg-white p-3 dark:border-neutral-700 dark:bg-neutral-900">
            <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                Record a payment received directly (confirmed right away)
            </p>

            <div className="grid grid-cols-2 gap-2">
                <select
                    value={values.paymentMethod}
                    onChange={(e) => update('paymentMethod', e.target.value)}
                    className={`${inputClass} ${values.paymentMethod === '' ? 'text-neutral-400' : ''}`}
                >
                    <option value="" disabled>
                        Select method
                    </option>
                    {paymentMethods.map((method) => (
                        <option key={method} value={method} className="text-neutral-700">
                            {method}
                        </option>
                    ))}
                </select>
                <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={values.amount}
                    onChange={(e) => update('amount', e.target.value)}
                    placeholder={`Amount, up to ${formatPeso(remaining)}`}
                    className={inputClass}
                />
            </div>

            <input
                type="text"
                value={values.referenceNumber}
                onChange={(e) => update('referenceNumber', e.target.value)}
                placeholder="Reference number (optional)"
                className={inputClass}
            />
            <input
                type="text"
                value={values.remarks}
                onChange={(e) => update('remarks', e.target.value)}
                placeholder="Remarks (optional)"
                className={inputClass}
            />

            <div className="flex gap-2">
                <button
                    type="button"
                    disabled={!isValid || isUpdating}
                    onClick={() => onSubmit(values, reset)}
                    className={`${smallButton} bg-[#6B1E28] text-white hover:bg-[#5A1821]`}
                >
                    Save Payment
                </button>
                <button
                    type="button"
                    onClick={reset}
                    className={`${smallButton} border border-neutral-200 text-neutral-600 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800`}
                >
                    Cancel
                </button>
            </div>
        </div>
    );
}

export function PaymentSection({
    reservation,
    isUpdating,
    onReviewPayment,
    onRecordPayment,
}: Props) {
    const remaining = Math.max(
        0,
        Math.round((reservation.totalAmount - reservation.confirmedAmount) * 100) / 100,
    );
    const hasPending = reservation.payments.some(
        (payment) => payment.status === 'Pending',
    );
    const isOpenForPayment =
        reservation.status === 'Pending' || reservation.status === 'Approved';

    return (
        <div className="rounded-xl border border-neutral-200/80 bg-neutral-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-800/40">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Payment
                </h3>
                <PaymentStatusBadge status={reservation.paymentStatus} />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <SummaryItem label="Total Rate" value={reservation.totalAmount} />
                <SummaryItem label="Needed to Approve" value={reservation.requiredAmount} />
                <SummaryItem
                    label="Confirmed Paid"
                    value={reservation.confirmedAmount}
                    valueClassName="text-emerald-600 dark:text-emerald-400"
                />
                <SummaryItem
                    label="Remaining"
                    value={remaining}
                    valueClassName="text-[#6B1E28] dark:text-[#F7E3E0]"
                />
            </div>

            <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
                Guest chose to pay by: {reservation.paymentMethod}
            </p>

            <ul className="mt-3 space-y-2.5">
                {reservation.payments.length === 0 && (
                    <li className="rounded-xl border border-dashed border-neutral-300 p-3 text-center text-xs text-neutral-400 dark:border-neutral-700">
                        No payments yet.
                    </li>
                )}

                {reservation.payments.map((payment) => (
                    <PaymentItem
                        key={payment.id}
                        payment={payment}
                        isUpdating={isUpdating}
                        onReview={onReviewPayment}
                    />
                ))}
            </ul>

            {isOpenForPayment && remaining > 0 && !hasPending && (
                <div className="mt-3">
                    <RecordPaymentForm
                        remaining={remaining}
                        isUpdating={isUpdating}
                        onSubmit={onRecordPayment}
                    />
                </div>
            )}
        </div>
    );
}
