import { Search } from 'lucide-react';
import type { Venue } from '@/types';
import { VenueCard } from './venue-card';

type Props = {
    venues: Venue[];
    query: string;
    onQueryChange: (value: string) => void;
    filters: string[];
    activeFilter: string;
    onFilterChange: (filter: string) => void;
    onBook: (venue: Venue) => void;
};

// Venues tab: search box, category filters and the venue grid
export function VenuesSection({
    venues,
    query,
    onQueryChange,
    filters,
    activeFilter,
    onFilterChange,
    onBook,
}: Props) {
    return (
        <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-3 duration-400">
            {/* Search and filters */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => onQueryChange(e.target.value)}
                        placeholder="Search venues..."
                        className="w-full rounded-full border border-[#eadfd9] bg-white py-3 pl-11 pr-4 text-sm text-neutral-700 shadow-2xs placeholder:text-neutral-400 focus:border-[#6B1E28] focus:outline-none"
                    />
                </div>
                <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
                    {filters.map((filter) => (
                        <button
                            key={filter}
                            type="button"
                            onClick={() => onFilterChange(filter)}
                            className={`cursor-pointer whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-medium transition-all duration-200 active:scale-95 sm:px-4 sm:text-sm ${
                                activeFilter === filter
                                    ? 'bg-[#6B1E28] text-white shadow-xs'
                                    : 'border border-[#eadfd9] bg-white text-neutral-600 hover:bg-neutral-50'
                            }`}
                        >
                            {filter}
                        </button>
                    ))}
                </div>
            </div>

            {/* Venue grid */}
            {venues.length === 0 ? (
                <div className="rounded-2xl border border-[#eadfd9] bg-white p-10 text-center">
                    <p className="font-serif text-lg font-semibold text-[#32191e]">
                        No venues found
                    </p>
                    <p className="mt-1 text-xs text-[#765f63] sm:text-sm">
                        Try a different search or category.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {venues.map((venue) => (
                        <VenueCard key={venue.id} venue={venue} onBook={onBook} />
                    ))}
                </div>
            )}
        </div>
    );
}
