import { KeyRound, Search, X } from 'lucide-react';
import type { GuestReservationRequest } from '@/lib/guest-store';
import { ReservationTicket } from './reservation-ticket';

type Props = {
    tokenQuery: string;
    onTokenQueryChange: (value: string) => void;
    reservations: GuestReservationRequest[];
    isSearching: boolean;
    copiedToken: string | null;
    onCopyToken: (token: string) => void;
    onSubmitProof: (reservation: GuestReservationRequest) => void;
};

// Track tab: token search, results stay hidden until something is typed
export function TrackingSection({
    tokenQuery,
    onTokenQueryChange,
    reservations,
    isSearching,
    copiedToken,
    onCopyToken,
    onSubmitProof,
}: Props) {
    const hasQuery = tokenQuery.trim() !== '';

    return (
        <div className="mx-auto flex max-w-4xl flex-col gap-6 animate-in fade-in slide-in-from-bottom-3 duration-400">
            {/* Token search box */}
            <div className="rounded-3xl border border-[#eadfd9] bg-white p-5 shadow-sm sm:p-8">
                <div className="flex flex-col gap-4">
                    <div className="flex items-start gap-3 sm:items-center">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#F7E3E0] text-[#7d1933] sm:size-11">
                            <KeyRound size={20} />
                        </span>
                        <div>
                            <h2 className="font-serif text-xl font-bold text-[#32191e] sm:text-2xl">
                                Guest Reservation Lookup
                            </h2>
                            <p className="text-xs text-[#765f63] sm:text-sm">
                                Type or paste your full Guest Access Token or
                                Booking Reference below to view your reservation
                                ticket and submit payment proof.
                            </p>
                        </div>
                    </div>

                    <div className="relative mt-1">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8c6e73] sm:left-4 sm:size-5" />
                        <input
                            type="text"
                            autoFocus
                            value={tokenQuery}
                            onChange={(e) => onTokenQueryChange(e.target.value)}
                            placeholder="Type or paste your Guest Access Token (e.g. gst_res_...)"
                            className="h-12 w-full rounded-2xl border border-[#d8bec2] bg-[#fcf8f5] pl-10 pr-10 font-mono text-xs text-[#27191b] shadow-2xs transition placeholder:font-sans focus:border-[#7d1933] focus:bg-white focus:outline-none sm:pl-12 sm:text-sm"
                        />
                        {tokenQuery && (
                            <button
                                type="button"
                                onClick={() => onTokenQueryChange('')}
                                className="absolute right-3.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600"
                            >
                                <X className="size-4" />
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Searching */}
            {hasQuery && isSearching && (
                <div className="rounded-3xl border border-[#eadfd9] bg-white p-10 text-center animate-in fade-in duration-200">
                    <p className="font-serif text-lg font-semibold text-[#32191e]">
                        Searching...
                    </p>
                </div>
            )}

            {/* No match */}
            {hasQuery && !isSearching && reservations.length === 0 && (
                <div className="rounded-3xl border border-[#eadfd9] bg-white p-10 text-center animate-in fade-in duration-200">
                    <KeyRound className="mx-auto mb-2.5 size-8 text-[#8c6e73]" />
                    <p className="font-serif text-lg font-semibold text-[#32191e]">
                        No reservation found for &ldquo;{tokenQuery}&rdquo;
                    </p>
                    <p className="mt-1 text-xs text-[#765f63] sm:text-sm">
                        Please enter your complete Guest Access Token or Booking
                        Reference.
                    </p>
                </div>
            )}

            {/* Results */}
            {hasQuery && !isSearching && reservations.length > 0 && (
                <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    {reservations.map((reservation) => (
                        <ReservationTicket
                            key={reservation.id}
                            reservation={reservation}
                            copiedToken={copiedToken}
                            onCopyToken={onCopyToken}
                            onSubmitProof={onSubmitProof}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
