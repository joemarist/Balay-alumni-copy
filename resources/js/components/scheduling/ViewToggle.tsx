import { useScheduling } from './SchedulingContext';
import { cn } from './utils';
import type { ViewMode } from './types';


export function ViewToggle({ className }: { className?: string }) {
    const { viewMode, setViewMode } = useScheduling();

    return (
        <div className={cn('flex bg-gray-50 dark:bg-slate-900 p-1 rounded-xl border border-gray-200 dark:border-slate-700', className)}>
            {(['week', 'month'] as ViewMode[]).map(mode => (
                <button
                    key={mode}
                    onClick={() => setViewMode(mode)}
                    className={cn(
                        'flex-1 lg:flex-none px-2 lg:px-4 py-1.5 min-h-[36px] text-xs font-bold rounded-lg transition-all truncate capitalize',
                        viewMode === mode ? 'bg-white dark:bg-slate-700 text-gray-900 dark:text-white shadow' : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200'
                    )}
                >
                    {mode}
                </button>
            ))}
        </div>
    );
}
