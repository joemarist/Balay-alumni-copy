//guest-header.tsx
import { Link, usePage } from '@inertiajs/react';
import {
    Building2,
    ChevronDown,
    Coffee,
    Home,
    LayoutGrid,
    Leaf,
    LogIn,
    UserCheck,
} from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useGuestSession } from '@/lib/guest-store';
import { home, login } from '@/routes';
import guestRoutes from '@/routes/guest';

export function GuestHeader({
    rightSlot,
}: {
    rightSlot?: React.ReactNode;
}) {
    const page = usePage();
    const { session } = useGuestSession();

    const currentPath = page.url.split('?')[0];
    const isPortal =
        currentPath === '/guest/portal' || currentPath === '/guest';
    const isReservations = currentPath.startsWith('/guest/reservations');
    const isCafe = currentPath.startsWith('/guest/cafe');

    return (
        <header className="sticky top-0 z-40 border-b border-[#eadfd9] bg-[#fcf8f5]/95 backdrop-blur-md">
            <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-6 lg:px-8">
                {/* Brand Logo */}
                <Link
                    href={guestRoutes.portal()}
                    className="flex min-w-0 shrink-0 items-center gap-2.5 text-left"
                >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#7d1933] text-white shadow-sm sm:size-9">
                        <Leaf size={16} />
                    </span>
                    <span className="leading-none">
                        <strong className="block font-serif text-sm text-[#32191e] sm:text-base">
                            Balay Alumni
                        </strong>
                        <small className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.2em] text-[#8c6e73]">
                            Guest Portal
                        </small>
                    </span>
                </Link>

                {/* Desktop Navigation Pills (Centered on md+ when inside Venues or Café) */}
                {!isPortal && (
                    <nav className="hidden items-center gap-1 rounded-full border border-[#eadfd9] bg-white p-1 shadow-2xs md:flex">
                        <Link
                            href={guestRoutes.portal()}
                            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-[#725b5e] transition hover:text-[#7d1933]"
                        >
                            <LayoutGrid size={13} />
                            <span>Home</span>
                        </Link>
                        <Link
                            href={guestRoutes.reservations()}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                                isReservations
                                    ? 'bg-[#7d1933] text-white shadow-xs'
                                    : 'text-[#725b5e] hover:text-[#7d1933]'
                            }`}
                        >
                            <Building2 size={13} />
                            <span>Venue</span>
                        </Link>
                        <Link
                            href={guestRoutes.cafe()}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                                isCafe
                                    ? 'bg-[#7d1933] text-white shadow-xs'
                                    : 'text-[#725b5e] hover:text-[#7d1933]'
                            }`}
                        >
                            <Coffee size={13} />
                            <span>Café</span>
                        </Link>
                    </nav>
                )}

                {/* Top-Right Guest Name Button with Sign-In Dropdown */}
                <div className="flex shrink-0 items-center gap-2">
                    {rightSlot}

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button
                                type="button"
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#e6d1d4] bg-white px-3 py-1.5 text-xs font-medium text-[#4b2f34] shadow-2xs transition hover:border-[#7d1933] hover:text-[#7d1933] focus:outline-none active:scale-95 sm:px-3.5"
                            >
                                <UserCheck
                                    size={13}
                                    className="shrink-0 text-[#7d1933]"
                                />
                                <span className="max-w-24 truncate font-semibold sm:max-w-28">
                                    {session.name || 'Guest'}
                                </span>
                                <ChevronDown
                                    size={13}
                                    className="shrink-0 text-[#8c6e73]"
                                />
                            </button>
                        </DropdownMenuTrigger>

                        <DropdownMenuContent
                            align="end"
                            className="w-52 rounded-2xl border-[#eadfd9] bg-white p-1.5 shadow-xl"
                        >
                            <DropdownMenuLabel className="px-2.5 py-1.5 font-normal">
                                <p className="text-xs font-bold text-[#32191e]">
                                    Signed in as {session.name || 'Guest'}
                                </p>
                                <p className="text-[11px] text-[#8c6e73]">
                                    Guest QR Session
                                </p>
                            </DropdownMenuLabel>

                            <DropdownMenuSeparator className="bg-[#f0e4e1]" />

                            <DropdownMenuItem asChild>
                                <Link
                                    href={login()}
                                    className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-[#32191e] transition hover:bg-[#fff6f5] hover:text-[#7d1933]"
                                >
                                    <LogIn
                                        size={14}
                                        className="text-[#7d1933]"
                                    />
                                    <span>Sign In</span>
                                </Link>
                            </DropdownMenuItem>

                            <DropdownMenuSeparator className="bg-[#f0e4e1]" />

                            <DropdownMenuItem asChild>
                                <Link
                                    href={home()}
                                    className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-[#765f63] transition hover:bg-neutral-50 hover:text-[#32191e]"
                                >
                                    <Home size={14} />
                                    <span>Back to Welcome Page</span>
                                </Link>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>

            {/* Mobile Touch-Friendly Navigation Bar (Visible on phones/small tablets when inside Venues or Café) */}
            {!isPortal && (
                <div className="border-t border-[#f0e4e1] bg-white/80 px-3 py-2 md:hidden">
                    <nav className="mx-auto grid max-w-md grid-cols-3 gap-1 rounded-full border border-[#eadfd9] bg-[#fcf8f5] p-1">
                        <Link
                            href={guestRoutes.portal()}
                            className="inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-semibold text-[#725b5e] transition active:scale-95 hover:text-[#7d1933]"
                        >
                            <LayoutGrid size={13} />
                            <span>Home</span>
                        </Link>
                        <Link
                            href={guestRoutes.reservations()}
                            className={`inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-semibold transition active:scale-95 ${
                                isReservations
                                    ? 'bg-[#7d1933] text-white shadow-xs'
                                    : 'text-[#725b5e] hover:text-[#7d1933]'
                            }`}
                        >
                            <Building2 size={13} />
                            <span>Venue</span>
                        </Link>
                        <Link
                            href={guestRoutes.cafe()}
                            className={`inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-semibold transition active:scale-95 ${
                                isCafe
                                    ? 'bg-[#7d1933] text-white shadow-xs'
                                    : 'text-[#725b5e] hover:text-[#7d1933]'
                            }`}
                        >
                            <Coffee size={13} />
                            <span>Café</span>
                        </Link>
                    </nav>
                </div>
            )}
        </header>
    );
}
