import type { ReactNode } from 'react';
import { ArrowRight, Building2, Check, Clock } from 'lucide-react';
import { formatPesoShort } from '@/lib/guest-booking-utils';
import type { GuestEventPackage } from '@/lib/guest-store';

type Props = {
    pkg: GuestEventPackage;
    onSelect: (pkg: GuestEventPackage) => void;
};

// Section title used inside the card (Curated Inclusions, Eligible Spaces, ...)
function CardLabel({
    children,
    isStandard,
}: {
    children: ReactNode;
    isStandard: boolean;
}) {
    return (
        <p
            className={`text-[10px] font-bold uppercase tracking-[0.18em] ${
                isStandard ? 'text-[#f7d8d8]' : 'text-[#8c6e73]'
            }`}
        >
            {children}
        </p>
    );
}

export function PackageCard({ pkg, onSelect }: Props) {
    const isStandard = pkg.type === 'Standard';
    const isPremium = pkg.type === 'Premium';

    return (
        <article
            onClick={() => onSelect(pkg)}
            className={`group relative flex cursor-pointer flex-col justify-between rounded-3xl border p-5 transition-all duration-300 hover:-translate-y-2 sm:p-7 ${
                isStandard
                    ? 'border-[#7d1933] bg-gradient-to-b from-[#7d1933] via-[#65142a] to-[#470e1d] text-white shadow-[0_24px_55px_rgba(125,25,51,0.24)] hover:shadow-[0_30px_65px_rgba(125,25,51,0.32)]'
                    : isPremium
                      ? 'border-[#d8c7be] bg-gradient-to-b from-white via-[#faf6f3] to-[#f2e9e4] text-[#32191e] shadow-[0_14px_35px_rgba(50,25,30,0.07)] hover:border-[#b89b8e] hover:shadow-2xl'
                      : 'border-[#eadfd9] bg-gradient-to-b from-white to-[#fcf8f5] text-[#32191e] shadow-[0_14px_35px_rgba(50,25,30,0.05)] hover:border-[#d5b8bc] hover:shadow-2xl'
            }`}
        >
            {pkg.popular && (
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-to-r from-[#f6d5c9] to-[#eab8bf] px-4 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#4e0f20] shadow-md">
                    ✦ Most Loved Choice
                </span>
            )}

            <div>
                {/* Tier and duration */}
                <div className="flex items-center justify-between gap-2">
                    <span
                        className={`inline-flex items-center rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] ${
                            isStandard
                                ? 'bg-white/15 text-[#fce4e6]'
                                : isPremium
                                  ? 'bg-[#32191e] text-[#f5e1da]'
                                  : 'bg-[#F7E3E0] text-[#7d1933]'
                        }`}
                    >
                        {pkg.type} Tier
                    </span>
                    <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            isStandard ? 'text-[#f7d8d8]' : 'text-[#8c6e73]'
                        }`}
                    >
                        <Clock size={13} />
                        {pkg.included_duration_hours} Hours Included
                    </span>
                </div>

                {/* Name and description */}
                <h3 className="mt-4 font-serif text-2xl font-semibold sm:text-3xl">
                    {pkg.name}
                </h3>
                <p
                    className={`mt-2.5 text-sm leading-6 lg:min-h-[60px] ${
                        isStandard ? 'text-white/80' : 'text-[#765f63]'
                    }`}
                >
                    {pkg.description}
                </p>

                {/* Price */}
                <div
                    className={`mt-5 rounded-2xl border p-4 ${
                        isStandard
                            ? 'border-white/15 bg-white/10'
                            : 'border-[#eadfd9] bg-white/80'
                    }`}
                >
                    <p
                        className={`text-[10px] font-bold uppercase tracking-[0.18em] ${
                            isStandard ? 'text-white/70' : 'text-[#8c6e73]'
                        }`}
                    >
                        Package Investment
                    </p>
                    <div className="mt-1 flex items-baseline gap-1.5">
                        <span
                            className={`font-serif text-3xl font-bold sm:text-4xl ${
                                isStandard ? 'text-white' : 'text-[#7d1933]'
                            }`}
                        >
                            {formatPesoShort(pkg.price)}
                        </span>
                        <span
                            className={`text-xs ${
                                isStandard ? 'text-white/65' : 'text-[#8c6e73]'
                            }`}
                        >
                            all-in starting rate
                        </span>
                    </div>
                </div>

                {/* Inclusions */}
                <div className="mt-6">
                    <CardLabel isStandard={isStandard}>
                        Curated Inclusions
                    </CardLabel>
                    <ul className="mt-3 space-y-2.5 text-sm">
                        {pkg.features.map((feature) => (
                            <li
                                key={feature}
                                className="flex items-start gap-2.5"
                            >
                                <span
                                    className={`mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-full ${
                                        isStandard
                                            ? 'bg-white/20 text-emerald-300'
                                            : 'bg-emerald-100 text-emerald-700'
                                    }`}
                                >
                                    <Check size={11} strokeWidth={3} />
                                </span>
                                <span
                                    className={
                                        isStandard
                                            ? 'text-white/90'
                                            : 'text-[#32191e]'
                                    }
                                >
                                    {feature}
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Eligible venues */}
                <div className="mt-6 border-t border-current/10 pt-4">
                    <CardLabel isStandard={isStandard}>Eligible Spaces</CardLabel>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                        {pkg.venues.map((venue) => (
                            <span
                                key={venue.id}
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
                                    isStandard
                                        ? 'bg-white/15 text-white'
                                        : 'border border-[#eadfd9] bg-white text-[#6B1E28]'
                                }`}
                            >
                                <Building2 size={11} />
                                {venue.name}
                            </span>
                        ))}
                    </div>
                </div>

                {/* Add-ons preview */}
                {pkg.addons.length > 0 && (
                    <div className="mt-5 border-t border-current/10 pt-4">
                        <CardLabel isStandard={isStandard}>
                            Bespoke Add-ons
                        </CardLabel>
                        <div className="mt-2 space-y-1.5 text-xs">
                            {pkg.addons.map((addon) => (
                                <div
                                    key={addon.name}
                                    className="flex items-center justify-between"
                                >
                                    <span
                                        className={
                                            isStandard
                                                ? 'text-white/80'
                                                : 'text-[#765f63]'
                                        }
                                    >
                                        + {addon.name}
                                    </span>
                                    <span className="font-semibold">
                                        {formatPesoShort(addon.price)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Button */}
            <div className="mt-7 pt-2">
                <button
                    type="button"
                    disabled={!pkg.available}
                    onClick={(event) => {
                        event.stopPropagation();
                        onSelect(pkg);
                    }}
                    className={`flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl text-sm font-bold transition-all duration-200 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${
                        isStandard
                            ? 'bg-white text-[#7d1933] shadow-lg hover:bg-[#fcf8f5]'
                            : 'bg-[#7d1933] text-white shadow-md shadow-[#7d1933]/15 hover:bg-[#5e1227]'
                    }`}
                >
                    <span>Select {pkg.name}</span>
                    <ArrowRight
                        size={15}
                        className="transition-transform duration-200 group-hover:translate-x-1"
                    />
                </button>
            </div>
        </article>
    );
}
