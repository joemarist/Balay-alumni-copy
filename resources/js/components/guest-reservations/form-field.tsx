import type { ReactNode } from 'react';

// Input style used by almost every field in the guest pages
export const inputClass =
    'w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-700 placeholder:text-neutral-400 focus:border-[#6B1E28] focus:outline-none';

// Add this on a select while nothing is chosen so the placeholder looks gray
export const emptySelectClass = 'text-neutral-400';

const defaultLabelClass =
    'mb-1.5 block text-sm font-medium text-neutral-700';

type FormFieldProps = {
    label: string;
    children: ReactNode;
    className?: string;
    labelClassName?: string;
    required?: boolean;
};

export function FormField({
    label,
    children,
    className,
    labelClassName = defaultLabelClass,
    required = false,
}: FormFieldProps) {
    return (
        <div className={className}>
            <label className={labelClassName}>
                {label}
                {required && <span className="ml-0.5 text-red-500">*</span>}
            </label>
            {children}
        </div>
    );
}
