import type { paymentMethods } from '@/lib/guest-booking-utils';

// Shape of the booking modal form, empty string means not chosen yet
export type BookingForm = {
    guestName: string;
    guestEmail: string;
    guestPhone: string;
    eventType: string;
    guestCount: string;
    eventDate: string;
    startTime: string;
    endTime: string;
    specialRequests: string;
    paymentMethod: (typeof paymentMethods)[number] | '';
    selectedAddonNames: string[];
    extensionHours: string;
};

export type UpdateBookingForm = <K extends keyof BookingForm>(
    key: K,
    value: BookingForm[K],
) => void;

// Values calculated by getBookingPricing
export type BookingPricing = {
    durationHours: number;
    minimumBookingHours: number;
    hasMinimumDurationError: boolean;
    automaticVenueExtensionHours: number;
    automaticVenueExtensionRate: number;
    automaticVenueExtensionAmount: number;
    venueRental: number;
    packageAmount: number;
    addonAmount: number;
    extensionHours: number;
    extensionRate: number;
    extensionAmount: number;
    serviceFee: number;
    total: number;
};
