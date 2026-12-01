import { IconBan, IconPlus } from './icons';
import { useScheduling } from './SchedulingContext';
import { GRID_COLUMNS, STATUS_STYLE } from './constants';
import { cn, formatDateStr, getShortVenueName } from './utils';


export function DesktopWeekGrid() {
    const {
        visibleVenues,
        weekDates,
        reservationsByDate,
        blocksByDate,
        activeFilter,
        setSelectedDayDetails,
        setQuickAddData,
        unblockVenueDate,
    } = useScheduling();

    return (
        <div className="bg-white dark:bg-[#0F172A] border border-gray-200 dark:border-slate-800 rounded-2xl shadow-sm dark:shadow-xl overflow-hidden flex flex-col h-full w-full min-w-0">
            <div className="overflow-y-auto flex-1 hide-scrollbar bg-gray-100 dark:bg-slate-800 gap-[1px] flex flex-col relative min-w-0 w-full">
                <div className="grid w-full text-sm sticky top-0 z-30 bg-white dark:bg-[#0F172A] shadow-sm dark:shadow-md border-b border-gray-200 dark:border-slate-800 gap-[1px] min-w-0" style={{ gridTemplateColumns: GRID_COLUMNS }}>
                    <div className="bg-gray-50 dark:bg-[#1E293B] p-2 lg:p-4 text-left font-bold text-gray-500 dark:text-slate-400 uppercase tracking-widest text-[10px] truncate min-w-0">
                        Venue
                    </div>
                    {weekDates.map(date => (
                        <div key={date.toISOString()} className="bg-gray-50 dark:bg-[#1E293B] p-2 lg:p-4 text-center overflow-hidden flex flex-col items-center justify-center min-w-0">
                            <p className="text-[10px] font-bold text-rose-600 dark:text-rose-500 uppercase tracking-widest truncate w-full">{date.toLocaleDateString('en-US', { weekday: 'short' })}</p>
                            <p className="text-sm lg:text-lg font-extrabold text-gray-900 dark:text-white mt-0.5 truncate w-full">{date.getDate()}</p>
                        </div>
                    ))}
                </div>

                {visibleVenues.map(venue => (
                    <div key={venue.id} className="grid w-full group gap-[1px] min-w-0 border-b border-gray-100 dark:border-slate-800/50 last:border-0" style={{ gridTemplateColumns: GRID_COLUMNS }}>
                        <div className="bg-white dark:bg-[#0F172A] p-2 lg:p-4 group-hover:bg-gray-50 dark:group-hover:bg-slate-800/50 transition-colors flex flex-col justify-start overflow-hidden min-w-0">
                            <p className="font-bold text-gray-900 dark:text-slate-200 text-xs lg:text-sm leading-snug truncate w-full" title={venue.name}>{getShortVenueName(venue.name)}</p>
                            <p className="text-[9px] lg:text-[10px] mt-1 font-semibold uppercase tracking-widest truncate w-full">
                                {!venue.available
                                    ? <span className="text-red-500">Disabled</span>
                                    : <span className="text-gray-500 dark:text-slate-500">{venue.minimum_capacity_pax}–{venue.maximum_capacity_pax} PAX</span>}
                            </p>
                        </div>

                        {weekDates.map(date => {
                            const dateStr = formatDateStr(date);
                            const dayRes = (reservationsByDate.get(dateStr) ?? []).filter(r => r.venueId === venue.id);
                            const isBlocked = (blocksByDate.get(dateStr) ?? []).some(b => b.venueId === venue.id);

                            let isDimmed = false;
                            let isHighlighted = false;

                            if (activeFilter !== 'All') {
                                const matchesFilter = dayRes.some(r => r.status === activeFilter);
                                isDimmed = !matchesFilter && !isBlocked;
                                isHighlighted = matchesFilter;
                            }

                            const highlightClasses = isHighlighted ? 'ring-2 ring-inset ring-rose-500 dark:ring-rose-400 z-10 relative shadow-[0_0_10px_rgba(244,63,94,0.3)]' : '';
                            const dimClasses = isDimmed ? 'opacity-50 grayscale hover:opacity-75' : 'opacity-100';

                            return (
                                <div key={dateStr} className="bg-white dark:bg-[#0F172A] p-1 lg:p-1.5 transition-colors duration-300 flex flex-col min-h-0 min-w-0">
                                    <div className="w-full h-full max-h-[140px] overflow-y-auto hide-scrollbar flex flex-col flex-1 min-h-[60px] lg:min-h-[80px] min-w-0">
                                        {!venue.available ? (
                                            <div className="w-full h-full flex items-center justify-center bg-gray-50 dark:bg-slate-900/50 rounded-lg border border-dashed border-gray-200 dark:border-slate-800 min-w-0 overflow-hidden">
                                                <IconBan className="w-4 h-4 text-gray-400 dark:text-slate-700 flex-shrink-0" />
                                            </div>
                                        ) : isBlocked ? (
                                            <button
                                                onClick={() => unblockVenueDate(venue.id, dateStr)}
                                                className={cn('w-full h-full rounded-lg bg-red-50 dark:bg-red-950/30 border-2 border-dashed border-red-300 dark:border-red-900 flex flex-col items-center justify-center text-red-600 dark:text-red-500 cursor-pointer hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors overflow-hidden min-w-0', highlightClasses, dimClasses)}
                                            >
                                                <IconBan className="w-4 h-4 lg:w-5 lg:h-5 mb-1 opacity-50 flex-shrink-0" />
                                                <span className="text-[9px] font-bold uppercase tracking-widest truncate px-1 hidden xl:inline-block w-full text-center">Blocked</span>
                                            </button>
                                        ) : dayRes.length > 0 ? (
                                            <button
                                                onClick={() => setSelectedDayDetails({ venueId: venue.id, dateStr })}
                                                className={cn('w-full h-full rounded-lg p-1.5 text-left flex flex-col gap-1 border transition-all cursor-pointer bg-white dark:bg-[#0F172A] hover:bg-gray-50 dark:hover:bg-slate-800 border-gray-200 dark:border-slate-700 shadow-sm hover:shadow-md overflow-hidden min-w-0', highlightClasses, dimClasses)}
                                            >
                                                <div className="flex items-center w-full min-w-0">
                                                    <span className="text-[9px] lg:text-[10px] font-bold text-gray-500 dark:text-slate-400 px-1 truncate w-full">
                                                        {dayRes.length} <span className="hidden xl:inline">booking{dayRes.length !== 1 ? 's' : ''}</span>
                                                    </span>
                                                </div>
                                                <div className="hidden lg:flex flex-col gap-1 w-full min-w-0 overflow-hidden">
                                                    {[...dayRes].sort((a, b) => a.startTime.localeCompare(b.startTime)).slice(0, 2).map(res => (
                                                        <div key={res.id} className={cn('text-[9px] font-semibold px-1.5 py-1 rounded border flex justify-between items-center gap-1 w-full truncate transition-colors min-w-0', STATUS_STYLE[res.status].chip)}>
                                                            <span className="truncate flex-1 leading-tight font-bold">{res.eventName}</span>
                                                        </div>
                                                    ))}
                                                    {dayRes.length > 2 && <span className="text-[9px] text-gray-500 dark:text-slate-500 font-bold px-1.5 truncate w-full">+{dayRes.length - 2} more</span>}
                                                </div>
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() => setQuickAddData({ venueId: venue.id, date: dateStr })}
                                                className={cn('w-full h-full rounded-lg border border-transparent hover:border-emerald-300 dark:hover:border-emerald-900 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 flex items-center justify-center group transition-all cursor-pointer overflow-hidden min-w-0', highlightClasses, dimClasses)}
                                            >
                                                <IconPlus className="w-4 h-4 lg:w-5 lg:h-5 text-gray-400 dark:text-slate-700 group-hover:text-emerald-600 dark:group-hover:text-emerald-500 transition-colors flex-shrink-0" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ))}
            </div>
        </div>
    );
}
