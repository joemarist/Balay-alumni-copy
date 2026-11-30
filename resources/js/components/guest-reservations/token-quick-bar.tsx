import { KeyRound, Search } from 'lucide-react';

type Props = {
    value: string;
    onChange: (value: string) => void;
};

// Quick token field shown on the Venues and Packages tabs
export function TokenQuickBar({ value, onChange }: Props) {
    return (
        <div className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-[#eadfd9] bg-white px-4 py-3 shadow-2xs sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#F7E3E0] text-[#7d1933]">
                    <KeyRound size={15} />
                </span>
                <p className="text-xs font-medium text-[#4b2f34] sm:text-sm">
                    Have a tracking token? Paste it here to view your reservation
                    details or submit payment proof.
                </p>
            </div>
            <div className="relative w-full sm:w-80">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8c6e73]" />
                <input
                    type="text"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder="Have a tracking token? Paste here..."
                    className="h-9 w-full rounded-xl border border-[#eadfd9] bg-[#fcf8f5] pl-9 pr-3 text-xs text-[#27191b] placeholder:text-[#8c6e73] focus:border-[#7d1933] focus:bg-white focus:outline-none"
                />
            </div>
        </div>
    );
}
