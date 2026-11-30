import { Search, X } from 'lucide-react';
import { reservationStatuses, type StatusCounts } from './types';

type Props = {
    activeStatus: string;
    counts: StatusCounts;
    search: string;
    date: string;
    onStatusChange: (status: string) => void;
    onSearchChange: (value: string) => void;
    onDateChange: (value: string) => void;
};

const tabs = ['All', ...reservationStatuses] as const;

// Status tabs, search box and event date filter
export function ReservationFilters({
    activeStatus,
    counts,
    search,
    date,
    onStatusChange,
    onSearchChange,
    onDateChange,
}: Props) {
    return (
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            {/* Status tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {tabs.map((tab) => {
                    const value = tab === 'All' ? '' : tab;
                    const isActive = activeStatus === value;

                    return (
                        <button
                            key={tab}
                            type="button"
                            onClick={() => onStatusChange(value)}
                            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                                isActive
                                    ? 'bg-[#6B1E28] text-white shadow-sm dark:bg-[#881337]'
                                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200/70 dark:bg-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-700'
                            }`}
                        >
                            <span>{tab}</span>
                            <span
                                className={`rounded-full px-1.5 text-[10px] font-bold ${
                                    isActive
                                        ? 'bg-white/25 text-white'
                                        : 'bg-neutral-200 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-300'
                                }`}
                            >
                                {counts[tab]}
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* Search and date */}
            <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                <div className="relative min-w-[220px] flex-1 sm:w-64">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Search guest, reference, venue..."
                        className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-2 pl-10 pr-3.5 text-xs text-neutral-800 placeholder:text-neutral-400 focus:border-[#6B1E28] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:placeholder:text-neutral-500 dark:focus:border-[#881337]"
                    />
                    {search && (
                        <button
                            type="button"
                            onClick={() => onSearchChange('')}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                        >
                            <X className="size-3.5" />
                        </button>
                    )}
                </div>

                <input
                    type="date"
                    value={date}
                    onChange={(e) => onDateChange(e.target.value)}
                    className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-700 focus:border-[#6B1E28] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                />
                {date && (
                    <button
                        type="button"
                        onClick={() => onDateChange('')}
                        className="rounded-xl border border-neutral-200 bg-white px-2.5 py-2 text-xs font-medium text-neutral-600 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                    >
                        Clear Date
                    </button>
                )}
            </div>
        </div>
    );
}
