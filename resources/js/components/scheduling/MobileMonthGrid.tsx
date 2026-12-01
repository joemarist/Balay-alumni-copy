import { useMemo } from 'react';
import { useScheduling } from './SchedulingContext';
import { buildMonthCells, cn, formatDateStr } from './utils';


export function MobileMonthGrid() {
    const {
        currentDate,
        reservationsByDate,
        blocksByDate,
        activeFilter,
        setSelectedMobileDate,
        setViewMode,
    } = useScheduling();

    const { cells, rows } = useMemo(() => buildMonthCells(currentDate), [currentDate]);
    const todayStr = formatDateStr(new Date());

    return (
        <div className="bg-white dark:bg-[#0F172A] border border-gray-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden h-full flex flex-col w-full flex-1 min-w-0">
            <div className="grid grid-cols-7 border-b border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-[#1E293B] overflow-hidden flex-shrink-0 min-w-0 w-full">
                {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                    <div key={i} className="p-3 text-center text-[10px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-widest truncate min-w-0">{d}</div>
                ))}
            </div>

            <div className={cn('grid grid-cols-7 flex-1 min-h-0 overflow-hidden min-w-0 w-full', rows === 5 ? 'grid-rows-5' : 'grid-rows-6')}>
                {cells.map((cell, idx) => {
                    if (!cell.isCurrentMonth) {
                        return <div key={idx} className="border-b border-r border-gray-200 dark:border-slate-800 p-2 bg-gray-50/30 dark:bg-slate-900/10 min-h-[60px]" />;
                    }

                    const dateStr = formatDateStr(cell.fullDate);
                    const dayRes = reservationsByDate.get(dateStr) ?? [];
                    const dayBlocks = blocksByDate.get(dateStr) ?? [];
                    const isToday = dateStr === todayStr;

                    const hasBooked = dayRes.some(r => r.status === 'Booked' && (activeFilter === 'All' || activeFilter === 'Booked'));
                    const hasPending = dayRes.some(r => r.status === 'Pending' && (activeFilter === 'All' || activeFilter === 'Pending'));
                    const hasBlocked = dayBlocks.length > 0;

                    return (
                        <div
                            key={idx}
                            onClick={() => {
                                setSelectedMobileDate(dateStr);
                                setViewMode('week');
                            }}
                            className="border-b border-r border-gray-200 dark:border-slate-800 p-2 hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors flex flex-col items-center justify-center cursor-pointer min-h-[60px] min-w-0"
                        >
                            <span className={cn(
                                'text-[10px] font-bold flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-full transition-colors',
                                isToday ? 'bg-rose-600 text-white shadow-md' : 'text-gray-600 dark:text-slate-300'
                            )}>{cell.day}</span>
                            <div className="flex gap-0.5 mt-1 justify-center min-h-[6px] min-w-0 flex-wrap">
                                {hasBooked && <div className="w-1.5 h-1.5 rounded-full bg-rose-500 dark:bg-rose-400 flex-shrink-0" />}
                                {hasPending && <div className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 flex-shrink-0" />}
                                {hasBlocked && <div className="w-1.5 h-1.5 rounded-full bg-red-500 dark:bg-red-400 flex-shrink-0" />}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
