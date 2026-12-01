import { useMemo } from 'react';
import { useScheduling } from './SchedulingContext';
import { buildMonthCells, cn, formatDateStr, getShortVenueName } from './utils';


const KIND_STYLE: Record<string, string> = {
    Booked: 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-900/60',
    Pending: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-900/60',
    Blocked: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-400 dark:border-red-900/60',
};


export function DesktopMonthGrid() {
    const {
        currentDate,
        reservationsByDate,
        blocksByDate,
        venues,
        activeFilter,
        setSelectedDayDetails,
        setQuickAddData,
    } = useScheduling();

    const { cells, rows } = useMemo(() => buildMonthCells(currentDate), [currentDate]);
    const todayStr = formatDateStr(new Date());

    return (
        <div className="bg-white dark:bg-[#0F172A] border border-gray-200 dark:border-slate-800 rounded-2xl shadow-sm dark:shadow-xl overflow-hidden h-full flex flex-col w-full flex-1 min-w-0">
            <div className="grid grid-cols-7 border-b border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-[#1E293B] flex-shrink-0 min-w-0 w-full">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
                    <div key={d} className="p-3 text-center text-[10px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-widest truncate min-w-0">{d}</div>
                ))}
            </div>

            <div className={cn('grid grid-cols-7 flex-1 min-h-0 overflow-hidden min-w-0 w-full', rows === 5 ? 'grid-rows-5' : 'grid-rows-6')}>
                {cells.map((cell, idx) => {
                    const dateStr = formatDateStr(cell.fullDate);
                    const dayRes = reservationsByDate.get(dateStr) ?? [];
                    const dayBlocks = blocksByDate.get(dateStr) ?? [];
                    const isToday = dateStr === todayStr;

                    const items = [
                        ...dayRes.map(r => ({ key: 'r' + r.id, label: r.eventName, time: r.startTime, kind: r.status as string })),
                        ...dayBlocks.map(b => {
                            const venue = venues.find(v => v.id === b.venueId);

                            return { key: 'b' + b.id, label: (venue ? getShortVenueName(venue.name) : 'Venue') + ' Blocked', time: 'All Day', kind: 'Blocked' };
                        }),
                    ].sort((a, b) => a.time.localeCompare(b.time));

                    const filteredItems = items.filter(item => activeFilter === 'All' || activeFilter === item.kind || item.kind === 'Blocked');
                    const maxVisible = rows === 6 ? 2 : 3;
                    const visibleItems = filteredItems.slice(0, maxVisible);
                    const hiddenCount = filteredItems.length - visibleItems.length;

                    return (
                        <div
                            key={idx}
                            onClick={() => {
                                if (!cell.isCurrentMonth) {
                                    return;
                                }

                                if (dayRes.length > 0 || dayBlocks.length > 0) {
                                    setSelectedDayDetails({ dateStr });
                                } else {
                                    setQuickAddData({ venueId: null, date: dateStr });
                                }
                            }}
                            className={cn(
                                'border-b border-r border-gray-200 dark:border-slate-800 p-1 sm:p-1.5 flex flex-col min-h-0 overflow-hidden group relative w-full min-w-0',
                                !cell.isCurrentMonth ? 'bg-gray-50/30 dark:bg-slate-900/10 opacity-50' : 'bg-white dark:bg-[#0F172A] hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer'
                            )}
                        >
                            <span className={cn(
                                'text-[10px] sm:text-xs font-bold mb-1 flex-shrink-0 w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center rounded-full transition-colors',
                                isToday ? 'bg-rose-600 text-white shadow-md' : 'text-gray-600 dark:text-slate-400 group-hover:text-rose-600 dark:group-hover:text-rose-400'
                            )}>{cell.day}</span>

                            <div className="flex-1 flex flex-col gap-0.5 sm:gap-1 overflow-hidden pointer-events-none min-h-0 w-full min-w-0">
                                {visibleItems.map(item => (
                                    <div key={item.key} className={cn(
                                        'text-[9px] sm:text-[10px] font-semibold px-1.5 py-0.5 sm:py-1 rounded border flex justify-between items-center gap-1 sm:gap-2 transition-colors w-full text-left overflow-hidden flex-shrink-0 min-w-0',
                                        KIND_STYLE[item.kind]
                                    )}>
                                        <span className="truncate leading-tight font-bold flex-1 min-w-0">{item.label}</span>
                                        <span className="text-[8px] font-mono opacity-80 flex-shrink-0 hidden xl:inline-block truncate">{item.time}</span>
                                    </div>
                                ))}
                                {hiddenCount > 0 && (
                                    <div className="text-[9px] sm:text-[10px] text-gray-500 dark:text-slate-500 font-bold px-1 mt-0.5 text-left flex-shrink-0 truncate w-full min-w-0">
                                        +{hiddenCount} more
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
