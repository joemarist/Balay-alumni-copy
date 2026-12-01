import { router } from '@inertiajs/react';
import { IconMapPin, IconSearch, IconUsers } from './icons';
import { useScheduling } from './SchedulingContext';
import { cn } from './utils';


export function VenueSidebar() {
    const { venues, visibleVenues, toggleVenue, searchQuery, setSearchQuery } = useScheduling();

    return (
        <div className="flex flex-col h-full w-full bg-white dark:bg-[#0F172A] overflow-hidden min-w-0">
            <div className="p-4 sm:p-5 border-b border-gray-200 dark:border-slate-800 flex-shrink-0 bg-white dark:bg-[#0F172A] z-10 space-y-4 min-w-0">
                <div className="relative min-w-0 w-full">
                    <IconSearch className="absolute left-3 top-3 text-gray-400 dark:text-slate-500 w-4 h-4" />
                    <input
                        type="text"
                        placeholder="Search venues..."
                        className="w-full pl-9 pr-4 py-2.5 min-h-[44px] bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl text-sm focus:ring-1 focus:ring-rose-500 focus:border-rose-500 outline-none transition-all text-gray-900 dark:text-slate-200 placeholder-gray-500 dark:placeholder-slate-500"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                    />
                </div>
                <button
                    onClick={() => router.visit('/admin-venues')}
                    className="w-full py-2.5 min-h-[44px] flex items-center justify-center gap-2 border border-dashed border-gray-300 dark:border-slate-600 rounded-xl text-sm font-bold text-gray-500 dark:text-slate-400 hover:border-rose-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors flex-shrink-0"
                >
                    <IconMapPin className="w-4 h-4" /> Manage Venues
                </button>
            </div>

            <div className="p-2 sm:p-3 space-y-1 flex-1 overflow-y-auto hide-scrollbar min-w-0">
                <p className="px-2 text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-slate-500 mb-3 mt-2 truncate">Venues ({venues.length})</p>
                {visibleVenues.map(venue => (
                    <div key={venue.id} className="group p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors border border-transparent hover:border-gray-200 dark:hover:border-slate-700 flex flex-col gap-2 min-w-0 w-full">
                        <div className="flex justify-between items-start min-w-0 gap-2 w-full">
                            <div className="min-w-0 flex-1 w-full">
                                <h3 className="font-bold text-sm text-gray-900 dark:text-slate-200 leading-tight truncate w-full">{venue.name}</h3>
                                <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 flex items-center gap-1.5 font-medium truncate w-full">
                                    <IconUsers className="w-3.5 h-3.5 flex-shrink-0" /> <span className="truncate">{venue.minimum_capacity_pax}–{venue.maximum_capacity_pax} PAX</span>
                                </p>
                            </div>
                            <button
                                onClick={() => toggleVenue(venue.id)}
                                className={cn('relative inline-flex min-h-[24px] w-10 items-center rounded-full transition-all duration-200 ease-in-out focus:outline-none flex-shrink-0 shadow-inner', venue.available ? 'bg-emerald-500 dark:bg-emerald-600' : 'bg-gray-300 dark:bg-slate-700')}
                            >
                                <span className={cn('inline-block h-4 w-4 transform rounded-full bg-white transition-all duration-200 shadow-sm', venue.available ? 'translate-x-5' : 'translate-x-1')} />
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
