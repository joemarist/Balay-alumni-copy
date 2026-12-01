export type ViewMode = 'week' | 'month';
export type StatusType = 'Booked' | 'Pending';
export type FilterType = StatusType | 'All';
export type PaymentStatus = 'unpaid' | 'pending' | 'partial' | 'confirmed' | 'rejected';
export type ToastType = 'success' | 'error' | 'info';


export interface Venue {
    id: number;
    name: string;
    minimum_capacity_pax: number;
    maximum_capacity_pax: number;
    available: boolean;
    category: string;
    rate: string | number;
    minimum_booking_hours: number;
    extension_rate_per_hour: string | number;
}

export interface PackageAddon {
    name: string;
    price: number;
}

export interface GuestPackage {
    id: number;
    name: string;
    price: number;
    included_duration_hours: number;
    addons: PackageAddon[];
    venues: { id: number; extension_rate_per_hour: number }[];
}

export interface CreatedReservation {
    reference_code: string;
    access_token: string;
    guest_name: string;
}

export interface BackendReservation {
    id: number;
    reference_code: string;
    venue_id: number;
    venue_name: string;
    event_date: string;
    start_time: string;
    end_time: string;
    status: 'Pending' | 'Approved';
    event_type: string;
    guest_name: string;
    guest_count: number;
    total_amount: number;
    payment_status: PaymentStatus;
    amount_locked: boolean;
}

export interface BackendBlock {
    id: number;
    venue_id: number;
    block_date: string;
    reason: string | null;
}

export interface Reservation {
    id: number;
    referenceCode: string;
    venueId: number;
    venueName: string;
    date: string;
    startTime: string;
    endTime: string;
    status: StatusType;
    eventName: string;
    clientName: string;
    guestCount: number;
    amount: number;
    paymentStatus: PaymentStatus;
    amountLocked: boolean;
}

export interface Block {
    id: number;
    venueId: number;
    date: string;
    reason: string;
}

export interface ToastMessage {
    id: number;
    message: string;
    type: ToastType;
}

export interface PageProps {
    venues: Venue[];
    packages: GuestPackage[];
    reservations: BackendReservation[];
    blocks: BackendBlock[];
    createdReservation?: CreatedReservation | null;
    [key: string]: unknown;
}
