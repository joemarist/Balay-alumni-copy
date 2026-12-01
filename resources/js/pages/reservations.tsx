import { Head, router, usePoll } from '@inertiajs/react';
import {
    Ban,
    CalendarCheck,
    CheckCircle,
    Clock,
    Download,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ReservationDetailsModal } from '@/components/admin-reservations/reservation-details-modal';
import { ReservationFilters } from '@/components/admin-reservations/reservation-filters';
import { ReservationsPagination } from '@/components/admin-reservations/reservations-pagination';
import { ReservationsTable } from '@/components/admin-reservations/reservations-table';
import { StatCard } from '@/components/admin-reservations/stat-card';
import type {
    AdminPayment,
    AdminReservation,
    ManualPaymentValues,
    ReservationFilters as Filters,
    ReservationPaginator,
    ReservationStatus,
    StatusCounts,
} from '@/components/admin-reservations/types';
import { Toast } from '@/components/toast';
import type { ToastData } from '@/components/toast';
import { formatPeso } from '@/lib/guest-booking-utils';

type Props = {
    reservations: ReservationPaginator;
    counts: StatusCounts;
    filters: Filters;
};

const baseUrl = '/admin/reservations';

// First message from the server, or a fallback when there is none
function firstError(errors: Record<string, string>, fallback: string): string {
    return Object.values(errors)[0] ?? fallback;
}

