import { useEffect } from 'react';
import {
    clearPendingGuestBooking,
    GUEST_PACKAGES,
    readPendingGuestBooking,
    type GuestEventPackage,
    type GuestPackageVenue,
} from '@/lib/guest-store';
import type { Venue } from '@/types';

export type GuestSection = 'venues' | 'packages' | 'tracking';

type DeepLinkOptions = {
    venues: Venue[];
    setActiveSection: (section: GuestSection) => void;
    setTokenQuery: (token: string) => void;
    setBookingVenue: (venue: Venue | null) => void;
    setSelectedPackage: (pkg: GuestEventPackage | null) => void;
    setPackageBookingVenue: (venue: GuestPackageVenue | null) => void;
};

// Reads ?tab, ?token, ?bookVenue, ?bookPackage and any pending booking once on load
export function useGuestDeepLink({
    venues,
    setActiveSection,
    setTokenQuery,
    setBookingVenue,
    setSelectedPackage,
    setPackageBookingVenue,
}: DeepLinkOptions) {
    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }

        const params = new URLSearchParams(window.location.search);
        const tab = params.get('tab');
        const token = params.get('token');
        const bookVenueParam = params.get('bookVenue');
        const bookPackageParam = params.get('bookPackage');

        if (tab === 'packages' || tab === 'tracking' || tab === 'venues') {
            setActiveSection(tab);
        }

        if (token) {
            setTokenQuery(token);
            setActiveSection('tracking');
        }

        const openPackage = (pkg: GuestEventPackage) => {
            setActiveSection('packages');
            setSelectedPackage(pkg);

            if (pkg.venues.length === 1) {
                setPackageBookingVenue(pkg.venues[0]);
            }
        };

        const pending = readPendingGuestBooking();
        let handledBooking = false;

        if (pending?.type === 'venue') {
            // Use the database copy so the price is never outdated
            const matched = venues.find((v) => v.id === pending.venue.id);

            if (matched) {
                setActiveSection('venues');
                setBookingVenue(matched);
                handledBooking = true;
            }
        } else if (pending?.type === 'package') {
            openPackage(pending.pkg);
            handledBooking = true;
        } else if (bookVenueParam) {
            const matched = venues.find(
                (v) =>
                    String(v.id) === bookVenueParam ||
                    v.name.toLowerCase() === bookVenueParam.toLowerCase(),
            );

            if (matched) {
                setActiveSection('venues');
                setBookingVenue(matched);
                handledBooking = true;
            }
        } else if (bookPackageParam) {
            const matched = GUEST_PACKAGES.find(
                (p) =>
                    String(p.id) === bookPackageParam ||
                    p.name.toLowerCase() === bookPackageParam.toLowerCase(),
            );

            if (matched) {
                openPackage(matched);
                handledBooking = true;
            }
        }

        if (handledBooking) {
            const cleanupTimer = window.setTimeout(() => {
                clearPendingGuestBooking();
                const cleanUrl = new URL(window.location.href);
                cleanUrl.searchParams.delete('bookVenue');
                cleanUrl.searchParams.delete('bookPackage');
                window.history.replaceState(
                    {},
                    '',
                    `${cleanUrl.pathname}${cleanUrl.search}`,
                );
            }, 300);

            return () => window.clearTimeout(cleanupTimer);
        }

        // Runs only once on page load
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
}
