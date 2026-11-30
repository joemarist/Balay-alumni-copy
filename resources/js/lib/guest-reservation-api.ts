import type { GuestReservationRequest } from '@/lib/guest-store';

export type GuestReservationPayload = {
    guest_name: string;
    guest_email: string;
    guest_phone: string;
    affiliation: string | null;
    venue_id: number;
    event_package_id: number | null;
    event_type: string;
    guest_count: number;
    event_date: string;
    start_time: string;
    end_time: string;
    selected_addon_names: string[];
    extension_hours: number;
    payment_method: string;
    special_requests: string;
};


// Error thrown when the server rejects the booking, errors is keyed by field name
export class GuestReservationError extends Error {
    errors: Record<string, string[]>;

    constructor(message: string, errors: Record<string, string[]> = {}) {
        super(message);
        this.errors = errors;
    }
}


// Laravel stores the CSRF token in the XSRF-TOKEN cookie
function getXsrfToken(): string {
    const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/);

    return match ? decodeURIComponent(match[1]) : '';
}

export async function submitGuestReservation(
    payload: GuestReservationPayload,
): Promise<GuestReservationRequest> {
    const response = await fetch('/guest/reservations', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-XSRF-TOKEN': getXsrfToken(),
        },
        body: JSON.stringify(payload),
    });

    if (response.ok) {
        return response.json();
    }

    if (response.status === 422) {
        const body = await response.json();

        throw new GuestReservationError(
            body.message ?? 'Please check your reservation details.',
            body.errors ?? {},
        );
    }

    throw new GuestReservationError('Something went wrong. Please try again.');
}

// Finds reservations by full access token or full reference code
export async function lookupGuestReservations(
    query: string,
    signal?: AbortSignal,
): Promise<GuestReservationRequest[]> {
    const response = await fetch(
        `/guest/reservations/lookup?q=${encodeURIComponent(query)}`,
        {
            credentials: 'same-origin',
            headers: {
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
            },
            signal,
        },
    );

    if (!response.ok) {
        throw new Error('Lookup failed');
    }

    return response.json();
}
