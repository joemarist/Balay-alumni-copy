import type {
    BookingForm,
    BookingPricing,
} from '@/components/guest-reservations/booking-types';
import type { Venue } from '@/types';

type StepCheck = {
    form: BookingForm;
    venue: Venue;
    pricing: BookingPricing;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Mobile number: starts with 09 and has 11 digits in total
const phonePattern = /^09\d{9}$/;


// Today as YYYY-MM-DD in the guest's own timezone
export function todayString(): string {
    return new Date().toLocaleDateString('en-CA');
}

export function isEmailValid(email: string): boolean {
    return emailPattern.test(email.trim());
}

export function isPhoneValid(phone: string): boolean {
    return phonePattern.test(phone);
}

export function isGuestCountValid(form: BookingForm, venue: Venue): boolean {
    const count = Number(form.guestCount);

    return (
        form.guestCount !== '' &&
        Number.isInteger(count) &&
        count >= venue.minimum_capacity_pax &&
        count <= venue.maximum_capacity_pax
    );
}


// True when every required field on this step is filled and valid
export function isStepComplete(
    step: 1 | 2 | 3,
    { form, venue, pricing }: StepCheck,
): boolean {
    if (step === 1) {
        return (
            form.guestName.trim() !== '' &&
            isEmailValid(form.guestEmail) &&
            isPhoneValid(form.guestPhone) &&
            form.eventType !== '' &&
            isGuestCountValid(form, venue)
        );
    }

    if (step === 2) {
        return (
            form.eventDate !== '' &&
            form.eventDate >= todayString() &&
            form.startTime !== '' &&
            form.endTime !== '' &&
            pricing.durationHours > 0 &&
            !pricing.hasMinimumDurationError
        );
    }

    return form.paymentMethod !== '';
}
