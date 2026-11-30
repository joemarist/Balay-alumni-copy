import { Head } from '@inertiajs/react';
import {
    ArrowRight,
    Building2,
    Check,
    Clock,
    Sparkles,
    Users,
    X,
} from 'lucide-react';
import { useState } from 'react';

import { BookVenueModal } from '@/components/book-venue';
import { packages } from '@/routes';
import type { Venue } from '@/types';

type PackageAddon = {
    name: string;
    price: number | string;
};

type PackageVenue = Venue & {
    pivot: {
        extension_rate_per_hour: number | string;
    };
};

type EventPackage = {
    id: number;
    type: 'Basic' | 'Standard' | 'Premium';
    name: string;
    price: number | string;
    description: string | null;
    included_duration_hours: number;
    features: string[];
    addons: PackageAddon[];
    popular: boolean;
    available: boolean;
    venues: PackageVenue[];
};

type EventPackagesProps = {
    packages: EventPackage[];
};

export default function EventPackages({ packages }: EventPackagesProps) {
    const [selectedPackage, setSelectedPackage] =
        useState<EventPackage | null>(null);
    const [bookingVenue, setBookingVenue] = useState<PackageVenue | null>(null);

    return (
        <>
            <Head title="Event Packages" />

            <div className="min-h-full w-full bg-[#fcf8f5] px-5 pb-14 pt-8 sm:px-8">
                {/* Editorial Section Header */}
                <div className="mx-auto mb-10 max-w-2xl text-center animate-in fade-in slide-in-from-bottom-2 duration-400">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e3c6cb] bg-white px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#7d1933] shadow-2xs">
                        <Sparkles size={12} />
                        All-Inclusive Hospitality
                    </span>
                    <h1 className="mt-3 font-serif text-3xl font-semibold text-[#32191e] sm:text-4xl">
                        Signature Event Collections
                    </h1>
                    <p className="mt-2 text-sm leading-6 text-[#765f63] sm:text-base">
                        Thoughtfully curated packages combining our premier venues, dedicated event coordinators, bespoke styling, and culinary service.
                    </p>
                </div>

                {/* Package Cards */}
                <div className="mx-auto grid max-w-7xl grid-cols-1 gap-7 lg:grid-cols-3 lg:items-stretch animate-in fade-in slide-in-from-bottom-3 duration-500">
                    {packages.map((pkg) => {
                        const isStandard = pkg.type === 'Standard';
                        const isPremium = pkg.type === 'Premium';

                        return (
                            <article
                                key={pkg.id}
                                onClick={() => setSelectedPackage(pkg)}
                                className={`group relative flex cursor-pointer flex-col justify-between rounded-3xl border p-7 transition-all duration-300 hover:-translate-y-2 ${
                                    isStandard
                                        ? 'border-[#7d1933] bg-gradient-to-b from-[#7d1933] via-[#65142a] to-[#470e1d] text-white shadow-[0_24px_55px_rgba(125,25,51,0.24)] hover:shadow-[0_30px_65px_rgba(125,25,51,0.32)]'
                                        : isPremium
                                          ? 'border-[#d8c7be] bg-gradient-to-b from-white via-[#faf6f3] to-[#f2e9e4] text-[#32191e] shadow-[0_14px_35px_rgba(50,25,30,0.07)] hover:border-[#b89b8e] hover:shadow-2xl'
                                          : 'border-[#eadfd9] bg-gradient-to-b from-white to-[#fcf8f5] text-[#32191e] shadow-[0_14px_35px_rgba(50,25,30,0.05)] hover:border-[#d5b8bc] hover:shadow-2xl'
                                }`}
                            >
                                {pkg.popular && (
                                    <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-[#f6d5c9] to-[#eab8bf] px-4 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#4e0f20] shadow-md">
                                        ✦ Most Loved Choice
                                    </span>
                                )}

                                <div>
                                    {/* Tier + Duration Header */}
                                    <div className="flex items-center justify-between gap-2">
                                        <span
                                            className={`inline-flex items-center rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] ${
                                                isStandard
                                                    ? 'bg-white/15 text-[#fce4e6]'
                                                    : isPremium
                                                      ? 'bg-[#32191e] text-[#f5e1da]'
                                                      : 'bg-[#F7E3E0] text-[#7d1933]'
                                            }`}
                                        >
                                            {pkg.type} Tier
                                        </span>
                                        <span
                                            className={`inline-flex items-center gap-1 text-xs font-semibold ${
                                                isStandard
                                                    ? 'text-[#f7d8d8]'
                                                    : 'text-[#8c6e73]'
                                            }`}
                                        >
                                            <Clock size={13} />
                                            {pkg.included_duration_hours} Hours
                                            Included
                                        </span>
                                    </div>

                                    {/* Package Name & Description */}
                                    <h2 className="mt-4 font-serif text-3xl font-semibold">
                                        {pkg.name}
                                    </h2>
                                    {pkg.description && (
                                        <p
                                            className={`mt-2.5 min-h-[60px] text-sm leading-6 ${
                                                isStandard
                                                    ? 'text-white/80'
                                                    : 'text-[#765f63]'
                                            }`}
                                        >
                                            {pkg.description}
                                        </p>
                                    )}

                                    {/* Price Block */}
                                    <div
                                        className={`mt-5 rounded-2xl border p-4 ${
                                            isStandard
                                                ? 'border-white/15 bg-white/10'
                                                : 'border-[#eadfd9] bg-white/80'
                                        }`}
                                    >
                                        <p
                                            className={`text-[10px] font-bold uppercase tracking-[0.18em] ${
                                                isStandard
                                                    ? 'text-white/70'
                                                    : 'text-[#8c6e73]'
                                            }`}
                                        >
                                            Package Investment
                                        </p>
                                        <div className="mt-1 flex items-baseline gap-1.5">
                                            <span
                                                className={`font-serif text-3xl font-bold sm:text-4xl ${
                                                    isStandard
                                                        ? 'text-white'
                                                        : 'text-[#7d1933]'
                                                }`}
                                            >
                                                ₱
                                                {Number(
                                                    pkg.price,
                                                ).toLocaleString()}
                                            </span>
                                            <span
                                                className={`text-xs ${
                                                    isStandard
                                                        ? 'text-white/65'
                                                        : 'text-[#8c6e73]'
                                                }`}
                                            >
                                                all-in starting rate
                                            </span>
                                        </div>
                                    </div>

                                    {/* Inclusions */}
                                    <div className="mt-6">
                                        <p
                                            className={`text-[10px] font-bold uppercase tracking-[0.18em] ${
                                                isStandard
                                                    ? 'text-[#f7d8d8]'
                                                    : 'text-[#8c6e73]'
                                            }`}
                                        >
                                            Curated Inclusions
                                        </p>
                                        <ul className="mt-3 space-y-2.5 text-sm">
                                            {pkg.features.map((feature) => (
                                                <li
                                                    key={feature}
                                                    className="flex items-start gap-2.5"
                                                >
                                                    <span
                                                        className={`mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-full ${
                                                            isStandard
                                                                ? 'bg-white/20 text-emerald-300'
                                                                : 'bg-emerald-100 text-emerald-700'
                                                        }`}
                                                    >
                                                        <Check
                                                            size={11}
                                                            strokeWidth={3}
                                                        />
                                                    </span>
                                                    <span
                                                        className={
                                                            isStandard
                                                                ? 'text-white/90'
                                                                : 'text-[#32191e]'
                                                        }
                                                    >
                                                        {feature}
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    {/* Eligible Venues Pills */}
                                    <div className="mt-6 border-t border-current/10 pt-4">
                                        <p
                                            className={`text-[10px] font-bold uppercase tracking-[0.18em] ${
                                                isStandard
                                                    ? 'text-[#f7d8d8]'
                                                    : 'text-[#8c6e73]'
                                            }`}
                                        >
                                            Eligible Spaces
                                        </p>
                                        <div className="mt-2 flex flex-wrap gap-1.5">
                                            {pkg.venues.map((venue) => (
                                                <span
                                                    key={venue.id}
                                                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
                                                        isStandard
                                                            ? 'bg-white/15 text-white'
                                                            : 'border border-[#eadfd9] bg-white text-[#6B1E28]'
                                                    }`}
                                                >
                                                    <Building2 size={11} />
                                                    {venue.name}
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Add-ons Preview */}
                                    {pkg.addons.length > 0 && (
                                        <div className="mt-5 border-t border-current/10 pt-4">
                                            <p
                                                className={`text-[10px] font-bold uppercase tracking-[0.18em] ${
                                                    isStandard
                                                        ? 'text-[#f7d8d8]'
                                                        : 'text-[#8c6e73]'
                                                }`}
                                            >
                                                Bespoke Add-ons
                                            </p>
                                            <div className="mt-2 space-y-1.5 text-xs">
                                                {pkg.addons.map((addon) => (
                                                    <div
                                                        key={addon.name}
                                                        className="flex items-center justify-between"
                                                    >
                                                        <span
                                                            className={
                                                                isStandard
                                                                    ? 'text-white/80'
                                                                    : 'text-[#765f63]'
                                                            }
                                                        >
                                                            + {addon.name}
                                                        </span>
                                                        <span className="font-semibold">
                                                            ₱
                                                            {Number(
                                                                addon.price,
                                                            ).toLocaleString()}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* CTA Button */}
                                <div className="mt-7 pt-2">
                                    <button
                                        type="button"
                                        disabled={!pkg.available}
                                        onClick={(event) => {
                                            event.stopPropagation();
                                            setSelectedPackage(pkg);
                                        }}
                                        className={`flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl text-sm font-bold transition-all duration-200 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${
                                            isStandard
                                                ? 'bg-white text-[#7d1933] shadow-lg hover:bg-[#fcf8f5]'
                                                : 'bg-[#7d1933] text-white shadow-md shadow-[#7d1933]/15 hover:bg-[#5e1227]'
                                        }`}
                                    >
                                        <span>
                                            {pkg.available
                                                ? `Select ${pkg.name}`
                                                : 'Unavailable'}
                                        </span>
                                        {pkg.available && (
                                            <ArrowRight
                                                size={15}
                                                className="transition-transform duration-200 group-hover:translate-x-1"
                                            />
                                        )}
                                    </button>
                                </div>
                            </article>
                        );
                    })}
                </div>
            </div>

            {/* Package Selection Modal */}
            {selectedPackage && !bookingVenue && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs animate-in fade-in duration-200"
                    onClick={() => setSelectedPackage(null)}
                >
                    <div
                        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl animate-in zoom-in-95 duration-200"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="relative bg-gradient-to-r from-[#7d1933] to-[#561123] px-6 py-7 text-white sm:px-8">
                            <button
                                type="button"
                                onClick={() => setSelectedPackage(null)}
                                className="absolute right-4 top-4 cursor-pointer rounded-full bg-white/15 p-2 transition hover:bg-white/25"
                            >
                                <X size={18} />
                            </button>

                            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#f7d8d8]">
                                <Sparkles size={11} />
                                {selectedPackage.type} Collection
                            </span>

                            <h2 className="mt-2 font-serif text-3xl font-semibold">
                                {selectedPackage.name}
                            </h2>
                            {selectedPackage.description && (
                                <p className="mt-1.5 text-sm text-white/80">
                                    {selectedPackage.description}
                                </p>
                            )}

                            <div className="mt-5 flex flex-wrap items-end gap-6 border-t border-white/15 pt-4">
                                <div>
                                    <p className="text-[10px] uppercase tracking-wider text-white/60">
                                        Package Rate
                                    </p>
                                    <p className="font-serif text-3xl font-bold">
                                        ₱
                                        {Number(
                                            selectedPackage.price,
                                        ).toLocaleString()}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] uppercase tracking-wider text-white/60">
                                        Included Duration
                                    </p>
                                    <p className="text-base font-semibold">
                                        {
                                            selectedPackage.included_duration_hours
                                        }{' '}
                                        Hours
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-6 p-6 sm:p-8">
                            <div>
                                <h3 className="font-serif text-xl font-semibold text-[#32191e]">
                                    Select Your Preferred Venue
                                </h3>
                                <p className="mt-0.5 text-xs text-[#765f63]">
                                    Choose one of the eligible venues below to proceed with booking the{' '}
                                    <strong>{selectedPackage.name}</strong>.
                                </p>

                                <div className="mt-4 space-y-3">
                                    {selectedPackage.venues.map((venue) => (
                                        <div
                                            key={venue.id}
                                            className="flex flex-col justify-between gap-4 rounded-2xl border border-[#eadfd9] bg-[#fcf8f5] p-4 transition hover:border-[#7d1933]/40 sm:flex-row sm:items-center"
                                        >
                                            <div>
                                                <p className="font-serif text-lg font-semibold text-[#32191e]">
                                                    {venue.name}
                                                </p>
                                                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#765f63]">
                                                    <span className="flex items-center gap-1">
                                                        <Users className="size-3.5 text-[#7d1933]" />
                                                        Capacity:{' '}
                                                        {
                                                            venue.minimum_capacity_pax
                                                        }
                                                        –
                                                        {
                                                            venue.maximum_capacity_pax
                                                        }{' '}
                                                        pax
                                                    </span>
                                                    <span>·</span>
                                                    <span>
                                                        Extension:{' '}
                                                        {Number(
                                                            venue.pivot
                                                                .extension_rate_per_hour,
                                                        ) > 0
                                                            ? `₱${Number(
                                                                  venue.pivot
                                                                      .extension_rate_per_hour,
                                                              ).toLocaleString()}/hr`
                                                            : 'Not available'}
                                                    </span>
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setBookingVenue(venue)
                                                }
                                                className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#7d1933] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#5e1227] active:scale-95"
                                            >
                                                Book This Venue
                                                <ArrowRight size={14} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="flex justify-end border-t border-[#eadfd9] pt-4">
                                <button
                                    type="button"
                                    onClick={() => setSelectedPackage(null)}
                                    className="cursor-pointer rounded-xl border border-[#d7c2c4] px-5 py-2.5 text-xs font-semibold text-[#7d1933] transition hover:bg-[#fcf8f5]"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {bookingVenue && selectedPackage && (
                <BookVenueModal
                    venue={bookingVenue}
                    package={selectedPackage}
                    onClose={() => {
                        setBookingVenue(null);
                        setSelectedPackage(null);
                    }}
                />
            )}
        </>
    );
}

EventPackages.layout = {
    breadcrumbs: [
        {
            title: 'Event Packages',
            href: packages(),
        },
    ],
};
