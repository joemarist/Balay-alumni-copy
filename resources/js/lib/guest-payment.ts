import { formatPeso } from '@/lib/guest-booking-utils';
import type { GuestReservation } from '@/lib/guest-reservation-types';

export type PaymentOptionValue = 'full' | 'downpayment' | 'balance';

export type PaymentOption = {
    value: PaymentOptionValue;
    label: string;
    amount: number;
};


// Money is compared in cents so decimals never cause rounding errors
function toCents(value: number): number {
    return Math.round(value * 100);
}

export function getPaymentSummary(reservation: GuestReservation) {
    const confirmedCents = reservation.payments
        .filter((payment) => payment.status === 'Confirmed')
        .reduce((sum, payment) => sum + toCents(payment.amount), 0);

    const totalCents = toCents(reservation.totalAmount);

    return {
        confirmed: confirmedCents / 100,
        remaining: Math.max(0, totalCents - confirmedCents) / 100,
        hasPending: reservation.payments.some(
            (payment) => payment.status === 'Pending',
        ),
    };
}

// Guests upload proof only for online methods, Cash at Venue is recorded by staff
export function canSubmitPayment(reservation: GuestReservation): boolean {
    const status: string = reservation.status;
    const method: string = reservation.paymentMethod;
    const { remaining, hasPending } = getPaymentSummary(reservation);

    return (
        (status === 'Pending' || status === 'Approved') &&
        !hasPending &&
        remaining > 0 &&
        method !== 'Cash at Venue'
    );
}

// Same rules the server uses to decide which payments are allowed
export function getPaymentOptions(reservation: GuestReservation): PaymentOption[] {
    const { confirmed, remaining } = getPaymentSummary(reservation);

    if (confirmed > 0) {
        return [
            {
                value: 'balance',
                label: `Remaining Balance (${formatPeso(remaining)})`,
                amount: remaining,
            },
        ];
    }

    const options: PaymentOption[] = [
        {
            value: 'full',
            label: `Full Payment (${formatPeso(reservation.totalAmount)})`,
            amount: reservation.totalAmount,
        },
    ];

    const percentage = reservation.downpaymentPercentage;

    if (
        reservation.allowPartialPayment &&
        percentage !== null &&
        percentage >= 1 &&
        percentage <= 99
    ) {
        const amount =
            Math.round((toCents(reservation.totalAmount) * percentage) / 100) / 100;

        options.push({
            value: 'downpayment',
            label: `${percentage}% Downpayment (${formatPeso(amount)})`,
            amount,
        });
    }

    return options;
}
