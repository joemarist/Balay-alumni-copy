import { X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { formatPesoShort } from '@/lib/guest-booking-utils';
import { PaymentSection } from './payment-section';
import { StatusBadge } from './status-badge';
import type {
    AdminPayment,
    AdminReservation,
    ManualPaymentValues,
    ReservationStatus,
} from './types';

type Props = {
    reservation: AdminReservation;
    isUpdating: boolean;
    onClose: () => void;
    onChangeStatus: (status: ReservationStatus) => void;
    onSaveNote: (note: string) => void;
    onReviewPayment: (
        payment: AdminPayment,
        status: 'Confirmed' | 'Rejected',
        remarks: string,
    ) => void;
    onRecordPayment: (values: ManualPaymentValues, onDone: () => void) => void;
};

const cardClass =
    'rounded-xl border border-neutral-200/80 bg-neutral-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-800/40';
const cardTitleClass =
    'mb-2 text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400';
const actionButton =
    'rounded-xl px-4 py-2 text-xs font-semibold transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-50';

// Label and value pair used in the detail cards
function DetailItem({
    label,
    children,
    className,
}: {
    label: string;
    children: ReactNode;
    className?: string;
}) {
    return (
        <div className={className}>
            <p className="text-xs text-neutral-400">{label}</p>
            <p className="break-words font-medium text-neutral-900 dark:text-neutral-100">
                {children}
            </p>
        </div>
    );
}

// Buttons shown depend on the current status
function StatusActions({
    reservation,
    isUpdating,
    onChangeStatus,
}: {
    reservation: AdminReservation;
    isUpdating: boolean;
    onChangeStatus: (status: ReservationStatus) => void;
}) {
    const { status, canApprove } = reservation;

    if (status === 'Pending') {
        return (
            <>
                <button
                    type="button"
                    disabled={isUpdating || !canApprove}
                    onClick={() => onChangeStatus('Approved')}
                    title={
                        canApprove
                            ? 'Approve Booking'
                            : 'Required payment must be confirmed before approval'
                    }
                    className={`${actionButton} bg-emerald-600 text-white hover:bg-emerald-700`}
                >
                    Approve Booking
                </button>
                <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() => onChangeStatus('Rejected')}
                    className={`${actionButton} border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900/40 dark:bg-rose-950/40 dark:text-rose-300`}
                >
                    Reject
                </button>
            </>
        );
    }

    if (status === 'Approved') {
        return (
            <>
                <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() => onChangeStatus('Completed')}
                    className={`${actionButton} bg-blue-600 text-white hover:bg-blue-700`}
                >
                    Mark Completed
                </button>
                <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() => onChangeStatus('Cancelled')}
                    className={`${actionButton} border border-neutral-200 bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300`}
                >
                    Cancel Booking
                </button>
            </>
        );
    }

    if (status === 'Rejected' || status === 'Cancelled') {
        return (
            <button
                type="button"
                disabled={isUpdating}
                onClick={() => onChangeStatus('Pending')}
                className={`${actionButton} bg-[#6B1E28] text-white hover:bg-[#5A1821]`}
            >
                Reopen as Pending
            </button>
        );
    }

    return null;
}

