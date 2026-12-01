import { useMemo } from 'react';
import { useScheduling } from './SchedulingContext';
import { cn, formatDateStr } from './utils';
import type { FilterType, Reservation } from './types';


export function StatsFilter() {
    const { reservationsByDate, activeFilter, setActiveFilter, weekDates, viewMode, currentDate } = useScheduling();

    const stats = useMemo(() => {
        const relevant: Reservation[] = [];

        if (viewMode === 'week') {
            weekDates.forEach(d => relevant.push(...(reservationsByDate.get(formatDateStr(d)) ?? [])));
        } else {
            const year = currentDate.getFullYear();
            const month = currentDate.getMonth();
            const daysInMonth = new Date(year, month + 1, 0).getDate();

            for (let i = 1; i <= daysInMonth; i++) {
                relevant.push(...(reservationsByDate.get(formatDateStr(new Date(year, month, i))) ?? []));
            }
        }

        return {
            bookedCount: relevant.filter(r => r.status === 'Booked').length,
            pendingCount: relevant.filter(r => r.status === 'Pending').length,
        };
    }, [reservationsByDate, weekDates, viewMode, currentDate]);

    const statCards: { id: FilterType; label: string; count: string | number; base: string; active: string }[] = [
        { id: 'All', label: 'All', count: '-', base: 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700', active: 'ring-2 ring-gray-400 border-gray-400 bg-gray-200 dark:bg-slate-700 dark:ring-slate-400 dark:border-slate-400' },
        { id: 'Booked', label: 'Confirmed', count: stats.bookedCount, base: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/20 dark:text-rose-400 dark:border-rose-900/30', active: 'ring-2 ring-rose-500 border-rose-500 bg-rose-100 dark:bg-rose-900/40 dark:ring-rose-400 dark:border-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.2)]' },
        { id: 'Pending', label: 'Pending', count: stats.pendingCount, base: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-900/30', active: 'ring-2 ring-amber-500 border-amber-500 bg-amber-100 dark:bg-amber-900/40 dark:ring-amber-400 dark:border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.2)]' },
    ];

    return (
        <>
            {statCards.map(stat => {
                const isActive = activeFilter === stat.id;

                return (
                    <button
                        key={stat.id}
                        onClick={() => setActiveFilter(isActive ? 'All' : stat.id)}
                        className={cn(
                            'flex items-center px-4 min-h-[44px] rounded-xl border transition-all cursor-pointer whitespace-nowrap justify-center flex-1 lg:flex-none min-w-0',
                            isActive ? `${stat.active} scale-[1.02] z-10` : `${stat.base} hover:brightness-95 dark:hover:brightness-125 opacity-80`
                        )}
                    >
                        <span className="font-bold text-base md:text-lg mr-2 flex-shrink-0">{stat.count}</span>
                        <span className="text-[10px] uppercase tracking-wider font-bold opacity-90 truncate">{stat.label}</span>
                    </button>
                );
            })}
        </>
    );
}
