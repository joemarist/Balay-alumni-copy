import { Ban, Calendar, CheckCircle, Eye, XCircle } from 'lucide-react';
import { formatPeso } from '@/lib/guest-booking-utils';
import { PaymentStatusBadge } from './payment-status-badge';
import { StatusBadge } from './status-badge';
import type { AdminReservation, ReservationStatus } from './types';

type Props = {
    reservations: AdminReservation[];
    onView: (reservation: AdminReservation) => void;
    onChangeStatus: (
        reservation: AdminReservation,
        status: ReservationStatus,
    ) => void;
};

const iconButton = 'rounded-lg p-1.5 transition-colors';

export function ReservationsTable({
    reservations,
    onView,
    onChangeStatus,
}: Props) {
    return (
        <div className="overflow-x-auto rounded-xl border border-neutral-200/80 dark:border-neutral-800">
            <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="bg-neutral-50 font-semibold uppercase tracking-wider text-neutral-500 dark:bg-neutral-800/60 dark:text-neutral-400">
                    <tr>
                        <th className="px-4 py-3.5">Booking</th>
                        <th className="px-4 py-3.5">Guest</th>
                        <th className="px-4 py-3.5">Venue & Event</th>
                        <th className="px-4 py-3.5">Schedule</th>
                        <th className="px-4 py-3.5">Guests</th>
                        <th className="px-4 py-3.5">Amount</th>
                        <th className="px-4 py-3.5">Status</th>
                        <th className="px-4 py-3.5 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200/70 bg-white dark:divide-neutral-800 dark:bg-neutral-900">
                    {reservations.length === 0 ? (
                        <tr>
                            <td
                                colSpan={8}
                                className="py-12 text-center text-neutral-400 dark:text-neutral-500"
                            >
                                <Calendar className="mx-auto mb-2 size-8 text-neutral-300 dark:text-neutral-600" />
                                <p className="font-medium">
                                    No reservations match the filter criteria.
                                </p>
                            </td>
                        </tr>
                    ) : (
                        reservations.map((res) => (
                            <tr
                                key={res.id}
                                className="transition-colors hover:bg-neutral-50/80 dark:hover:bg-neutral-800/40"
                            >
                                <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#6B1E28] dark:text-[#F7E3E0]">
                                    {res.referenceCode}
                                </td>
                                <td className="px-4 py-3.5">
                                    <div className="flex items-center gap-2.5">
                                        <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#F7E3E0] font-serif text-xs font-bold uppercase text-[#6B1E28] dark:bg-[#6B1E28]/40 dark:text-[#F7E3E0]">
                                            {res.guestName.charAt(0)}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="truncate font-semibold text-neutral-900 dark:text-neutral-100">
                                                {res.guestName}
                                            </p>
                                            <p className="truncate text-[11px] text-neutral-500 dark:text-neutral-400">
                                                {res.guestPhone}
                                            </p>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-4 py-3.5">
                                    <p className="font-medium text-neutral-900 dark:text-neutral-200">
                                        {res.venueName}
                                    </p>
                                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                                        {res.eventType}
                                    </p>
                                </td>
                                <td className="px-4 py-3.5">
                                    <p className="font-medium text-neutral-900 dark:text-neutral-200">
                                        {res.eventDate}
                                    </p>
                                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                                        {res.startTime} - {res.endTime}
                                    </p>
                                </td>
                                <td className="px-4 py-3.5 font-medium text-neutral-700 dark:text-neutral-300">
                                    {res.guestCount} pax
                                </td>
                                <td className="px-4 py-3.5">
                                    <div className="flex flex-col items-start gap-1.5">
                                        <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                                            {formatPeso(res.totalAmount)}
                                        </span>
                                        <PaymentStatusBadge status={res.paymentStatus} />
                                    </div>
                                </td>
                                <td className="px-4 py-3.5">
                                    <StatusBadge status={res.status} />
                                </td>
                                <td className="px-4 py-3.5 text-right">
                                    <div className="flex items-center justify-end gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => onView(res)}
                                            className={`${iconButton} text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-200`}
                                            title="View Details"
                                        >
                                            <Eye className="size-4" />
                                        </button>

                                        {res.status === 'Pending' && (
                                            <>
                                                <button
                                                    type="button"
                                                    disabled={!res.canApprove}
                                                    onClick={() =>
                                                        onChangeStatus(res, 'Approved')
                                                    }
                                                    className={`${iconButton} ${
                                                        res.canApprove
                                                            ? 'text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50'
                                                            : 'cursor-not-allowed text-neutral-300 dark:text-neutral-700'
                                                    }`}
                                                    title={
                                                        res.canApprove
                                                            ? 'Approve Reservation'
                                                            : 'Required payment must be confirmed before approval'
                                                    }
                                                >
                                                    <CheckCircle className="size-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onChangeStatus(res, 'Rejected')
                                                    }
                                                    className={`${iconButton} text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50`}
                                                    title="Reject Reservation"
                                                >
                                                    <XCircle className="size-4" />
                                                </button>
                                            </>
                                        )}

                                        {res.status === 'Approved' && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onChangeStatus(res, 'Cancelled')
                                                }
                                                className={`${iconButton} text-neutral-500 hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-800`}
                                                title="Cancel Booking"
                                            >
                                                <Ban className="size-4" />
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}
