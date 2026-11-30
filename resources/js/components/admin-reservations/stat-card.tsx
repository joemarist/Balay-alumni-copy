import type { LucideIcon } from 'lucide-react';

type Props = {
    icon: LucideIcon;
    label: string;
    value: number;
    hint: string;
    iconClassName: string;
    valueClassName?: string;
    hintClassName?: string;
};

// One KPI card at the top of the page
export function StatCard({
    icon: Icon,
    label,
    value,
    hint,
    iconClassName,
    valueClassName = 'text-neutral-900 dark:text-neutral-100',
    hintClassName = 'text-neutral-400',
}: Props) {
    return (
        <div className="flex items-center gap-3.5 rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-sm sm:p-5 dark:border-neutral-800 dark:bg-neutral-900">
            <div
                className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${iconClassName}`}
            >
                <Icon className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    {label}
                </p>
                <p className={`text-xl font-bold sm:text-2xl ${valueClassName}`}>
                    {value}
                </p>
                <p className={`truncate text-xs ${hintClassName}`}>{hint}</p>
            </div>
        </div>
    );
}
