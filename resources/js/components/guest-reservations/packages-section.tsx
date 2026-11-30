import { Sparkles } from 'lucide-react';
import { GUEST_PACKAGES, type GuestEventPackage } from '@/lib/guest-store';
import { PackageCard } from './package-card';

type Props = {
    onSelect: (pkg: GuestEventPackage) => void;
};

// Packages tab: intro text and the package grid
export function PackagesSection({ onSelect }: Props) {
    return (
        <div className="animate-in fade-in slide-in-from-bottom-3 duration-500">
            <div className="mx-auto mb-8 max-w-2xl text-center sm:mb-10">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e3c6cb] bg-white px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#7d1933] shadow-2xs sm:text-[11px]">
                    <Sparkles size={12} />
                    All-Inclusive Hospitality
                </span>
                <h2 className="mt-3 font-serif text-2xl font-semibold text-[#32191e] sm:text-4xl">
                    Signature Event Collections
                </h2>
                <p className="mt-2 text-xs leading-6 text-[#765f63] sm:text-sm">
                    Thoughtfully curated packages combining our premier venues,
                    dedicated event coordinators, bespoke styling, and culinary
                    service.
                </p>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:gap-7 lg:grid-cols-3 lg:items-stretch">
                {GUEST_PACKAGES.map((pkg) => (
                    <PackageCard key={pkg.id} pkg={pkg} onSelect={onSelect} />
                ))}
            </div>
        </div>
    );
}
