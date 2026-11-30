import { useEffect, useState } from 'react';
import { lookupGuestReservations } from '@/lib/guest-reservation-api';
import type { GuestReservationRequest } from '@/lib/guest-store';

// Shortest value that can be a booking reference, RSV-XXXXXXXX
const MIN_QUERY_LENGTH = 12;
const DEBOUNCE_MS = 400;

export function useGuestReservationLookup(query: string) {
    const [results, setResults] = useState<GuestReservationRequest[]>([]);
    const [isSearching, setIsSearching] = useState(false);

    useEffect(() => {
        const trimmed = query.trim();

        if (trimmed.length < MIN_QUERY_LENGTH) {
            setResults([]);
            setIsSearching(false);

            return;
        }

        const controller = new AbortController();

        setIsSearching(true);

        const timer = window.setTimeout(() => {
            lookupGuestReservations(trimmed, controller.signal)
                .then(setResults)
                .catch((error: Error) => {
                    if (error.name !== 'AbortError') {
                        setResults([]);
                    }
                })
                .finally(() => {
                    if (!controller.signal.aborted) {
                        setIsSearching(false);
                    }
                });
        }, DEBOUNCE_MS);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [query]);

    return { results, isSearching };
}
