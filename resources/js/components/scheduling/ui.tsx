import React from 'react';
import { IconX } from './icons';
import { cn } from './utils';
import { labelClass } from './constants';


type ModalShellProps = {
    children: React.ReactNode;
    z?: string;
    size?: string;
    padded?: boolean;
};


export function ModalShell({ children, z = 'z-50', size = 'sm:max-w-md', padded = false }: ModalShellProps) {
    return (
        <div className={cn('fixed inset-0 flex items-center justify-center p-3 sm:p-4 bg-black/40 dark:bg-slate-950/80 backdrop-blur-sm animate-in fade-in', z)}>
            <div className={cn(
                'bg-white dark:bg-[#0F172A] border sm:border-gray-200 dark:border-slate-800 rounded-2xl w-full h-full sm:h-auto sm:max-h-[90vh] shadow-2xl flex flex-col mt-auto sm:mt-0 min-w-0',
                size,
                padded && 'p-4 sm:p-6'
            )}>
                {children}
            </div>
        </div>
    );
}

export function ModalHeader({ title, subtitle, onClose }: { title: React.ReactNode; subtitle?: string; onClose: () => void }) {
    return (
        <div className="p-4 sm:p-5 border-b border-gray-200 dark:border-slate-800 flex justify-between items-center bg-gray-50 dark:bg-[#1E293B] rounded-t-2xl min-w-0 flex-shrink-0">
            <div className="min-w-0 pr-4 flex-1">
                <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white truncate w-full flex items-center gap-2">{title}</h2>
                {subtitle && <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5 truncate w-full">{subtitle}</p>}
            </div>
            <button onClick={onClose} className="text-gray-500 dark:text-slate-500 hover:bg-gray-200 dark:hover:bg-slate-700 hover:text-gray-900 dark:hover:text-white p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full transition-colors cursor-pointer flex-shrink-0">
                <IconX className="w-5 h-5" />
            </button>
        </div>
    );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="min-w-0">
            <label className={labelClass}>{label}</label>
            {children}
        </div>
    );
}

export function ErrorBox({ message }: { message: string }) {
    if (!message) {
        return null;
    }

    return <p className="text-xs font-bold text-red-500 dark:text-red-400 mt-2 p-3 bg-red-50 dark:bg-red-900/20 rounded-xl whitespace-normal">{message}</p>;
}
