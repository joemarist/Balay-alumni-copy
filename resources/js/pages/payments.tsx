import { Head, usePage } from '@inertiajs/react';
import { router } from '@inertiajs/react';
import {
    CreditCard,
    CheckCircle,
    Clock,
    AlertCircle,
    Upload,
    Download,
    Search,
    X,
    Check,
    Eye,
    Receipt,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { payments } from '@/routes';

interface ReservationPayment {
    id: number;
    reservation_id: number;
    payment_type: 'downpayment' | 'full' | 'balance';
    amount: string | number;
    payment_method: 'GCash' | 'Bank Transfer' | 'Cash';
    reference_number: string;
    proof_path: string | null;
    status: 'pending' | 'confirmed' | 'rejected';
    admin_remarks: string | null;
    submitted_at: string | null;
    reviewed_at: string | null;
    reviewer?: {
        id: number;
        name: string;
    } | null;
}

interface PaymentRecord {
    id: string;
    paymentId: number;
    reservationId: number;
    bookingRef: string;
    customer: string;
    email: string;
    description: string;
    date: string;
    method: 'GCash' | 'Bank Transfer' | 'Cash';
    amount: number;
    reservationTotal: number;
    status: 'Confirmed' | 'Pending' | 'Rejected';
    reservationStatus?: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled' | 'Completed';
    paymentType: 'downpayment' | 'full' | 'balance';
    proofImage?: string;
    remarks?: string;
}

type PaymentReservation = {
    id: number;
    event_type: string;
    event_date: string;
    total_amount: string | number;

    allow_partial_payment: boolean;
    downpayment_percentage: number | null;

    status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'completed';

    payments: ReservationPayment[];

    user?: {
        id: number;
        name: string;
        email: string;
    };

    venue?: {
        id: number;
        name: string;
    };
};

function formatReservationStatus(
    status: PaymentReservation['status'],
): PaymentRecord['reservationStatus'] {
    return status.charAt(0).toUpperCase() +
        status.slice(1) as PaymentRecord['reservationStatus'];
}



    export default function Payments() {
    const { auth, flash, reservations = [] } = usePage<{
        auth: {
            user: {
                name: string;
                email: string;
                roles?: string[];
            };
        };
        flash?: {
            success?: string;
            error?: string;
        };
        reservations?: PaymentReservation[];
    }>().props;

    useEffect(() => {
        if (flash?.success) {
            toast.success(flash.success);
        }

        if (flash?.error) {
            toast.error(flash.error);
        }
    }, [flash]);

    const userRoles = auth?.user?.roles ?? [];

        const isStaffOrAdmin = ['admin', 'staff', 'superadmin'].some((role) =>
            userRoles.includes(role),
        );

        const customerBookingReservations = reservations;
        const customerReservations: PaymentRecord[] = reservations.flatMap(
            (reservation: PaymentReservation) =>
                (reservation.payments ?? []).map((payment) => ({
                    id: `TXN-${payment.id}`,
                    paymentId: payment.id,
                    reservationId: reservation.id,

                    bookingRef: `B-${reservation.id}`,
                    customer:
                        reservation.user?.name ??
                        auth?.user?.name ??
                        'Customer User',
                    email:
                        reservation.user?.email ??
                        auth?.user?.email ??
                        'customer@example.com',

                    description: `${reservation.venue?.name ?? 'Venue'} — ${reservation.event_type} (${payment.payment_type})`,
                    date: payment.submitted_at ?? reservation.event_date,

                    method: payment.payment_method,
                    amount: Number(payment.amount ?? 0),
                    reservationTotal: Number(reservation.total_amount ?? 0),

                    status:
                        payment.status === 'confirmed'
                            ? 'Confirmed'
                            : payment.status === 'rejected'
                            ? 'Rejected'
                            : 'Pending',

                    reservationStatus: formatReservationStatus(reservation.status),
                    paymentType: payment.payment_type,

                    // Individual payment proof URL will be added after
                    // we implement the payment-specific proof endpoint.
                    proofImage: payment.proof_path
                    ? `/reservation-payments/${payment.id}/proof`
                    : undefined,

                    remarks:
                        payment.admin_remarks ??
                        'No review remarks yet.',
                })),
        );


        const [viewMode, setViewMode] = useState<'admin' | 'user'>(
            isStaffOrAdmin ? 'admin' : 'user',
        );

        const [showOutstandingBreakdown, setShowOutstandingBreakdown] = useState(false);
        const [showAllCustomerBookings, setShowAllCustomerBookings] = useState(false);

        const [paymentsList, setPaymentsList] =
            useState<PaymentRecord[]>(customerReservations);
        useEffect(() => {
            setPaymentsList(customerReservations);
        }, [reservations]);
        const [searchQuery, setSearchQuery] = useState('');
        const [statusFilter, setStatusFilter] = useState<
            'All' | 'Confirmed' | 'Pending' | 'Rejected'>('All');
        const [methodFilter, setMethodFilter] = useState<'All' | 'GCash' | 'Bank Transfer' | 'Cash'>('All');

        // Modals
        const [showUploadModal, setShowUploadModal] = useState(false);
        const [viewProofModal, setViewProofModal] = useState<PaymentRecord | null>(null);

        // Upload form state
        const eligibleReservations = customerBookingReservations.filter(
            (reservation: PaymentReservation) => {
                const confirmedAmount = (reservation.payments ?? [])
                    .filter((payment) => payment.status === 'confirmed')
                    .reduce(
                        (sum, payment) => sum + Number(payment.amount),
                        0,
                    );

                const hasPendingPayment = (reservation.payments ?? []).some(
                    (payment) => payment.status === 'pending',
                );

                const totalAmount = Number(reservation.total_amount ?? 0);

                return (
                    reservation.status !== 'rejected' &&
                    reservation.status !== 'cancelled' &&
                    !hasPendingPayment &&
                    confirmedAmount < totalAmount
                );
            },
        );
        // Customer reservations that still have an outstanding balance
        const customerPaymentReservations = customerBookingReservations
            .map((reservation) => {
                const confirmedAmount = (reservation.payments ?? [])
                    .filter((payment) => payment.status === 'confirmed')
                    .reduce((sum, payment) => sum + Number(payment.amount), 0);

                const pendingAmount = (reservation.payments ?? [])
                    .filter((payment) => payment.status === 'pending')
                    .reduce((sum, payment) => sum + Number(payment.amount), 0);

                const hasPendingPayment = pendingAmount > 0;

                const totalAmount = Number(reservation.total_amount ?? 0);
                const remainingBalance = Math.max(0, totalAmount - confirmedAmount);

                return {
                    ...reservation,
                    confirmedAmount,
                    pendingAmount,
                    remainingBalance,
                    hasPendingPayment,
                    canSubmitProof:
                        reservation.status !== 'rejected' &&
                        reservation.status !== 'cancelled' &&
                        !hasPendingPayment &&
                        remainingBalance > 0,
                };
            })
            .filter(
                (reservation) =>
                    reservation.status !== 'rejected' &&
                    reservation.status !== 'cancelled' &&
                    reservation.remainingBalance > 0,
            );



        const visibleCustomerPaymentReservations = showAllCustomerBookings
            ? customerPaymentReservations
            : customerPaymentReservations.slice(0, 3);
        const firstReservation = eligibleReservations[0];

        const [uploadForm, setUploadForm] = useState({
            bookingRef: firstReservation ? `B-${firstReservation.id}` : '',
            paymentOption: firstReservation?.allow_partial_payment
                ? 'downpayment' as 'downpayment' | 'full' | 'balance'
                : 'full' as 'downpayment' | 'full' | 'balance',
            method: 'GCash' as 'GCash' | 'Bank Transfer' | 'Cash',
            referenceNumber: '',
            remarks: '',
            proofFile: null as File | null,
        });

        const selectedUploadReservation = eligibleReservations.find(
            (reservation) => `B-${reservation.id}` === uploadForm.bookingRef,
        );

        const confirmedAmount = (selectedUploadReservation?.payments ?? [])
            .filter((payment) => payment.status === 'confirmed')
            .reduce((sum, payment) => sum + Number(payment.amount), 0);

        const remainingAmount = Math.max(
            0,
            Number(selectedUploadReservation?.total_amount ?? 0) - confirmedAmount,
        );

        const calculatedPaymentAmount = selectedUploadReservation
            ? uploadForm.paymentOption === 'balance'
                ? remainingAmount
                : uploadForm.paymentOption === 'downpayment'
                ? Math.round(
                    Number(selectedUploadReservation.total_amount) *
                        Number(selectedUploadReservation.downpayment_percentage ?? 0) /
                        100,
                )
                : Number(selectedUploadReservation.total_amount)
            : 0;
        const [toastMessage, setToastMessage] = useState<string | null>(null);

        const showToast = (msg: string) => {
            setToastMessage(msg);
            setTimeout(() => setToastMessage(null), 3500);
        };

        // Metrics
        const stats = useMemo(() => {
            const confirmed = paymentsList.filter((p) => p.status === 'Confirmed');
            const pending = paymentsList.filter((p) => p.status === 'Pending');
            const totalPaid = confirmed.reduce((acc, p) => acc + p.amount, 0);
            const totalPending = pending.reduce((acc, p) => acc + p.amount, 0);
            const count = paymentsList.length;

            return { totalPaid, totalPending, count, pendingCount: pending.length };
        }, [paymentsList]);

        // Admin Outstanding Balances
        const outstandingReservations = useMemo(() => {
            return reservations
                .map((reservation) => {
                    const confirmedAmount = (reservation.payments ?? [])
                        .filter((payment) => payment.status === 'confirmed')
                        .reduce(
                            (sum, payment) => sum + Number(payment.amount),
                            0,
                        );

                    const pendingAmount = (reservation.payments ?? [])
                        .filter((payment) => payment.status === 'pending')
                        .reduce(
                            (sum, payment) => sum + Number(payment.amount),
                            0,
                        );

                    const totalAmount = Number(reservation.total_amount ?? 0);

                    const remainingBalance = Math.max(
                        0,
                        totalAmount - confirmedAmount,
                    );

                    return {
                        ...reservation,
                        confirmedAmount,
                        pendingAmount,
                        remainingBalance,
                    };
                })
                .filter(
                    (reservation) =>
                        reservation.status !== 'rejected' &&
                        reservation.status !== 'cancelled' &&
                        reservation.remainingBalance > 0,
                );
        }, [reservations]);

        const outstandingStats = useMemo(() => {
            const totalOutstanding = outstandingReservations.reduce(
                (sum, reservation) => sum + reservation.remainingBalance,
                0,
            );

            const totalPending = outstandingReservations.reduce(
                (sum, reservation) => sum + reservation.pendingAmount,
                0,
            );

            return {
                count: outstandingReservations.length,
                totalOutstanding,
                totalPending,
            };
        }, [outstandingReservations]);

        // Filtered payments
        const filteredPayments = useMemo(() => {
            return paymentsList.filter((p) => {
                const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
                const matchesMethod = methodFilter === 'All' || p.method === methodFilter;
                const query = searchQuery.toLowerCase();
                const matchesQuery =
                    !query ||
                    p.id.toLowerCase().includes(query) ||
                    p.bookingRef.toLowerCase().includes(query) ||
                    p.customer.toLowerCase().includes(query) ||
                    p.description.toLowerCase().includes(query);

                return matchesStatus && matchesMethod && matchesQuery;
            });
        }, [paymentsList, statusFilter, methodFilter, searchQuery]);

        // Admin verify action
        const handleVerify = (
            payment: PaymentRecord,
            newStatus: 'Confirmed' | 'Rejected',
        ) => {
            if (newStatus === 'Confirmed' && !payment.proofImage) {
                showToast(
                    'This payment cannot be confirmed because no transaction proof was submitted.',
                );
                return;
            }

            router.patch(
                `/admin/reservation-payments/${payment.paymentId}/status`,
                {
                    payment_status:
                        newStatus === 'Confirmed'
                            ? 'confirmed'
                            : 'rejected',
                },
                {
                    preserveScroll: true,
                    onSuccess: () => {
                        setPaymentsList((prev) =>
                            prev.map((p) =>
                                p.paymentId === payment.paymentId
                                    ? { ...p, status: newStatus }
                                    : p,
                            ),
                        );

                        if (viewProofModal?.paymentId === payment.paymentId) {
                            setViewProofModal((prev) =>
                                prev ? { ...prev, status: newStatus } : null,
                            );
                        }

                        showToast(
                            `Payment ${payment.id} marked as ${newStatus}.`,
                        );
                    },
                },
            );
        };

        // Submit proof of payment (User action)
        const handleSubmitProof = (e: React.FormEvent) => {
            e.preventDefault();

            const selectedReservation = eligibleReservations.find(
                (reservation) => `B-${reservation.id}` === uploadForm.bookingRef,
            );

            if (!selectedReservation) {
                showToast('Please select a reservation.');
                return;
            }

            if (!uploadForm.proofFile) {
                showToast('Please select your payment proof.');
                return;
            }
            const formData = new FormData();

            formData.append('payment_option', uploadForm.paymentOption);
            formData.append('payment_method', uploadForm.method);
            formData.append('payment_reference', uploadForm.referenceNumber);
            formData.append('payment_proof', uploadForm.proofFile);

            if (uploadForm.remarks) {
                formData.append('payment_remarks', uploadForm.remarks);
            }

            router.post(
                `/reservations/${selectedReservation.id}/payment-proof`,
                formData,
                {
                    forceFormData: true,
                    preserveScroll: true,

                    onSuccess: () => {
                        setShowUploadModal(false);

                        setUploadForm({
                            bookingRef: '',
                            paymentOption: 'full',
                            method: 'GCash',
                            referenceNumber: '',
                            remarks: '',
                            proofFile: null,
                        });

                        showToast(
                            'Payment proof submitted successfully! Please wait for verification.',
                        );
                    },
                },
            );
        };

        const handleExportCSV = () => {
            const headers = ['Transaction ID,Booking Ref,Customer,Email,Description,Date,Method,Amount,Status\n'];
            const rows = filteredPayments.map(
                (p) =>
                    `"${p.id}","${p.bookingRef}","${p.customer}","${p.email}","${p.description}","${p.date}","${p.method}",${p.amount},"${p.status}"\n`,
            );
            const blob = new Blob([headers.concat(rows).join('')], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `balay_payments_${new Date().toISOString().split('T')[0]}.csv`;
            a.click();
            window.URL.revokeObjectURL(url);
            showToast('Exported payment history to CSV.');
        };

        const getStatusBadge = (status: PaymentRecord['status']) => {
            switch (status) {
                case 'Confirmed':
                    return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800';
                case 'Pending':
                    return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800';
                case 'Rejected':
                    return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800';
            }
        };

        const getReservationStatusBadge = (
            status: PaymentRecord['reservationStatus'],
        ) => {
            switch (status) {
                case 'Approved':
                    return 'bg-emerald-50 text-emerald-700 border-emerald-200';

                case 'Pending':
                    return 'bg-amber-50 text-amber-700 border-amber-200';

                case 'Rejected':
                    return 'bg-rose-50 text-rose-700 border-rose-200';

                case 'Cancelled':
                    return 'bg-neutral-100 text-neutral-600 border-neutral-200';

                case 'Completed':
                    return 'bg-blue-50 text-blue-700 border-blue-200';

                default:
                    return 'bg-neutral-100 text-neutral-600 border-neutral-200';
            }
        };

        return (
            <>
                <Head title="Payments (Admin & Users)" />

                <div className="flex flex-1 flex-col gap-6 bg-white p-4 sm:p-6 dark:bg-neutral-950">
                    {/* Toast feedback */}
                    {toastMessage && (
                        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-[#6B1E28] px-4 py-3 text-sm font-medium text-white shadow-xl animate-in fade-in slide-in-from-bottom-5 dark:bg-[#881337]">
                            <Check className="size-4 shrink-0 text-white" />
                            <span>{toastMessage}</span>
                        </div>
                    )}

                    {/* Header with Perspective Switcher for Admins */}
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h1 className="font-serif text-2xl font-bold tracking-tight text-[#3A1A1F] sm:text-3xl dark:text-neutral-100">
                                {viewMode === 'admin' ? 'Payment Ledger & Verification' : 'My Payments & Transactions'}
                            </h1>
                            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                                {viewMode === 'admin'
                                    ? 'Verify customer proof of payments, monitor revenue, and track cashflow.'
                                    : 'Manage venue reservation payments, upload receipts, and check verification status.'}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            {/* Perspective Toggle (Only visible to admin/staff or for preview) */}
                            {isStaffOrAdmin && (
                                <div className="inline-flex rounded-xl border border-neutral-200 bg-neutral-100 p-1 dark:border-neutral-800 dark:bg-neutral-900">
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('admin')}
                                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${viewMode === 'admin'
                                            ? 'bg-white text-neutral-900 shadow-sm dark:bg-neutral-800 dark:text-neutral-100'
                                            : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400'
                                            }`}
                                    >
                                        Admin View
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('user')}
                                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${viewMode === 'user'
                                            ? 'bg-white text-neutral-900 shadow-sm dark:bg-neutral-800 dark:text-neutral-100'
                                            : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400'
                                            }`}
                                    >
                                        Customer View
                                    </button>
                                </div>
                            )}

                            {viewMode === 'user' ? (
                                <button
                                    type="button"
                                    onClick={() => setShowUploadModal(true)}
                                    className="inline-flex items-center gap-2 rounded-xl bg-[#6B1E28] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#581821] active:scale-95 dark:bg-[#881337] dark:hover:bg-[#70102e]"
                                >
                                    <Upload className="size-4" />
                                    <span>Upload Proof</span>
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleExportCSV}
                                    className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 shadow-sm transition-all hover:bg-neutral-50 active:scale-95 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
                                >
                                    <Download className="size-4 text-neutral-500 dark:text-neutral-400" />
                                    <span>Export Ledger</span>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* KPI Stat Cards */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="flex items-center gap-3.5 rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                                <CheckCircle className="size-5" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                                    {viewMode === 'admin' ? 'Total Confirmed Revenue' : 'Total Confirmed Payments'}
                                </p>
                                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                                    ₱{stats.totalPaid.toLocaleString()}
                                </p>
                                <p className="text-xs text-neutral-400">Cleared & deposited</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3.5 rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
                                <Clock className="size-5" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                                    Pending Verification
                                </p>
                                <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                                    ₱{stats.totalPending.toLocaleString()}
                                </p>
                                <p className="text-xs text-amber-600/80 dark:text-amber-400/80">
                                    {stats.pendingCount} transaction{stats.pendingCount !== 1 ? 's' : ''} awaiting review
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3.5 rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#F7E3E0] text-[#6B1E28] dark:bg-[#6B1E28]/20 dark:text-[#F7E3E0]">
                                <CreditCard className="size-5" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                                    Total Transactions
                                </p>
                                <p className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                                    {stats.count}
                                </p>
                                <p className="text-xs text-neutral-400">GCash, Bank, Cash</p>
                            </div>
                        </div>
                    </div>

                    {/* Customer Reservations Requiring Payment */}
                    {viewMode === 'user' && (
                        <div className="space-y-4">
                            <div>
                                <h2 className="text-lg font-bold text-[#3A1A1F] dark:text-neutral-100">
                                    My Reservations Requiring Payment
                                </h2>
                                <p className="text-sm text-neutral-500 dark:text-neutral-400">
                                    View your bookings, outstanding balances, and payment submission status.
                                </p>
                            </div>

                            {customerPaymentReservations.length === 0 ? (
                                <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-8 text-center dark:border-neutral-800 dark:bg-neutral-900">
                                    <CheckCircle className="mx-auto mb-2 size-8 text-emerald-500" />
                                    <p className="font-semibold text-neutral-800 dark:text-neutral-100">
                                        No outstanding reservations!
                                    </p>
                                    <p className="mt-1 text-sm text-neutral-500">
                                        Your reservations are fully paid or have no outstanding payment.
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                    {visibleCustomerPaymentReservations.map((reservation) => (
                                        <div
                                            key={reservation.id}
                                            className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div>
                                                    <p className="font-mono text-xs font-bold text-[#6B1E28] dark:text-[#F7E3E0]">
                                                        B-{reservation.id}
                                                    </p>
                                                    <h3 className="mt-1 font-bold text-neutral-900 dark:text-neutral-100">
                                                        {reservation.venue?.name ?? 'Venue'}
                                                    </h3>
                                                    <p className="text-xs text-neutral-500">
                                                        {reservation.event_type}
                                                    </p>
                                                    <p className="mt-1 text-xs text-neutral-500">
                                                        Event Date: {reservation.event_date}
                                                    </p>
                                                </div>

                                                <span
                                                    className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                                                        reservation.hasPendingPayment
                                                            ? 'border-amber-200 bg-amber-50 text-amber-700'
                                                            : reservation.confirmedAmount > 0
                                                            ? 'border-blue-200 bg-blue-50 text-blue-700'
                                                            : 'border-rose-200 bg-rose-50 text-rose-700'
                                                    }`}
                                                >
                                                    {reservation.hasPendingPayment
                                                        ? 'Pending Verification'
                                                        : reservation.confirmedAmount > 0
                                                        ? 'Partially Paid'
                                                        : reservation.payments.some(
                                                            (payment) => payment.status === 'rejected',
                                                        )
                                                        ? 'Proof Rejected'
                                                        : 'Awaiting Proof'}
                                                </span>
                                            </div>

                                            <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800/60">
                                                <div>
                                                    <p className="text-[10px] text-neutral-500">Total</p>
                                                    <p className="mt-1 text-xs font-bold text-neutral-900 dark:text-neutral-100">
                                                        ₱{Number(reservation.total_amount).toLocaleString()}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-[10px] text-neutral-500">Paid</p>
                                                    <p className="mt-1 text-xs font-bold text-emerald-600">
                                                        ₱{reservation.confirmedAmount.toLocaleString()}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-[10px] text-neutral-500">Remaining</p>
                                                    <p className="mt-1 text-xs font-bold text-rose-600">
                                                        ₱{reservation.remainingBalance.toLocaleString()}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="mt-4 flex justify-end">
                                                {reservation.canSubmitProof ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setUploadForm((prev) => ({
                                                                ...prev,
                                                                bookingRef: `B-${reservation.id}`,
                                                                paymentOption:
                                                                    reservation.confirmedAmount > 0
                                                                        ? 'balance'
                                                                        : reservation.allow_partial_payment
                                                                        ? 'downpayment'
                                                                        : 'full',
                                                                referenceNumber: '',
                                                                remarks: '',
                                                                proofFile: null,
                                                            }));

                                                            setShowUploadModal(true);
                                                        }}
                                                        className="inline-flex items-center gap-2 rounded-xl bg-[#6B1E28] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#581821] dark:bg-[#881337]"
                                                    >
                                                        <Upload className="size-3.5" />
                                                        Submit Proof
                                                    </button>
                                                ) : (
                                                    <span className="inline-flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">
                                                        <Clock className="size-3.5" />
                                                        Awaiting Verification
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                            {customerPaymentReservations.length > 3 && (
                                <div className="flex justify-center pt-4">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowAllCustomerBookings((current) => !current)
                                        }
                                        className="text-sm font-medium text-primary hover:underline"
                                    >
                                        {showAllCustomerBookings
                                            ? 'Show Less'
                                            : `View All (${customerPaymentReservations.length})`}
                                    </button>
                                </div>
                            )}
                        </div>
                    )}


                    {/* Admin Outstanding Balances */}
                    {viewMode === 'admin' && (
                        <div className="space-y-4">
                            <div>
                                <h2 className="text-lg font-bold text-[#3A1A1F] dark:text-neutral-100">
                                    Outstanding Balances
                                </h2>
                                <p className="text-sm text-neutral-500 dark:text-neutral-400">
                                    Track reservations with remaining payments and pending verification.
                                </p>
                            </div>

                            {/* Outstanding Balance KPI Cards */}
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                                    <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                                        Reservations with Balance
                                    </p>
                                    <p className="mt-2 text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                                        {outstandingStats.count}
                                    </p>
                                    <p className="mt-1 text-xs text-neutral-400">
                                        Unpaid or partially paid reservations
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                                    <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                                        Total Outstanding
                                    </p>
                                    <p className="mt-2 text-2xl font-bold text-rose-600 dark:text-rose-400">
                                        ₱{outstandingStats.totalOutstanding.toLocaleString()}
                                    </p>
                                    <p className="mt-1 text-xs text-neutral-400">
                                        Remaining amount based on confirmed payments
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                                    <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                                        Pending Payment Proofs
                                    </p>
                                    <p className="mt-2 text-2xl font-bold text-amber-600 dark:text-amber-400">
                                        ₱{outstandingStats.totalPending.toLocaleString()}
                                    </p>
                                    <p className="mt-1 text-xs text-neutral-400">
                                        Amount awaiting admin verification
                                    </p>
                                </div>
                            </div>
                            {/* Outstanding Reservations Breakdown Button */}
                            <div className="flex justify-end">
                                <button
                                    type="button"
                                    onClick={() => setShowOutstandingBreakdown(true)}
                                    className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#6B1E28] shadow-sm transition-all hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-[#F7E3E0] dark:hover:bg-neutral-800"
                                >
                                    <Eye className="size-4" />
                                    View Reservation Breakdown
                                </button>
                            </div>

                            {/* Outstanding Reservations Modal */}
                            {showOutstandingBreakdown && (
                                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                                    <div className="flex max-h-[85vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl dark:border-neutral-800 dark:bg-neutral-900">

                                        {/* Modal Header */}
                                        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4 dark:border-neutral-800">
                                            <div>
                                                <h3 className="font-bold text-neutral-900 dark:text-neutral-100">
                                                    Reservation Balance Breakdown
                                                </h3>
                                                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                                                    View remaining balances for all outstanding reservations.
                                                </p>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => setShowOutstandingBreakdown(false)}
                                                className="rounded-lg p-2 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
                                            >
                                                <X className="size-5" />
                                            </button>
                                        </div>

                                        {/* Modal Table */}
                                        <div className="overflow-auto">
                                            <table className="w-full text-left text-sm">
                                                <thead className="sticky top-0 bg-neutral-50 text-xs uppercase text-neutral-500 dark:bg-neutral-950 dark:text-neutral-400">
                                                    <tr>
                                                        <th className="px-5 py-3 font-semibold">Customer</th>
                                                        <th className="px-5 py-3 font-semibold">Reservation</th>
                                                        <th className="px-5 py-3 text-right font-semibold">Total</th>
                                                        <th className="px-5 py-3 text-right font-semibold">Confirmed</th>
                                                        <th className="px-5 py-3 text-right font-semibold">Remaining</th>
                                                    </tr>
                                                </thead>

                                                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                                                    {outstandingReservations.length > 0 ? (
                                                        outstandingReservations.map((reservation) => (
                                                            <tr key={reservation.id}>
                                                                <td className="whitespace-nowrap px-5 py-4">
                                                                    <p className="font-medium text-neutral-900 dark:text-neutral-100">
                                                                        {reservation.user?.name ?? 'Unknown Customer'}
                                                                    </p>
                                                                    <p className="text-xs text-neutral-500">
                                                                        {reservation.user?.email ?? 'No email'}
                                                                    </p>
                                                                </td>

                                                                <td className="whitespace-nowrap px-5 py-4">
                                                                    <p className="font-medium text-neutral-900 dark:text-neutral-100">
                                                                        #{reservation.id}
                                                                    </p>
                                                                    <p className="text-xs text-neutral-500">
                                                                        {reservation.event_type}
                                                                    </p>
                                                                </td>

                                                                <td className="whitespace-nowrap px-5 py-4 text-right text-neutral-700 dark:text-neutral-300">
                                                                    ₱{Number(reservation.total_amount).toLocaleString()}
                                                                </td>

                                                                <td className="whitespace-nowrap px-5 py-4 text-right text-emerald-600 dark:text-emerald-400">
                                                                    ₱{reservation.confirmedAmount.toLocaleString()}
                                                                </td>

                                                                <td className="whitespace-nowrap px-5 py-4 text-right font-semibold text-rose-600 dark:text-rose-400">
                                                                    ₱{reservation.remainingBalance.toLocaleString()}
                                                                </td>
                                                            </tr>
                                                        ))
                                                    ) : (
                                                        <tr>
                                                            <td colSpan={5} className="px-5 py-10 text-center text-neutral-500">
                                                                No outstanding reservation balances found.
                                                            </td>
                                                        </tr>
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>

                                        {/* Modal Footer */}
                                        <div className="flex justify-between border-t border-neutral-200 px-5 py-4 dark:border-neutral-800">
                                            <p className="text-xs text-neutral-500">
                                                {outstandingReservations.length} outstanding reservations
                                            </p>

                                            <button
                                                type="button"
                                                onClick={() => setShowOutstandingBreakdown(false)}
                                                className="rounded-xl bg-[#6B1E28] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#581821] dark:bg-[#881337] dark:hover:bg-[#70102e]"
                                            >
                                                Close
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}

                        </div>
                    )}

                    {/* Admin Quick Verification Queue */}
                    {viewMode === 'admin' && stats.pendingCount > 0 && (
                        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 dark:border-amber-900/40 dark:bg-amber-950/20">
                            <div className="mb-3 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <AlertCircle className="size-4 text-amber-600 dark:text-amber-400" />
                                    <h3 className="font-serif text-sm font-bold text-amber-900 dark:text-amber-300">
                                        Action Required: Pending Verification Queue ({stats.pendingCount})
                                    </h3>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {paymentsList
                                    .filter((p) => p.status === 'Pending')
                                    .map((payment) => (
                                        <div
                                            key={payment.id}
                                            className="flex flex-col justify-between rounded-xl border border-amber-200/80 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
                                        >
                                            <div>
                                                <div className="flex items-start justify-between gap-2">
                                                    <span className="font-mono text-xs font-bold text-[#6B1E28] dark:text-[#F7E3E0]">
                                                        {payment.id}
                                                    </span>
                                                    <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                                        {payment.method}
                                                    </span>
                                                </div>
                                                <p className="mt-1 font-semibold text-neutral-900 dark:text-neutral-100">
                                                    {payment.customer}
                                                </p>
                                                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                                                    {payment.description}
                                                </p>
                                                <p className="mt-2 text-base font-bold text-[#6B1E28] dark:text-[#F7E3E0]">
                                                    ₱{payment.amount.toLocaleString()}
                                                </p>
                                                {payment.remarks && (
                                                    <p className="mt-1 text-[11px] italic text-neutral-400 dark:text-neutral-500">
                                                        {payment.remarks}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="mt-4 flex items-center gap-2 border-t border-neutral-100 pt-3 dark:border-neutral-800">
                                                {payment.proofImage && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setViewProofModal(payment)}
                                                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-neutral-200 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                                                    >
                                                        <Eye className="size-3.5" />
                                                        <span>Slip</span>
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    disabled={!payment.proofImage}
                                                    onClick={() => handleVerify(payment, 'Confirmed')}
                                                    className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold ${
                                                        payment.proofImage
                                                            ? 'bg-emerald-600 text-white hover:bg-emerald-700 active:scale-95'
                                                            : 'cursor-not-allowed bg-neutral-200 text-neutral-400 dark:bg-neutral-800 dark:text-neutral-600'
                                                    }`}
                                                    title={
                                                        payment.proofImage
                                                            ? 'Confirm payment'
                                                            : 'Cannot confirm until the customer submits payment proof'
                                                    }
                                                >
                                                    <Check className="size-3.5" />
                                                    <span>Confirm</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleVerify(payment, 'Rejected')}
                                                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-rose-200 bg-rose-50 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 active:scale-95 dark:border-rose-900/40 dark:bg-rose-950/40 dark:text-rose-300"
                                                >
                                                    <X className="size-3.5" />
                                                    <span>Reject</span>
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                            </div>
                        </div>
                    )}

                    {/* Main Table Card */}
                    <div className="flex flex-col gap-4 rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-sm sm:p-5 dark:border-neutral-800 dark:bg-neutral-900">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            {viewMode === 'user' && (
                                <div>
                                    <h2 className="text-lg font-bold text-[#3A1A1F] dark:text-neutral-100">
                                        Payment History
                                    </h2>
                                    <p className="text-sm text-neutral-500 dark:text-neutral-400">
                                        Review your submitted payment proofs and transaction records.
                                    </p>
                                </div>
                            )}
                            {/* Status Filter Buttons */}
                            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                                {(['All', 'Confirmed', 'Pending', 'Rejected'] as const).map((status) => (
                                    <button
                                        key={status}
                                        type="button"
                                        onClick={() => setStatusFilter(status)}
                                        className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${statusFilter === status
                                            ? 'bg-[#6B1E28] text-white shadow-sm dark:bg-[#881337]'
                                            : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200/70 dark:bg-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-700'
                                            }`}
                                    >
                                        {status}
                                    </button>
                                ))}
                            </div>

                            {/* Search & Method dropdown */}
                            <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                                <div className="relative min-w-[200px] flex-1 sm:w-60">
                                    <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Search reference, customer..."
                                        className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-2 pl-10 pr-3.5 text-xs text-neutral-800 placeholder:text-neutral-400 focus:border-[#6B1E28] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:placeholder:text-neutral-500"
                                    />
                                    {searchQuery && (
                                        <button
                                            type="button"
                                            onClick={() => setSearchQuery('')}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                                        >
                                            <X className="size-3.5" />
                                        </button>
                                    )}
                                </div>

                                <select
                                    value={methodFilter}
                                    onChange={(e) => setMethodFilter(e.target.value as any)}
                                    className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-700 focus:border-[#6B1E28] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                                >
                                    <option value="All">All Methods</option>
                                    <option value="GCash">GCash</option>
                                    <option value="Bank Transfer">Bank Transfer</option>
                                    <option value="Cash">Cash</option>
                                </select>
                            </div>
                        </div>

                        {/* Table */}
                        <div className="overflow-x-auto rounded-xl border border-neutral-200/80 dark:border-neutral-800">
                            <table className="w-full min-w-[700px] text-left text-xs">
                                <thead className="bg-neutral-50 font-semibold uppercase tracking-wider text-neutral-500 dark:bg-neutral-800/60 dark:text-neutral-400">
                                    <tr>
                                        <th className="px-4 py-3.5">Transaction ID</th>
                                        <th className="px-4 py-3.5">Booking Ref</th>
                                        {viewMode === 'admin' && <th className="px-4 py-3.5">Customer</th>}
                                        <th className="px-4 py-3.5">Description</th>
                                        <th className="px-4 py-3.5">Date</th>
                                        <th className="px-4 py-3.5">Method</th>
                                        <th className="px-4 py-3.5">Amount</th>
                                        <th className="px-4 py-3.5">Status</th>
                                        <th className="px-4 py-3.5 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-neutral-200/70 bg-white dark:divide-neutral-800 dark:bg-neutral-900">
                                    {filteredPayments.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={viewMode === 'admin' ? 9 : 8}
                                                className="py-12 text-center text-neutral-400 dark:text-neutral-500"
                                            >
                                                <Receipt className="mx-auto mb-2 size-8 text-neutral-300 dark:text-neutral-600" />
                                                <p className="font-medium">No transactions match your search filter.</p>
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredPayments.map((p) => (
                                            <tr
                                                key={p.id}
                                                className="transition-colors hover:bg-neutral-50/80 dark:hover:bg-neutral-800/40"
                                            >
                                                <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#6B1E28] dark:text-[#F7E3E0]">
                                                    {p.id}
                                                </td>
                                                <td className="px-4 py-3.5 font-mono text-neutral-600 dark:text-neutral-400">
                                                    {p.bookingRef}
                                                </td>
                                                {viewMode === 'admin' && (
                                                    <td className="px-4 py-3.5">
                                                        <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                                                            {p.customer}
                                                        </p>
                                                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                                                            {p.email}
                                                        </p>
                                                    </td>
                                                )}
                                                <td className="px-4 py-3.5 font-medium text-neutral-800 dark:text-neutral-200">
                                                    {p.description}
                                                </td>
                                                <td className="px-4 py-3.5 text-neutral-500 dark:text-neutral-400">
                                                    {p.date}
                                                </td>
                                                <td className="px-4 py-3.5 text-neutral-700 dark:text-neutral-300">
                                                    {p.method}
                                                </td>
                                                <td className="px-4 py-3.5 font-bold text-neutral-900 dark:text-neutral-100">
                                                    ₱{p.amount.toLocaleString()}
                                                </td>
                                                <td className="px-4 py-3.5">
                                                {viewMode === 'user' ? (
                                                <div className="flex flex-col items-start gap-1.5">
                                                    <span
                                                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadge(
                                                            p.status,
                                                        )}`}
                                                    >
                                                        {p.status === 'Confirmed' && (
                                                            <CheckCircle className="size-3" />
                                                        )}

                                                        {p.status === 'Pending' && (
                                                            <Clock className="size-3" />
                                                        )}

                                                        {p.status === 'Rejected' && (
                                                            <AlertCircle className="size-3" />
                                                        )}

                                                        Payment: {p.status}
                                                    </span>

                                                    <span
                                                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${getReservationStatusBadge(
                                                            p.reservationStatus,
                                                        )}`}
                                                    >
                                                        Reservation: {p.reservationStatus ?? 'Pending'}
                                                    </span>
                                                </div>
                                            ) : (
                                                <span
                                                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadge(
                                                        p.status,
                                                    )}`}
                                                >
                                                    {p.status === 'Confirmed' && (
                                                        <CheckCircle className="size-3" />
                                                    )}

                                                    {p.status === 'Pending' && (
                                                        <Clock className="size-3" />
                                                    )}

                                                    {p.status === 'Rejected' && (
                                                        <AlertCircle className="size-3" />
                                                    )}

                                                    Payment: {p.status}
                                                </span>
                                            )}
                                                </td>
                                                <td className="px-4 py-3.5 text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        {p.proofImage && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setViewProofModal(p)}
                                                                className="rounded-lg p-1.5 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
                                                                title="View Receipt / Proof"
                                                            >
                                                                <Eye className="size-4" />
                                                            </button>
                                                        )}

                                                        {viewMode === 'admin' && p.status === 'Pending' && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    disabled={!p.proofImage}
                                                                    onClick={() => handleVerify(p, 'Confirmed')}
                                                                    className={`rounded-lg p-1.5 ${
                                                                        p.proofImage
                                                                            ? 'text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50'
                                                                            : 'cursor-not-allowed text-neutral-300 dark:text-neutral-700'
                                                                    }`}
                                                                    title={
                                                                        p.proofImage
                                                                            ? 'Verify and confirm payment'
                                                                            : 'Cannot confirm: no transaction proof submitted'
                                                                    }
                                                                >
                                                                    <CheckCircle className="size-4" />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleVerify(p, 'Rejected')}
                                                                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                                                                    title="Reject Payment"
                                                                >
                                                                    <X className="size-4" />
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* Modal: Upload Proof of Payment (Customer Action) */}
                {showUploadModal && (
                    <div
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in"
                        onClick={() => setShowUploadModal(false)}
                    >
                        <div
                            className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-center justify-between border-b border-neutral-200 pb-3.5 dark:border-neutral-800">
                                <div>
                                    <h2 className="font-serif text-lg font-bold text-neutral-900 dark:text-neutral-100">
                                        Upload Proof of Payment
                                    </h2>
                                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                                        Submit your GCash or bank deposit transaction receipt.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowUploadModal(false)}
                                    className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                                >
                                    <X className="size-5" />
                                </button>
                            </div>

                            <form onSubmit={handleSubmitProof} className="mt-4 space-y-4 text-xs">
                                <div>
                                    <label className="mb-1 block font-semibold text-neutral-700 dark:text-neutral-300">
                                        Booking Reference
                                    </label>
                                    <select
                                        required
                                        value={uploadForm.bookingRef}
                                        onChange={(e) => {
                                            const selectedReservation = eligibleReservations.find(
                                                (reservation) => `B-${reservation.id}` === e.target.value,
                                            );

                                            const selectedPayments = selectedReservation?.payments ?? [];

                                            const hasConfirmedPayment = selectedPayments.some(
                                                (payment) => payment.status === 'confirmed',
                                            );

                                            setUploadForm({
                                                ...uploadForm,
                                                bookingRef: e.target.value,
                                                paymentOption: hasConfirmedPayment
                                                    ? 'balance'
                                                    : selectedReservation?.allow_partial_payment
                                                    ? 'downpayment'
                                                    : 'full',
                                            });
                                        }}
                                        className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-800 focus:border-[#6B1E28] focus:bg-white focus:outline-none"
                                    >
                                        <option value="">Select a reservation</option>

                                        {eligibleReservations.map((reservation) => (
                                            <option
                                                key={reservation.id}
                                                value={`B-${reservation.id}`}
                                            >
                                                {`B-${reservation.id}`} — {reservation.venue?.name ?? 'Venue'} — {reservation.event_type}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="mb-1 block font-semibold text-neutral-700 dark:text-neutral-300">
                                            Payment Option
                                        </label>

                                        <select
                                            value={uploadForm.paymentOption}
                                            onChange={(e) =>
                                                setUploadForm({
                                                    ...uploadForm,
                                                    paymentOption: e.target.value as
                                                        | 'downpayment'
                                                        | 'full'
                                                        | 'balance',
                                                })
                                            }
                                            className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-800 focus:border-[#6B1E28] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
                                        >
                                            {selectedUploadReservation &&
                                            (selectedUploadReservation.payments ?? []).some(
                                                (payment) => payment.status === 'confirmed',
                                            ) ? (
                                                <option value="balance">Remaining Balance</option>
                                            ) : (
                                                <>
                                                    {selectedUploadReservation?.allow_partial_payment && (
                                                        <option value="downpayment">
                                                            Downpayment (
                                                            {selectedUploadReservation.downpayment_percentage}%)
                                                        </option>
                                                    )}
                                                    <option value="full">Full Payment</option>
                                                </>
                                            )}
                                        </select>

                                        <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                                            Amount: ₱{calculatedPaymentAmount.toLocaleString()}
                                        </p>
                                    </div>
                                    <div>
                                        <label className="mb-1 block font-semibold text-neutral-700 dark:text-neutral-300">
                                            Payment Method
                                        </label>
                                        <select
                                            value={uploadForm.method}
                                            onChange={(e) =>
                                                setUploadForm({
                                                    ...uploadForm,
                                                    method: e.target.value as any,
                                                })
                                            }
                                            className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-800 focus:border-[#6B1E28] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
                                        >
                                            <option value="GCash">GCash</option>
                                            <option value="Bank Transfer">Bank Transfer (BDO/BPI)</option>
                                            <option value="Cash">Cash at Counter</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="mb-1 block font-semibold text-neutral-700 dark:text-neutral-300">
                                        Reference / Transaction ID
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={uploadForm.referenceNumber}
                                        onChange={(e) =>
                                            setUploadForm({ ...uploadForm, referenceNumber: e.target.value })
                                        }
                                        placeholder="e.g. GCash Ref No. or Bank Ref"
                                        className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-800 focus:border-[#6B1E28] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
                                    />
                                </div>

                                {/* Drop area */}
                                <div>
                                    <label className="mb-1 block font-semibold text-neutral-700 dark:text-neutral-300">
                                        Receipt Screenshot / Attachment
                                    </label>

                                    <div className="relative flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-neutral-300 bg-neutral-50 p-6 text-center transition-colors hover:border-[#6B1E28] dark:border-neutral-700 dark:bg-neutral-800/40 dark:hover:border-[#881337]">
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/jpg,image/gif,image/webp,application/pdf"
                                            required
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];

                                                if (!file) {
                                                    return;
                                                }

                                                setUploadForm({
                                                    ...uploadForm,
                                                    proofFile: file,
                                                });
                                            }}
                                            className="absolute inset-0 z-10 cursor-pointer opacity-0"
                                        />

                                        <Upload className="size-6 text-neutral-400" />

                                        <p className="mt-2 font-medium text-neutral-700 dark:text-neutral-300">
                                            Click to browse or drag receipt screenshot
                                        </p>

                                        <p className="text-[10px] text-neutral-400">
                                            PNG, JPG, WEBP, or PDF up to 10MB
                                        </p>

                                        {uploadForm.proofFile && (
                                            <p className="mt-2 text-xs font-medium text-green-600">
                                                Selected: {uploadForm.proofFile.name}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <label className="mb-1 block font-semibold text-neutral-700 dark:text-neutral-300">
                                        Additional Remarks (Optional)
                                    </label>
                                    <input
                                        type="text"
                                        value={uploadForm.remarks}
                                        onChange={(e) =>
                                            setUploadForm({ ...uploadForm, remarks: e.target.value })
                                        }
                                        placeholder="e.g. Paid via Maria's personal account"
                                        className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-800 focus:border-[#6B1E28] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
                                    />
                                </div>

                                <div className="mt-5 flex justify-end gap-2 border-t border-neutral-200 pt-4 dark:border-neutral-800">
                                    <button
                                        type="button"
                                        onClick={() => setShowUploadModal(false)}
                                        className="rounded-xl border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="rounded-xl bg-[#6B1E28] px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#581821] active:scale-95 dark:bg-[#881337]"
                                    >
                                        Submit for Verification
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* Modal: View Proof of Payment Slip (Admin & User) */}
                {viewProofModal && (
                    <div
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in"
                        onClick={() => setViewProofModal(null)}
                    >
                        <div
                            className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-center justify-between border-b border-neutral-200 pb-3 dark:border-neutral-800">
                                <div>
                                    <span className="font-mono text-xs font-bold text-[#6B1E28] dark:text-[#F7E3E0]">
                                        {viewProofModal.id}
                                    </span>
                                    <h3 className="font-serif text-base font-bold text-neutral-900 dark:text-neutral-100">
                                        Payment Verification Slip
                                    </h3>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setViewProofModal(null)}
                                    className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                                >
                                    <X className="size-5" />
                                </button>
                            </div>

                            <div className="mt-4 space-y-3.5 text-xs">
                                <div className="flex items-center justify-between rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800">
                                    <div>
                                        <p className="text-neutral-400">Customer</p>
                                        <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                                            {viewProofModal.customer}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-neutral-400">Amount</p>
                                        <p className="text-base font-bold text-[#6B1E28] dark:text-[#F7E3E0]">
                                            ₱{viewProofModal.amount.toLocaleString()}
                                        </p>
                                    </div>
                                </div>

                                {viewProofModal.proofImage && (
                                    <div className="overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800">
                                        <a
                                            href={viewProofModal.proofImage}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="block p-3 text-center text-sm font-semibold text-blue-600 underline hover:text-blue-800 dark:text-blue-400"
                                        >
                                            Open payment proof in a new tab
                                        </a>

                                        <p className="px-3 pb-3 text-center text-xs text-neutral-500 dark:text-neutral-400">
                                            View the uploaded receipt or PDF in your browser.
                                        </p>
                                    </div>
                                )}

                                <div className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
                                    <p className="text-neutral-400">Transaction Remarks</p>
                                    <p className="mt-0.5 font-medium text-neutral-700 dark:text-neutral-300">
                                        {viewProofModal.remarks || 'No remarks provided.'}
                                    </p>
                                </div>
                            </div>

                            {viewMode === 'admin' &&
                            viewProofModal.status === 'Pending' &&
                            viewProofModal.proofImage && (
                                <div className="mt-5 flex gap-2 border-t border-neutral-200 pt-3 dark:border-neutral-800">
                                    <button
                                        type="button"
                                        onClick={() => handleVerify(viewProofModal, 'Confirmed')}
                                        className="flex-1 rounded-xl bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-700 active:scale-95"
                                    >
                                        Confirm Payment
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleVerify(viewProofModal, 'Rejected')}
                                        className="flex-1 rounded-xl border border-rose-200 bg-rose-50 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 active:scale-95 dark:border-rose-900/40 dark:bg-rose-950/40 dark:text-rose-300"
                                    >
                                        Reject Slip
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </>
        );
    }

Payments.layout = {
    breadcrumbs: [
        {
            title: 'Payments',
            href: payments(),
        },
    ],
};
