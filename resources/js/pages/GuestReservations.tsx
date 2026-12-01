import { Head, usePoll } from '@inertiajs/react';
import { Check } from 'lucide-react';
import { useMemo, useState } from 'react';
import { GuestHeader } from '@/components/guest-header';
import { GuestBookVenueModal } from '@/components/guest-reservations/guest-book-venue-modal';
import { PackageDetailModal } from '@/components/guest-reservations/package-detail-modal';
import { PackagesSection } from '@/components/guest-reservations/packages-section';
import { PaymentProofModal } from '@/components/guest-reservations/payment-proof-modal';
import { SectionTabs } from '@/components/guest-reservations/section-tabs';
import { TokenQuickBar } from '@/components/guest-reservations/token-quick-bar';
import { TrackingSection } from '@/components/guest-reservations/tracking-section';
import { VenuesSection } from '@/components/guest-reservations/venues-section';
import {
    useGuestDeepLink,
    type GuestSection,
} from '@/hooks/use-guest-deep-link';
import { useGuestReservationLookup } from '@/hooks/use-guest-reservation-lookup';
import type { GuestReservation } from '@/lib/guest-reservation-types';
import type {
    GuestEventPackage,
    GuestPackageVenue,
    GuestReservationRequest,
} from '@/lib/guest-store';
import type { Venue } from '@/types';

type Props = {
    venues: Venue[];
    // Upcoming dates the admin blocked, keyed by venue id
    blockedDates?: Record<number, string[]>;
};

const sectionTitles: Record<GuestSection, string> = {
    venues: 'Explore Event Spaces',
    packages: 'Curated Event Packages',
    tracking: 'Guest Reservation Lookup',
};