export function ReservationDetailsModal({
    reservation,
    isUpdating,
    onClose,
    onChangeStatus,
    onSaveNote,
    onReviewPayment,
    onRecordPayment,
}: Props) {
    const [note, setNote] = useState(reservation.staffNotes);

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in"
            onClick={onClose}
        >
            <div
                className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-neutral-200 pb-4 dark:border-neutral-800">
                    <div>
                        <span className="font-mono text-xs font-bold text-[#6B1E28] dark:text-[#F7E3E0]">
                            {reservation.referenceCode}
                        </span>
                        <h2 className="font-serif text-xl font-bold text-neutral-900 dark:text-neutral-100">
                            Reservation Details
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 dark:hover:bg-neutral-800"
                    >
                        <X className="size-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="mt-4 space-y-5 text-sm">
                    <div className={cardClass}>
                        <h3 className={cardTitleClass}>Guest Information</h3>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <DetailItem label="Full Name">
                                {reservation.guestName}
                            </DetailItem>
                            <DetailItem label="Phone">
                                {reservation.guestPhone}
                            </DetailItem>
                            <DetailItem label="Email Address" className="sm:col-span-2">
                                {reservation.guestEmail}
                            </DetailItem>
                        </div>
                    </div>

                    <div className={cardClass}>
                        <h3 className={cardTitleClass}>Venue & Event Overview</h3>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <DetailItem label="Venue">
                                {reservation.venueName}
                            </DetailItem>
                            <DetailItem label="Event Type">
                                {reservation.eventType}
                            </DetailItem>
                            <DetailItem label="Package">
                                {reservation.packageName || 'Venue-Only Rental'}
                            </DetailItem>
                            <DetailItem label="Expected Guests">
                                {reservation.guestCount} pax
                            </DetailItem>
                            <DetailItem label="Date & Time">
                                {reservation.eventDate} ({reservation.startTime} -{' '}
                                {reservation.endTime})
                            </DetailItem>
                            <DetailItem label="Duration">
                                {reservation.durationHours} hrs
                                {reservation.extensionHours > 0 &&
                                    ` (includes ${reservation.extensionHours} extension hrs)`}
                            </DetailItem>
                            {reservation.selectedAddons.length > 0 && (
                                <DetailItem label="Add-ons" className="sm:col-span-2">
                                    {reservation.selectedAddons
                                        .map(
                                            (addon) =>
                                                `${addon.name} (${formatPesoShort(addon.price)})`,
                                        )
                                        .join(', ')}
                                </DetailItem>
                            )}
                        </div>
                        {reservation.specialRequests && (
                            <p className="mt-3 whitespace-pre-line border-t border-neutral-200 pt-3 text-xs text-neutral-600 dark:border-neutral-700 dark:text-neutral-300">
                                <span className="font-semibold">
                                    Guest Special Requests:
                                </span>{' '}
                                {reservation.specialRequests}
                            </p>
                        )}
                        <div className={`mt-3 rounded-lg border px-3 py-2 text-xs font-semibold ${reservation.venuePrepared ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300' : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300'}`}>
                            {reservation.status !== 'Approved' && reservation.status !== 'Completed'
                                ? 'Venue preparation starts after booking approval'
                                : reservation.venuePrepared
                                    ? '✓ Venue Prepared'
                                    : 'Venue Preparation in Progress'}
                        </div>
                    </div>

                    <PaymentSection
                        reservation={reservation}
                        isUpdating={isUpdating}
                        onReviewPayment={onReviewPayment}
                        onRecordPayment={onRecordPayment}
                    />

                    {/* Internal staff notes */}
                    <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                            Internal Coordination & Staff Notes
                        </label>
                        <textarea
                            rows={3}
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Add notes about sound system, catering requests, or special arrangements..."
                            className="w-full rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-800 placeholder:text-neutral-400 focus:border-[#6B1E28] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
                        />
                        <div className="mt-1.5 flex justify-end">
                            <button
                                type="button"
                                onClick={() => onSaveNote(note)}
                                className="rounded-lg bg-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-300 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
                            >
                                Update Note
                            </button>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="mt-6 border-t border-neutral-200 pt-4 dark:border-neutral-800">
                    {reservation.status === 'Pending' && !reservation.canApprove && (
                        <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                            Approval needs at least PHP{' '}
                            {reservation.requiredAmount.toLocaleString()} confirmed.
                            Confirmed so far: PHP{' '}
                            {reservation.confirmedAmount.toLocaleString()}.
                        </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-neutral-400">
                                Current Status:
                            </span>
                            <StatusBadge status={reservation.status} />
                        </div>

                        <div className="flex items-center gap-2">
                            <StatusActions
                                reservation={reservation}
                                isUpdating={isUpdating}
                                onChangeStatus={onChangeStatus}
                            />
                            <button
                                type="button"
                                onClick={onClose}
                                className="rounded-xl border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
