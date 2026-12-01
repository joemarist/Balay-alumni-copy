import type { GuestReservationRequest } from '@/lib/guest-store';

export type GuestPaymentStatus = 'Pending' | 'Confirmed' | 'Rejected';

export type GuestPayment = {
    id: number;
    paymentType: string;
    paymentMethod: string;
    referenceNumber: string;
    amount: number;
    proofFileName: string;
    remarks: string;
    adminRemarks: string;
    status: GuestPaymentStatus;
    createdAt: string;
};

// Reservation as the server sends it, with payment details
export type GuestReservation = Omit<GuestReservationRequest, 'payments'> & {
    payments: GuestPayment[];
    allowPartialPayment: boolean;
    downpaymentPercentage: number | null;
    venueReady: boolean;
};
