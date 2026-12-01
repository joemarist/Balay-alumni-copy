import { IconLeft, IconRight } from './icons';
import { useScheduling } from './SchedulingContext';
import { StatsFilter } from './StatsFilter';
import { ViewToggle } from './ViewToggle';
import { navBtn } from './constants';
import { cn } from './utils';


export function SchedulingToolbar() {
    const { periodLabel, shiftPeriod, handleJumpToday } = useScheduling();

    return (
        <div className="bg-white dark:bg-[#0F172A] border-b border-gray-200 dark:border-slate-800 p-4 md:px-6 flex flex-col lg:flex-row justify-between gap-4 flex-shrink-0 min-w-0 w-full">

            {/* Mobile and tablet toolbar */}
            <div className="flex lg:hidden flex-col gap-3 w-full min-w-0">
                <div className="flex items-center bg-gray-50 dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-700 p-1 w-full min-w-0">
                    <button onClick={() => shiftPeriod(-1)} className={cn(navBtn, 'p-2 min-w-[40px]')}><IconLeft className="w-4 h-4" /></button>
                    <div className="flex-1 text-center font-semibold text-xs sm:text-sm px-2 text-gray-900 dark:text-slate-200 select-none truncate min-w-0">{periodLabel}</div>
                    <button onClick={() => shiftPeriod(1)} className={cn(navBtn, 'p-2 min-w-[40px]')}><IconRight className="w-4 h-4" /></button>
                </div>
                <div className="flex gap-2 w-full min-w-0">
                    <button onClick={handleJumpToday} className="flex-1 px-2 py-2 min-h-[44px] text-xs font-bold bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300 rounded-xl transition-colors border border-gray-200 dark:border-slate-700 truncate">Today</button>
                    <ViewToggle className="flex-1 min-w-0" />
                </div>
                <div className="flex flex-wrap gap-2 w-full min-w-0">
                    <StatsFilter />
                </div>
            </div>

            {/* Desktop toolbar */}
            <div className="hidden lg:flex flex-wrap items-center gap-4 w-full justify-between min-w-0">
                <div className="flex flex-wrap items-center gap-4 min-w-0">
                    <div className="flex items-center bg-gray-50 dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-700 p-1 flex-shrink-0">
                        <button onClick={() => shiftPeriod(-1)} className={cn(navBtn, 'p-1.5')}><IconLeft className="w-4 h-4" /></button>
                        <div className="font-semibold text-sm px-4 text-gray-900 dark:text-slate-200 select-none whitespace-nowrap">{periodLabel}</div>
                        <button onClick={() => shiftPeriod(1)} className={cn(navBtn, 'p-1.5')}><IconRight className="w-4 h-4" /></button>
                    </div>
                    <button onClick={handleJumpToday} className="px-4 py-2 min-h-[36px] text-xs font-bold bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300 rounded-xl transition-colors border border-gray-200 dark:border-slate-700 whitespace-nowrap flex-shrink-0">Today</button>
                    <ViewToggle className="flex-shrink-0" />
                </div>
                <div className="flex flex-wrap gap-2 min-w-0">
                    <StatsFilter />
                </div>
            </div>
        </div>
    );
}
