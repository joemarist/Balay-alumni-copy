import { Check } from 'lucide-react';

const steps = [
    { number: 1 as const, label: 'Details' },
    { number: 2 as const, label: 'Date & Time' },
    { number: 3 as const, label: 'Confirm' },
];

export function Stepper({ step }: { step: 1 | 2 | 3 }) {
    return (
        <div className="flex flex-wrap items-center gap-1.5 text-xs sm:gap-2 sm:text-sm">
            {steps.map((s, index) => (
                <div
                    key={s.number}
                    className="flex items-center gap-1.5 sm:gap-2"
                >
                    <div className="flex items-center gap-1.5">
                        <span
                            className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-colors duration-300 sm:text-xs ${
                                step > s.number
                                    ? 'bg-emerald-500 text-white'
                                    : step === s.number
                                      ? 'bg-[#6B1E28] text-white'
                                      : 'bg-neutral-100 text-neutral-400'
                            }`}
                        >
                            {step > s.number ? (
                                <Check className="size-3" />
                            ) : (
                                s.number
                            )}
                        </span>
                        <span
                            className={
                                step === s.number
                                    ? 'font-medium text-[#3A1A1F]'
                                    : 'text-neutral-400'
                            }
                        >
                            {s.label}
                        </span>
                    </div>
                    {index < steps.length - 1 && (
                        <span className="h-px w-3 bg-neutral-200 sm:w-6" />
                    )}
                </div>
            ))}
        </div>
    );
}
