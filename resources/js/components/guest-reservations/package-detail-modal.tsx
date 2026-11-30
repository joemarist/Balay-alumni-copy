import { ArrowRight, Sparkles, Users, X } from 'lucide-react';
import { formatPesoShort } from '@/lib/guest-booking-utils';
import type { GuestEventPackage, GuestPackageVenue } from '@/lib/guest-store';

type Props = {
    pkg: GuestEventPackage;
    onClose: () => void;
    onSelectVenue: (venue: GuestPackageVenue) => void;
};

// Shows the package summary and lets the guest pick one eligible venue
export function PackageDetailModal({ pkg, onClose, onSelectVenue }: Props) {
    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs animate-in fade-in duration-200 sm:p-4"
            onClick={onClose}
        >
            <div
                className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl animate-in zoom-in-95 duration-200 sm:max-h-[90vh] sm:rounded-3xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="relative bg-gradient-to-r from-[#7d1933] to-[#561123] px-5 py-6 text-white sm:px-8 sm:py-7">
                    <button
                        type="button"
                        onClick={onClose}
                        className="absolute right-4 top-4 cursor-pointer rounded-full bg-white/15 p-2 transition hover:bg-white/25"
                    >
                        <X size={18} />
                    </button>

                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#f7d8d8]">
                        <Sparkles size={11} />
                        {pkg.type} Collection
                    </span>

                    <h2 className="mt-2 font-serif text-3xl font-semibold">
                        {pkg.name}
                    </h2>
                    <p className="mt-1.5 text-sm text-white/80">
                        {pkg.description}
                    </p>

                    <div className="mt-5 flex flex-wrap items-end gap-6 border-t border-white/15 pt-4">
                        <div>
                            <p className="text-[10px] uppercase tracking-wider text-white/60">
                                Package Rate
                            </p>
                            <p className="font-serif text-3xl font-bold">
                                {formatPesoShort(pkg.price)}
                            </p>
                        </div>
                        <div>
                            <p className="text-[10px] uppercase tracking-wider text-white/60">
                                Included Duration
                            </p>
                            <p className="text-base font-semibold">
                                {pkg.included_duration_hours} Hours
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
                            Choose one of the eligible venues below to proceed
                            with booking the <strong>{pkg.name}</strong>.
                        </p>

                        <div className="mt-4 space-y-3">
                            {pkg.venues.map((venue) => {
                                const extensionRate = Number(
                                    venue.pivot.extension_rate_per_hour,
                                );

                                return (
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
                                                    {venue.minimum_capacity_pax}
                                                    –{venue.maximum_capacity_pax}{' '}
                                                    pax
                                                </span>
                                                <span>·</span>
                                                <span>
                                                    Extension:{' '}
                                                    {extensionRate > 0
                                                        ? `${formatPesoShort(extensionRate)}/hr`
                                                        : 'Not available'}
                                                </span>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => onSelectVenue(venue)}
                                            className="inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#7d1933] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#5e1227] active:scale-95 sm:w-auto"
                                        >
                                            Book This Venue
                                            <ArrowRight size={14} />
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex justify-end border-t border-[#eadfd9] pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="cursor-pointer rounded-xl border border-[#d7c2c4] px-5 py-2.5 text-xs font-semibold text-[#7d1933] transition hover:bg-[#fcf8f5]"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
