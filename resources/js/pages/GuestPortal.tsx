import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    Building2,
    Coffee,
} from 'lucide-react';
import { GuestHeader } from '@/components/guest-header';
import { useGuestSession } from '@/lib/guest-store';
import guestRoutes from '@/routes/guest';

export default function GuestPortal() {
    const { session } = useGuestSession();

    return (
        <>
            <Head title="Guest Portal" />
            <div className="flex min-h-svh flex-col overflow-x-hidden bg-[#fcf8f5] text-[#27191b]">
                <GuestHeader />

                <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-6 sm:max-w-xl sm:px-6 md:max-w-4xl md:py-10 lg:max-w-5xl">
                    {/* Simple, Calm Greeting */}
                    <div className="text-center animate-in fade-in slide-in-from-bottom-2 duration-400">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8c6e73] sm:text-xs">
                            Hi, {session.name || 'Guest'}
                        </p>
                        <h1 className="mt-1.5 font-serif text-2xl font-semibold text-[#32191e] sm:text-3xl lg:text-4xl">
                            Choose a service
                        </h1>
                        <p className="mt-1 text-xs text-[#765f63] sm:text-sm">
                            Select an option below to get started.
                        </p>
                    </div>

                    {/* 2 Clean Option Cards: Stacked on Phone (grid-cols-1), Side-by-Side on Website (md:grid-cols-2) */}
                    <div className="mt-5 grid grid-cols-1 gap-4 sm:mt-7 md:mt-8 md:grid-cols-2 md:gap-6">
                        {/* OPTION 1: VENUE */}
                        <Link
                            href={guestRoutes.reservations()}
                            className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#eadfd9] bg-white p-3.5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#7d1933]/40 hover:shadow-xl active:scale-[0.99] animate-in fade-in slide-in-from-bottom-3 duration-500 sm:p-5"
                        >
                            <div className="relative h-36 w-full overflow-hidden rounded-2xl bg-[#2d171d] sm:h-48 lg:h-56">
                                <img
                                    src="/images/venue/venue-functionhall.png"
                                    alt="Venue Reservations"
                                    className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
                                <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-[#7d1933] shadow-xs">
                                    <Building2 size={13} />
                                    Venue
                                </span>
                            </div>

                            <div className="mt-3.5 flex items-center justify-between gap-3 px-1 sm:mt-4">
                                <div className="min-w-0">
                                    <h2 className="font-serif text-lg font-semibold text-[#32191e] sm:text-2xl">
                                        Venue Reservations
                                    </h2>
                                    <p className="mt-0.5 text-xs text-[#765f63] sm:text-sm">
                                        Book a function hall, conference room, or package
                                    </p>
                                </div>
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#7d1933] text-white shadow-sm transition-transform duration-300 group-hover:translate-x-0.5 sm:size-11">
                                    <ArrowRight size={18} />
                                </span>
                            </div>
                        </Link>

                        {/* OPTION 2: CAFÉ */}
                        <Link
                            href={guestRoutes.cafe()}
                            className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#eadfd9] bg-white p-3.5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#254d38]/40 hover:shadow-xl active:scale-[0.99] animate-in fade-in slide-in-from-bottom-4 duration-500 sm:p-5"
                        >
                            <div className="relative h-36 w-full overflow-hidden rounded-2xl bg-[#1b2a22] sm:h-48 lg:h-56">
                                <img
                                    src="/images/cafe/cappuccino.jpg"
                                    alt="Balay Café"
                                    className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
                                <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-[#254d38] shadow-xs">
                                    <Coffee size={13} />
                                    Café
                                </span>
                            </div>

                            <div className="mt-3.5 flex items-center justify-between gap-3 px-1 sm:mt-4">
                                <div className="min-w-0">
                                    <h2 className="font-serif text-lg font-semibold text-[#32191e] sm:text-2xl">
                                        Balay Café
                                    </h2>
                                    <p className="mt-0.5 text-xs text-[#765f63] sm:text-sm">
                                        Order coffee, pastries, and fresh meals
                                    </p>
                                </div>
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#254d38] text-white shadow-sm transition-transform duration-300 group-hover:translate-x-0.5 sm:size-11">
                                    <ArrowRight size={18} />
                                </span>
                            </div>
                        </Link>
                    </div>
                </main>
            </div>
        </>
    );
}
