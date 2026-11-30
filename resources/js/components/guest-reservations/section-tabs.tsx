import { Building2, Gift, KeyRound } from 'lucide-react';
import type { GuestSection } from '@/hooks/use-guest-deep-link';

type Props = {
    activeSection: GuestSection;
    onChange: (section: GuestSection) => void;
};

// shortLabel shows on mobile, label shows from the sm breakpoint up
const tabs = [
    { id: 'venues', icon: Building2, shortLabel: 'Venues', label: 'Venues' },
    {
        id: 'packages',
        icon: Gift,
        shortLabel: 'Packages',
        label: 'Event Packages',
    },
    {
        id: 'tracking',
        icon: KeyRound,
        shortLabel: 'Track',
        label: 'Track & Payment Proof',
    },
] as const;

export function SectionTabs({ activeSection, onChange }: Props) {
    return (
        <div className="grid w-full grid-cols-3 gap-1 rounded-2xl border border-[#eadfd9] bg-white p-1.5 shadow-2xs sm:inline-flex sm:w-auto sm:gap-1.5">
            {tabs.map(({ id, icon: Icon, shortLabel, label }) => (
                <button
                    key={id}
                    type="button"
                    onClick={() => onChange(id)}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition-all duration-200 sm:gap-2 sm:px-4 sm:text-sm ${
                        activeSection === id
                            ? 'bg-[#6B1E28] text-white shadow-sm'
                            : 'text-neutral-600 hover:bg-[#fcf8f5] hover:text-[#6B1E28]'
                    }`}
                >
                    <Icon className="size-3.5 shrink-0 sm:size-4" />
                    {shortLabel === label ? (
                        <span>{label}</span>
                    ) : (
                        <>
                            <span className="sm:hidden">{shortLabel}</span>
                            <span className="hidden sm:inline">{label}</span>
                        </>
                    )}
                </button>
            ))}
        </div>
    );
}