export default function Reservations({
    reservations,
    counts,
    filters,
}: Props) {
    usePoll(10000);

    const [search, setSearch] = useState(filters.search);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [isUpdating, setIsUpdating] = useState(false);
    const [toast, setToast] = useState<ToastData | null>(null);

    // Taken from the page data so the details window refreshes after every change
    const selected =
        reservations.data.find((reservation) => reservation.id === selectedId) ??
        null;

    const dismissToast = useCallback(() => setToast(null), []);


    // Load the list again, empty values are left out of the address
    function applyFilters(next: Partial<Filters>) {
        const merged = {
            status: filters.status,
            date: filters.date,
            search: search.trim(),
            ...next,
        };

        router.get(
            baseUrl,
            Object.fromEntries(Object.entries(merged).filter(([, value]) => value)),
            { preserveState: true, replace: true },
        );
    }

    // Wait until the admin stops typing before searching
    useEffect(() => {
        if (search.trim() === filters.search) {
            return;
        }

        const timer = window.setTimeout(() => applyFilters({}), 400);

        return () => window.clearTimeout(timer);
        // Only the typed text should restart the timer
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    function changeStatus(
        reservation: AdminReservation,
        status: ReservationStatus,
    ) {
        if (!window.confirm(`Change ${reservation.referenceCode} to ${status}?`)) {
            return;
        }

        setIsUpdating(true);

        router.patch(
            `${baseUrl}/${reservation.id}/status`,
            { status },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSelectedId(null);
                    setToast({
                        message: `${reservation.referenceCode} updated to ${status}.`,
                    });
                },
                onError: (errors) =>
                    alert(firstError(errors, 'Could not update the status.')),
                onFinish: () => setIsUpdating(false),
            },
        );
    }

    function saveNote(reservation: AdminReservation, note: string) {
        router.patch(
            `${baseUrl}/${reservation.id}/notes`,
            { staff_notes: note },
            {
                preserveScroll: true,
                onSuccess: () =>
                    setToast({ message: 'Internal note saved successfully.' }),
                onError: (errors) =>
                    alert(firstError(errors, 'Could not save the note.')),
            },
        );
    }

    // Confirms or rejects a payment the guest submitted
    function reviewPayment(
        payment: AdminPayment,
        status: 'Confirmed' | 'Rejected',
        remarks: string,
    ) {
        if (
            status === 'Confirmed' &&
            !window.confirm(`Confirm this payment of ${formatPeso(payment.amount)}?`)
        ) {
            return;
        }

        setIsUpdating(true);

        router.patch(
            `${baseUrl}/payments/${payment.id}/status`,
            { status, admin_remarks: remarks },
            {
                preserveScroll: true,
                onSuccess: () =>
                    setToast({ message: `Payment ${status.toLowerCase()}.` }),
                onError: (errors) =>
                    alert(firstError(errors, 'Could not update the payment.')),
                onFinish: () => setIsUpdating(false),
            },
        );
    }

    // Records a payment the admin received directly, like cash at the venue
    function recordPayment(
        reservation: AdminReservation,
        values: ManualPaymentValues,
        onDone: () => void,
    ) {
        setIsUpdating(true);

        router.post(
            `${baseUrl}/${reservation.id}/payments`,
            {
                payment_method: values.paymentMethod,
                amount: values.amount,
                reference_number: values.referenceNumber,
                remarks: values.remarks,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    onDone();
                    setToast({ message: 'Payment recorded successfully.' });
                },
                onError: (errors) =>
                    alert(firstError(errors, 'Could not record the payment.')),
                onFinish: () => setIsUpdating(false),
            },
        );
    }

    // Downloads every reservation that matches the current filters
    function exportCsv() {
        const params = new URLSearchParams(
            Object.entries(filters).filter(([, value]) => value),
        );

        window.location.href = `${baseUrl}/export?${params.toString()}`;
    }

    function goToPage(url: string | null) {
        if (url) {
            router.get(url, {}, { preserveState: true, preserveScroll: true });
        }
    }


    return (
        <>
            <Head title="Reservations (Admin)" />

            <div className="flex flex-1 flex-col gap-6 bg-white p-4 sm:p-6 dark:bg-neutral-950">
                {/* Page header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="font-serif text-2xl font-bold tracking-tight text-[#3A1A1F] sm:text-3xl dark:text-neutral-100">
                            Reservation Management
                        </h1>
                        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                            Review, approve, and track all venue bookings and event
                            schedules.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={exportCsv}
                        className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 shadow-sm transition-all hover:bg-neutral-50 active:scale-95 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
                    >
                        <Download className="size-4 text-neutral-500 dark:text-neutral-400" />
                        <span>Export CSV</span>
                    </button>
                </div>

                {/* Stat cards */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                    <StatCard
                        icon={CalendarCheck}
                        label="Total Bookings"
                        value={counts.All}
                        hint="All registered"
                        iconClassName="bg-[#F7E3E0] text-[#6B1E28] dark:bg-[#6B1E28]/20 dark:text-[#F7E3E0]"
                    />
                    <StatCard
                        icon={Clock}
                        label="Pending Review"
                        value={counts.Pending}
                        hint="Requires action"
                        iconClassName="bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400"
                        valueClassName="text-amber-600 dark:text-amber-400"
                        hintClassName="text-amber-600/80 dark:text-amber-400/80"
                    />
                    <StatCard
                        icon={CheckCircle}
                        label="Approved"
                        value={counts.Approved}
                        hint="Confirmed & active"
                        iconClassName="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400"
                        valueClassName="text-emerald-600 dark:text-emerald-400"
                    />
                    <StatCard
                        icon={Ban}
                        label="Cancelled / Rejected"
                        value={counts.Cancelled + counts.Rejected}
                        hint="Archived status"
                        iconClassName="bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400"
                    />
                </div>

                {/* Filters and table */}
                <div className="flex flex-col gap-4 rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-sm sm:p-5 dark:border-neutral-800 dark:bg-neutral-900">
                    <ReservationFilters
                        activeStatus={filters.status}
                        counts={counts}
                        search={search}
                        date={filters.date}
                        onStatusChange={(status) => applyFilters({ status })}
                        onSearchChange={setSearch}
                        onDateChange={(date) => applyFilters({ date })}
                    />

                    <ReservationsTable
                        reservations={reservations.data}
                        onView={(reservation) => setSelectedId(reservation.id)}
                        onChangeStatus={changeStatus}
                    />

                    <ReservationsPagination
                        paginator={reservations}
                        onNavigate={goToPage}
                    />
                </div>
            </div>

            {selected && (
                <ReservationDetailsModal
                    key={selected.id}
                    reservation={selected}
                    isUpdating={isUpdating}
                    onClose={() => setSelectedId(null)}
                    onChangeStatus={(status) => changeStatus(selected, status)}
                    onSaveNote={(note) => saveNote(selected, note)}
                    onReviewPayment={reviewPayment}
                    onRecordPayment={(values, onDone) =>
                        recordPayment(selected, values, onDone)
                    }
                />
            )}

            {toast && <Toast toast={toast} onDismiss={dismissToast} />}
        </>
    );
}

Reservations.layout = {
    breadcrumbs: [
        {
            title: 'Reservations',
            href: baseUrl,
        },
    ],
};