export default function GuestReservations({ venues, blockedDates = {} }: Props) {
    usePoll(10000);
    const [activeSection, setActiveSection] = useState<GuestSection>('venues');

    // Venues tab state
    const [activeFilter, setActiveFilter] = useState('All');
    const [query, setQuery] = useState('');
    const [bookingVenue, setBookingVenue] = useState<Venue | null>(null);

    // Packages tab state
    const [selectedPackage, setSelectedPackage] =
        useState<GuestEventPackage | null>(null);
    const [packageBookingVenue, setPackageBookingVenue] =
        useState<GuestPackageVenue | null>(null);

    // Tracking tab state
    const [tokenQuery, setTokenQuery] = useState('');
    const [uploadReservation, setUploadReservation] =
        useState<GuestReservation | null>(null);
    const [copiedToken, setCopiedToken] = useState<string | null>(null);
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    // Reservations come from the database, searched by full token or reference
    const {
        results: foundReservations,
        isSearching,
        replaceReservation,
    } = useGuestReservationLookup(tokenQuery);

    useGuestDeepLink({
        venues,
        setActiveSection,
        setTokenQuery,
        setBookingVenue,
        setSelectedPackage,
        setPackageBookingVenue,
    });


    // Filter buttons come from the categories that exist in the database
    const venueFilters = useMemo(
        () => ['All', ...Array.from(new Set(venues.map((v) => v.category)))],
        [venues],
    );

    const filteredVenues = venues.filter((venue) => {
        const matchesFilter =
            activeFilter === 'All' || venue.category === activeFilter;
        const matchesQuery = venue.name
            .toLowerCase()
            .includes(query.toLowerCase());

        return matchesFilter && matchesQuery;
    });


    function showToast(message: string) {
        setToastMessage(message);
        setTimeout(() => setToastMessage(null), 4500);
    }

    function handleCopyToken(token: string) {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            navigator.clipboard.writeText(token).catch(() => {});
        }

        setCopiedToken(token);
        window.setTimeout(() => {
            setCopiedToken((current) => (current === token ? null : current));
        }, 2000);
    }

    // Typing in the quick token bar jumps to the tracking tab
    function handleQuickTokenChange(value: string) {
        setTokenQuery(value);

        if (value.trim()) {
            setActiveSection('tracking');
        }
    }

    // Shared by the venue-only and package booking modals
    function handleBooked(created: GuestReservationRequest, label: string) {
        setBookingVenue(null);
        setPackageBookingVenue(null);
        setSelectedPackage(null);
        setTokenQuery(created.accessToken);
        setActiveSection('tracking');
        showToast(
            `${label} ${created.referenceCode} created! Your Guest Token: ${created.accessToken}`,
        );
    }

    // The server returns the updated reservation, so the ticket changes without searching again
    function handlePaymentSubmitted(updated: GuestReservation) {
        replaceReservation(updated);
        setUploadReservation(null);
        showToast(
            'Payment proof submitted successfully! Please wait for staff verification.',
        );
    }


    return (
        <>
            <Head title="Venue Reservations — Guest Portal" />

            <div className="min-h-svh overflow-x-hidden bg-[#fcf8f5] text-[#27191b]">
                <GuestHeader />

                {toastMessage && (
                    <div className="fixed bottom-4 left-4 right-4 z-50 flex items-center gap-2 rounded-xl bg-[#6B1E28] px-4 py-3 text-xs font-medium text-white shadow-xl animate-in fade-in slide-in-from-bottom-4 duration-300 sm:bottom-5 sm:left-auto sm:right-5 sm:max-w-md sm:text-sm">
                        <Check className="size-4 shrink-0 text-white" />
                        <span className="break-words">{toastMessage}</span>
                    </div>
                )}

                <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
                    {/* Page heading, tabs and quick token bar */}
                    <div className="mb-6 flex flex-col gap-4 border-b border-[#eadfd9] pb-5 sm:mb-7 sm:gap-5 sm:pb-6 animate-in fade-in slide-in-from-bottom-2 duration-400">
                        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#7d1933] sm:text-[11px]">
                                    Balay Alumni · Venue Reservations
                                </p>
                                <h1 className="mt-1 font-serif text-2xl font-semibold text-[#32191e] sm:text-3xl lg:text-4xl">
                                    {sectionTitles[activeSection]}
                                </h1>
                            </div>

                            <SectionTabs
                                activeSection={activeSection}
                                onChange={setActiveSection}
                            />
                        </div>

                        {activeSection !== 'tracking' && (
                            <TokenQuickBar
                                value={tokenQuery}
                                onChange={handleQuickTokenChange}
                            />
                        )}
                    </div>

                    {activeSection === 'venues' && (
                        <VenuesSection
                            venues={filteredVenues}
                            query={query}
                            onQueryChange={setQuery}
                            filters={venueFilters}
                            activeFilter={activeFilter}
                            onFilterChange={setActiveFilter}
                            onBook={setBookingVenue}
                        />
                    )}

                    {activeSection === 'packages' && (
                        <PackagesSection onSelect={setSelectedPackage} />
                    )}

                    {activeSection === 'tracking' && (
                        <TrackingSection
                            tokenQuery={tokenQuery}
                            onTokenQueryChange={setTokenQuery}
                            reservations={foundReservations}
                            isSearching={isSearching}
                            copiedToken={copiedToken}
                            onCopyToken={handleCopyToken}
                            onSubmitProof={setUploadReservation}
                        />
                    )}
                </main>
            </div>

            {/* Package details and venue picker */}
            {selectedPackage && !packageBookingVenue && (
                <PackageDetailModal
                    pkg={selectedPackage}
                    onClose={() => setSelectedPackage(null)}
                    onSelectVenue={setPackageBookingVenue}
                />
            )}

            {/* Venue-only booking */}
            {bookingVenue && (
                <GuestBookVenueModal
                    venue={bookingVenue}
                    blockedDates={blockedDates[bookingVenue.id] ?? []}
                    onClose={() => setBookingVenue(null)}
                    onBooked={(created) => handleBooked(created, 'Reservation')}
                />
            )}

            {/* Package and venue booking */}
            {packageBookingVenue && selectedPackage && (
                <GuestBookVenueModal
                    venue={packageBookingVenue}
                    package={selectedPackage}
                    blockedDates={blockedDates[packageBookingVenue.id] ?? []}
                    onClose={() => {
                        setPackageBookingVenue(null);
                        setSelectedPackage(null);
                    }}
                    onBooked={(created) =>
                        handleBooked(created, 'Package Reservation')
                    }
                />
            )}

            {/* Payment proof upload */}
            {uploadReservation && (
                <PaymentProofModal
                    reservation={uploadReservation}
                    onClose={() => setUploadReservation(null)}
                    onSubmitted={handlePaymentSubmitted}
                />
            )}
        </>
    );
}
