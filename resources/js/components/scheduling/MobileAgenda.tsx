import { useMemo } from 'react';
import { IconBan, IconLeft, IconPlus, IconRight } from './icons';
import { useScheduling } from './SchedulingContext';
import { STATUS_STYLE } from './constants';
import { cn, formatDateStr, parseDateStr } from './utils';


export function MobileAgenda() {
    const {
        setCurrentDate,
        visibleVenues,
        reservationsByDate,
        blocksByDate,
        activeFilter,
        selectedMobileDate,
        setSelectedMobileDate,
        setQuickAddData,
        unblockVenueDate,
        setSelectedDayDetails,
    } = useScheduling();

    const dayRes = reservationsByDate.get(selectedMobileDate) ?? [];
    const dayBlocks = blocksByDate.get(selectedMobileDate) ?? [];

    const shiftDay = (direction: 1 | -1) => {
        const d = parseDateStr(selectedMobileDate);
        d.setDate(d.getDate() + direction);
        setSelectedMobileDate(formatDateStr(d));
        setCurrentDate(d);
    };

    const mobileDateDisplay = useMemo(
        () => parseDateStr(selectedMobileDate)
            .toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })
            .toUpperCase(),
        [selectedMobileDate]
    );

    return (
        <div className="flex flex-col h-full w-full space-y-4 min-w-0">
            <div className="flex-shrink-0 w-full min-w-0">
                <div className="flex items-center justify-between bg-white dark:bg-[#0F172A] border border-gray-200 dark:border-slate-700 rounded-xl p-2 shadow-sm min-w-0">
                    <button onClick={() => shiftDay(-1)} className="p-2 hover:bg-gray-50 dark:hover:bg-slate-800 rounded-lg flex-shrink-0 transition-colors"><IconLeft className="w-4 h-4 text-gray-600 dark:text-slate-400" /></button>
                    <h2 className="text-xs sm:text-sm font-bold tracking-widest text-gray-900 dark:text-white uppercase truncate px-2 min-w-0">{mobileDateDisplay}</h2>
                    <button onClick={() => shiftDay(1)} className="p-2 hover:bg-gray-50 dark:hover:bg-slate-800 rounded-lg flex-shrink-0 transition-colors"><IconRight className="w-4 h-4 text-gray-600 dark:text-slate-400" /></button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto hide-scrollbar pb-10 min-w-0 w-full">
                {visibleVenues.map(venue => {
                    const venueRes = dayRes.filter(r => r.venueId === venue.id);
                    const isBlocked = dayBlocks.some(b => b.venueId === venue.id);
                    const isDisabled = !venue.available;

                    return (
                        <div key={venue.id} className="bg-white dark:bg-[#0F172A] rounded-2xl border border-gray-200 dark:border-slate-700 p-4 flex flex-col min-w-0 w-full mb-4 shadow-sm">
                            <div className="border-b border-gray-100 dark:border-slate-800 pb-3 mb-3 flex justify-between items-start min-w-0 w-full">
                                <div className="min-w-0 flex-1 pr-4">
                                    <h3 className="font-bold text-gray-900 dark:text-slate-200 text-sm leading-tight truncate w-full">{venue.name}</h3>
                                    <p className="text-[10px] text-gray-500 dark:text-slate-400 mt-1 uppercase tracking-widest truncate w-full">{venue.minimum_capacity_pax}–{venue.maximum_capacity_pax} PAX</p>
                                </div>
                                {isDisabled && <span className="bg-gray-100 dark:bg-slate-900 text-red-600 dark:text-red-500 border border-red-200 dark:border-red-900/30 text-[10px] font-bold px-2 py-1 rounded flex-shrink-0">DISABLED</span>}
                            </div>

                            <div className="w-full min-w-0 flex flex-col">
                                {isDisabled ? (
                                    <div className="text-center py-4 w-full border border-dashed border-gray-200 dark:border-slate-800 rounded-xl bg-gray-50 dark:bg-slate-900/50 min-w-0 overflow-hidden">
                                        <p className="text-xs font-bold text-gray-400 dark:text-slate-600 uppercase tracking-widest truncate w-full">Venue Closed</p>
                                    </div>
                                ) : isBlocked ? (
                                    <button
                                        onClick={() => unblockVenueDate(venue.id, selectedMobileDate)}
                                        className="w-full p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border-2 border-dashed border-red-300 dark:border-red-900 flex flex-col items-center justify-center text-red-600 dark:text-red-500 cursor-pointer hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors overflow-hidden ring-2 ring-inset ring-red-500 dark:ring-red-400 shadow-[0_0_10px_rgba(239,68,68,0.3)] min-w-0"
                                    >
                                        <IconBan className="w-5 h-5 mb-1 opacity-50 flex-shrink-0" />
                                        <span className="text-[9px] font-bold uppercase tracking-widest truncate px-1 max-w-full">Blocked - Tap to Unblock</span>
                                    </button>
                                ) : venueRes.length > 0 ? (
                                    <div className="flex flex-col gap-3 min-w-0 w-full">
                                        {venueRes.map(res => {
                                            const style = STATUS_STYLE[res.status];
                                            const isDimmed = activeFilter !== 'All' && activeFilter !== res.status;

                                            return (
                                                <button
                                                    key={res.id}
                                                    onClick={() => setSelectedDayDetails({ venueId: venue.id, dateStr: selectedMobileDate })}
                                                    className={cn(
                                                        'text-left border rounded-xl p-3 flex flex-col gap-2 w-full transition-all cursor-pointer min-w-0',
                                                        style.chip,
                                                        isDimmed ? 'opacity-40 grayscale' : 'hover:shadow-md hover:-translate-y-0.5 shadow-sm'
                                                    )}
                                                >
                                                    <div className="flex justify-between items-center w-full gap-2 min-w-0">
                                                        <span className="text-xs font-mono opacity-80 flex-shrink-0">{res.startTime} - {res.endTime}</span>
                                                        <span className={cn('text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-sm flex-shrink-0', style.badge)}>{style.label}</span>
                                                    </div>
                                                    <span className="text-sm font-bold truncate w-full min-w-0">{res.eventName}</span>
                                                </button>
                                            );
                                        })}
                                        <button
                                            onClick={() => setQuickAddData({ venueId: venue.id, date: selectedMobileDate })}
                                            className="mt-1 px-4 py-2.5 bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 rounded-xl text-xs font-bold w-full transition-colors flex items-center justify-center gap-2 border border-transparent hover:border-emerald-200 dark:hover:border-emerald-900/50 min-w-0"
                                        >
                                            <IconPlus className="w-3.5 h-3.5 flex-shrink-0" /> <span className="truncate">Add Reservation</span>
                                        </button>
                                    </div>
                                ) : (
                                    <div className="text-center py-4 w-full min-w-0">
                                        <p className="text-xs text-gray-500 dark:text-slate-500 mb-3 truncate w-full">No reservations</p>
                                        <button
                                            onClick={() => setQuickAddData({ venueId: venue.id, date: selectedMobileDate })}
                                            className="px-4 py-2.5 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 rounded-xl text-xs font-bold w-full transition-colors border border-transparent hover:border-emerald-200 dark:hover:border-emerald-900/50 min-w-0 truncate"
                                        >
                                            + Add Reservation
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
