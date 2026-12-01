import { IconBan, IconCheck } from './icons';
import { cn } from './utils';
import type { ToastMessage } from './types';


export function ToastStack({ toasts }: { toasts: ToastMessage[] }) {
    return (
        <div className="fixed top-6 right-6 z-[9999] flex flex-col gap-2 pointer-events-none w-full max-w-sm px-4 sm:px-0">
            {toasts.map(t => (
                <div key={t.id} className={cn(
                    'px-4 py-3 rounded-xl shadow-xl text-sm font-semibold flex items-center gap-2 pointer-events-auto transition-all animate-in slide-in-from-top-2 border',
                    t.type === 'error' ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-200 dark:border-red-900' :
                        t.type === 'success' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-900' :
                            'bg-white text-gray-900 border-gray-200 dark:bg-slate-900 dark:text-white dark:border-slate-700'
                )}>
                    {t.type === 'error' ? <IconBan className="w-4 h-4 flex-shrink-0" /> : <IconCheck className="w-4 h-4 flex-shrink-0" />}
                    {t.message}
                </div>
            ))}
        </div>
    );
}
