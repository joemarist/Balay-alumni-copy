import type { ReactNode } from 'react';
import { Clock, Users } from 'lucide-react';
import { formatPeso } from '@/lib/guest-booking-utils';
import type { Venue } from '@/types';

type Props = {
    venue: Venue;
    onBook: (venue: Venue) => void;
};

// Small stat box used for capacity and minimum booking
function VenueStat({
    icon,
    label,
    value,
}: {
    icon: ReactNode;
    label: string;
    value: string;
}) {
    return (
        <div className="rounded-lg bg-[#fcf8f5] p-3">
            <div className="flex items-center gap-1.5 text-xs text-neutral-400">
                {icon}
                {label}
            </div>
            <p className="mt-1 text-sm font-semibold text-[#3A1A1F]">{value}</p>
        </div>
    );
}

export function VenueCard({ venue, onBook }: Props) {
    const hours = venue.minimum_booking_hours;

    return (
        <div className="group overflow-hidden rounded-2xl border border-[#eadfd9] bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
            <div className="relative aspect-video overflow-hidden bg-neutral-100">
                <img
                    src={venue.image || '/images/venue/venue-functionhall.png'}
                    alt={venue.name}
                    className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = '/images/venue/venue-functionhall.png';
                    }}
                />
                <span className="absolute left-3 top-3 rounded-full bg-[#6B1E28] px-3 py-1 text-xs font-medium text-white shadow-xs">
                    {venue.category}
                </span>
                {venue.available ? (
                    <span className="absolute right-3 top-3 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-600 shadow-xs">
                        Available
                    </span>
                ) : (
                    <span className="absolute right-3 top-3 rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-500 shadow-xs">
                        Unavailable
                    </span>
                )}
            </div>

            <div className="flex flex-col gap-3 p-4 sm:p-5">
                <h3 className="font-serif text-lg font-semibold text-[#3A1A1F]">
                    {venue.name}
                </h3>
                <p className="text-sm text-neutral-500">{venue.description}</p>

                <div className="grid grid-cols-2 gap-3">
                    <VenueStat
                        icon={<Users className="size-4" />}
                        label="Capacity"
                        value={`${venue.minimum_capacity_pax}-${venue.maximum_capacity_pax} pax`}
                    />
                    <VenueStat
                        icon={<Clock className="size-4" />}
                        label="Minimum Booking"
                        value={`${hours} hour${hours === 1 ? '' : 's'}`}
                    />
                </div>

                <div className="flex flex-wrap gap-2">
                    {venue.inclusions.map((inclusion) => (
                        <span
                            key={inclusion}
                            className="rounded-full bg-[#F7E3E0] px-3 py-1 text-xs font-medium text-[#6B1E28]"
                        >
                            {inclusion}
                        </span>
                    ))}
                </div>

                <div className="mt-2 flex flex-wrap items-end justify-between gap-3 border-t border-neutral-100 pt-3">
                    <div>
                        <p className="text-xs text-neutral-400">Base Rate</p>
                        <p className="text-xl font-semibold text-[#3A1A1F]">
                            {formatPeso(Number(venue.rate))}
                        </p>
                        <p className="mt-1 text-xs text-neutral-400">
                            Extension:{' '}
                            {formatPeso(Number(venue.extension_rate_per_hour))}
                            /hour
                        </p>
                    </div>

                    <button
                        type="button"
                        disabled={!venue.available}
                        onClick={() => onBook(venue)}
                        className="cursor-pointer rounded-xl bg-[#6B1E28] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:bg-[#5A1821] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100"
                    >
                        Book Now
                    </button>
                </div>
            </div>
        </div>
    );
}
