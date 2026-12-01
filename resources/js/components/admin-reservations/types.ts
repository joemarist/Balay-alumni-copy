export const reservationStatuses = [
    'Pending',
    'Approved',
    'Completed',
    'Cancelled',
    'Rejected',
] as const;

export type ReservationStatus = (typeof reservationStatuses)[number];

export type AdminPaymentStatus = 'Pending' | 'Confirmed' | 'Rejected';

// One payment with its review details, proofUrl is null for payments recorded by the admin
export type AdminPayment = {
    id: number;
    paymentType: string;
    paymentMethod: string;
    referenceNumber: string;
    amount: number;
    remarks: string;
    adminRemarks: string;
    status: AdminPaymentStatus;
    submittedAt: string;
    reviewedAt: string | null;
    reviewerName: string | null;
    proofUrl: string | null;
};

export type PaymentSummaryStatus = 'Unpaid' | 'Pending' | 'Partially Paid' | 'Paid';

// One reservation as sent by the server
export type AdminReservation = {
    id: number;
    referenceCode: string;
    guestName: string;
    guestEmail: string;
    guestPhone: string;
    venueName: string;
    packageName: string | null;
    eventType: string;
    guestCount: number;
    eventDate: string;
    startTime: string;
    endTime: string;
    durationHours: number;
    extensionHours: number;
    selectedAddons: { name: string; price: number }[];
    paymentMethod: string;
    specialRequests: string;
    staffNotes: string;
    venuePrepared: boolean;
    totalAmount: number;
    status: string;
    createdAt: string;
    payments: AdminPayment[];
    paymentStatus: PaymentSummaryStatus;
    confirmedAmount: number;
    requiredAmount: number;
    canApprove: boolean;
};

// Values of the form where the admin records a payment received directly
export type ManualPaymentValues = {
    paymentMethod: string;
    amount: string;
    referenceNumber: string;
    remarks: string;
};

// Laravel paginator as it arrives in Inertia props
export type ReservationPaginator = {
    data: AdminReservation[];
    from: number | null;
    to: number | null;
    total: number;
    prev_page_url: string | null;
    next_page_url: string | null;
};

export type StatusCounts = Record<'All' | ReservationStatus, number>;

export type ReservationFilters = {
    status: string;
    search: string;
    date: string;
};
