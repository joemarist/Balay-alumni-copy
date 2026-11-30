export const reservationStatuses = [
    'Pending',
    'Approved',
    'Completed',
    'Cancelled',
    'Rejected',
] as const;

export type ReservationStatus = (typeof reservationStatuses)[number];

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
    staffNotes: string;\n    venuePrepared: boolean;
    totalAmount: number;
    status: string;
    createdAt: string;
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
