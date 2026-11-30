import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    ArrowUp,
    CalendarCheck,
    Check,
    ChevronDown,
    Coffee,
    Leaf,
    Menu,
    Star,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
    ensureGuestSession,
    GUEST_VENUES,
    setPendingGuestBooking,
    startNextGuestSession,
    type GuestEventPackage,
    type GuestPackageVenue,
} from '@/lib/guest-store';
import { dashboard, login } from '@/routes';
import guestRoutes from '@/routes/guest';
import type { Venue } from '@/types';

type WelcomeVenue = {
    id: number;
    name: string;
    description: string;
    category: 'Function Hall' | 'Conference' | 'Whole Venue';

    minimum_capacity_pax: number;
    maximum_capacity_pax: number;

    rate: string | number;
    minimum_booking_hours: number;
    extension_rate_per_hour: string | number;

    rate_duration: string;
    inclusions: string[];
    note: string | null;
    image: string | null;
    available: boolean;
};

type WelcomePackageVenue = {
    id: number;
    name: string;
    minimum_capacity_pax: number;
    maximum_capacity_pax: number;
    pivot: {
        extension_rate_per_hour: number | string;
    };
};

type WelcomePackageAddon = {
    name: string;
    price: number | string;
};

type WelcomePackage = {
    id: number;
    name: string;
    type: 'Basic' | 'Standard' | 'Premium';
    description: string | null;
    price: number | string;
    included_duration_hours: number;
    features: string[];
    addons: WelcomePackageAddon[];
    popular: boolean;
    available: boolean;
    venues: WelcomePackageVenue[];
};

type Props = {
    auth: {
        user?: {
            name?: string;
        } | null;
    };
    venues: WelcomeVenue[];
    packages: WelcomePackage[];
};

const nav = [
    ['Venues', 'venues'],
    ['Packages', 'packages'],
    ['Café', 'cafe'],
    ['Our story', 'story'],
    ['Contact', 'contact'],
] as const;

const menu = [
    [
        'Signature Espresso',
        'Rich double shot, house-roasted beans.',
        '₱95',
        'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?w=600&h=450&fit=crop&auto=format',
    ],
    [
        'Creamy Cappuccino',
        'Velvety microfoam with a bold base.',
        '₱120',
        'https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=600&h=450&fit=crop&auto=format',
    ],
    [
        'Butter Croissant',
        'Freshly baked, golden, and flaky.',
        '₱80',
        'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&h=450&fit=crop&auto=format',
    ],
    [
        'Pesto Pasta',
        'Al dente pasta with house-made pesto.',
        '₱195',
        'https://images.unsplash.com/photo-1555949258-eb67b1ef0ceb?w=600&h=450&fit=crop&auto=format',
    ],
];

function RevealOnScroll({
    children,
    className = '',
    delayMs = 0,
}: {
    children: React.ReactNode;
    className?: string;
    delayMs?: number;
}) {
    const ref = useRef<HTMLDivElement | null>(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el) {
            return;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setVisible(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.12 },
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    return (
        <div
            ref={ref}
            style={{ transitionDelay: `${delayMs}ms` }}
            className={`transition-all duration-700 ease-out ${
                visible
                    ? 'translate-y-0 opacity-100'
                    : 'translate-y-6 opacity-0'
            } ${className}`}
        >
            {children}
        </div>
    );
}

export default function Welcome() {
    const { auth, venues, packages } = usePage<Props>().props;

    const [open, setOpen] = useState(false);
    const [activeSection, setActiveSection] = useState<string>('home');
    const [scrolled, setScrolled] = useState(false);
    const [showBackToTop, setShowBackToTop] = useState(false);

    const isProgrammaticScrollRef = useRef(false);
    const scrollAnimationFrameRef = useRef<number | null>(null);

    const [selectedVenue, setSelectedVenue] =
        useState<WelcomeVenue | null>(null);
    const [selectedPackage, setSelectedPackage] =
        useState<WelcomePackage | null>(null);

    const cta = auth.user ? dashboard() : login();

    useEffect(() => {
        const sectionIds = [
            'home',
            'venues',
            'packages',
            'cafe',
            'story',
            'contact',
        ];

        const handleScroll = () => {
            const y = window.scrollY;
            setScrolled(y > 20);
            setShowBackToTop(y > 320);

            if (isProgrammaticScrollRef.current) {
                return;
            }

            const scrollPosition = y + 180;
            for (let i = sectionIds.length - 1; i >= 0; i--) {
                const id = sectionIds[i];
                const el = document.getElementById(id);
                if (el && el.offsetTop <= scrollPosition) {
                    setActiveSection(id);
                    break;
                }
            }
        };

        const cancelOnUserWheelOrTouch = () => {
            if (scrollAnimationFrameRef.current !== null) {
                cancelAnimationFrame(scrollAnimationFrameRef.current);
                scrollAnimationFrameRef.current = null;
                isProgrammaticScrollRef.current = false;
            }
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        window.addEventListener('wheel', cancelOnUserWheelOrTouch, {
            passive: true,
        });
        window.addEventListener('touchstart', cancelOnUserWheelOrTouch, {
            passive: true,
        });
        handleScroll();

        return () => {
            window.removeEventListener('scroll', handleScroll);
            window.removeEventListener('wheel', cancelOnUserWheelOrTouch);
            window.removeEventListener('touchstart', cancelOnUserWheelOrTouch);
            if (scrollAnimationFrameRef.current !== null) {
                cancelAnimationFrame(scrollAnimationFrameRef.current);
            }
        };
    }, []);

    const go = (id: string) => {
        setActiveSection(id);

        const headerOffset = 72; // matches h-18 sticky header
        const targetElement =
            id === 'home' ? null : document.getElementById(id);
        const rawTargetY =
            id === 'home'
                ? 0
                : targetElement
                  ? targetElement.getBoundingClientRect().top +
                    window.scrollY -
                    headerOffset
                  : 0;

        const maxScrollY =
            document.documentElement.scrollHeight - window.innerHeight;
        const targetY = Math.max(0, Math.min(rawTargetY, maxScrollY));
        const startY = window.scrollY;
        const distance = targetY - startY;

        if (Math.abs(distance) < 2) {
            return;
        }

        if (scrollAnimationFrameRef.current !== null) {
            cancelAnimationFrame(scrollAnimationFrameRef.current);
        }

        isProgrammaticScrollRef.current = true;
        // Scale duration smoothly between 550ms and 900ms based on scroll distance
        const duration = Math.min(
            900,
            Math.max(550, Math.abs(distance) * 0.45),
        );
        let startTime: number | null = null;

        const easeInOutCubic = (t: number): number =>
            t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

        const step = (timestamp: number) => {
            if (startTime === null) {
                startTime = timestamp;
            }
            const elapsed = timestamp - startTime;
            const progress = Math.min(1, elapsed / duration);
            const eased = easeInOutCubic(progress);

            window.scrollTo(0, startY + distance * eased);

            if (progress < 1) {
                scrollAnimationFrameRef.current = requestAnimationFrame(step);
            } else {
                scrollAnimationFrameRef.current = null;
                isProgrammaticScrollRef.current = false;
            }
        };

        scrollAnimationFrameRef.current = requestAnimationFrame(step);
    };

    const toGuestVenue = (venue: WelcomeVenue): Venue => ({
        id: venue.id,
        name: venue.name,
        description: venue.description,
        category: venue.category,
        minimum_capacity_pax: venue.minimum_capacity_pax,
        maximum_capacity_pax: venue.maximum_capacity_pax,
        rate: venue.rate,
        minimum_booking_hours: venue.minimum_booking_hours,
        extension_rate_per_hour: venue.extension_rate_per_hour,
        rate_duration: venue.rate_duration,
        inclusions: venue.inclusions ?? [],
        note: venue.note ?? undefined,
        image: venue.image || '/images/venue/venue-functionhall.png',
        available: venue.available,
    });

    const toGuestPackage = (pkg: WelcomePackage): GuestEventPackage => {
        const mappedVenues: GuestPackageVenue[] = (pkg.venues ?? []).map(
            (pkgVenue) => {
                const matchedWelcomeVenue = venues.find(
                    (v) =>
                        v.id === pkgVenue.id ||
                        v.name.toLowerCase() === pkgVenue.name.toLowerCase(),
                );
                const matchedFallbackVenue = GUEST_VENUES.find(
                    (v) =>
                        v.id === pkgVenue.id ||
                        v.name.toLowerCase() === pkgVenue.name.toLowerCase(),
                );

                const baseVenue: Venue = matchedWelcomeVenue
                    ? toGuestVenue(matchedWelcomeVenue)
                    : matchedFallbackVenue ?? {
                          id: pkgVenue.id,
                          name: pkgVenue.name,
                          category: 'Function Hall',
                          description: '',
                          minimum_capacity_pax: pkgVenue.minimum_capacity_pax,
                          maximum_capacity_pax: pkgVenue.maximum_capacity_pax,
                          rate: 0,
                          minimum_booking_hours: pkg.included_duration_hours,
                          extension_rate_per_hour: Number(
                              pkgVenue.pivot?.extension_rate_per_hour ?? 0,
                          ),
                          rate_duration: `${pkg.included_duration_hours} hours use`,
                          inclusions: [],
                          image: '/images/venue/venue-functionhall.png',
                          available: true,
                      };

                return {
                    ...baseVenue,
                    minimum_capacity_pax: pkgVenue.minimum_capacity_pax,
                    maximum_capacity_pax: pkgVenue.maximum_capacity_pax,
                    pivot: {
                        extension_rate_per_hour: Number(
                            pkgVenue.pivot?.extension_rate_per_hour ?? 0,
                        ),
                    },
                };
            },
        );

        return {
            id: pkg.id,
            name: pkg.name,
            type: pkg.type,
            price: Number(pkg.price),
            description: pkg.description ?? '',
            included_duration_hours: pkg.included_duration_hours,
            features: pkg.features ?? [],
            addons: (pkg.addons ?? []).map((addon) => ({
                name: addon.name,
                price: Number(addon.price),
            })),
            popular: pkg.popular,
            available: pkg.available,
            venues: mappedVenues,
        };
    };

    const handleBookVenue = (venue: WelcomeVenue) => {
        if (auth.user) {
            setSelectedVenue(null);
            router.visit('/venues');
            return;
        }

        ensureGuestSession();
        setPendingGuestBooking({
            type: 'venue',
            venue: toGuestVenue(venue),
        });
        setSelectedVenue(null);
        router.visit(
            guestRoutes.reservations.url({
                query: {
                    tab: 'venues',
                    bookVenue: venue.id,
                },
            }),
        );
    };

    const handleChoosePackage = (pkg: WelcomePackage) => {
        if (auth.user) {
            setSelectedPackage(null);
            router.visit('/event-packages');
            return;
        }

        ensureGuestSession();
        setPendingGuestBooking({
            type: 'package',
            pkg: toGuestPackage(pkg),
        });
        setSelectedPackage(null);
        router.visit(
            guestRoutes.reservations.url({
                query: {
                    tab: 'packages',
                    bookPackage: pkg.id,
                },
            }),
        );
    };
    const close = () => setOpen(false);

    return (
        <>
            <Head title="Venue, café, and memories" />
            <div className="min-h-screen overflow-x-hidden bg-[#fcf8f5] text-[#27191b]">
                {/* Sticky Top Header with Professional Pill Navigation */}
                <header
                    className={`sticky top-0 z-50 border-b backdrop-blur-md transition-all duration-300 ${
                        scrolled
                            ? 'border-[#e2d2cb] bg-[#fcf8f5]/95 shadow-sm'
                            : 'border-[#eadfd9] bg-[#fcf8f5]/90'
                    }`}
                >
                    <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 sm:px-8">
                        <button
                            onClick={() => go('home')}
                            className="group flex cursor-pointer items-center gap-3 text-left transition-transform duration-200 active:scale-95"
                        >
                            <span className="flex size-10 items-center justify-center rounded-xl bg-[#7d1933] text-white shadow-lg shadow-[#7d1933]/20 transition-transform duration-300 group-hover:scale-105">
                                <Leaf size={19} />
                            </span>
                            <span className="leading-none">
                                <strong className="block font-serif text-lg text-[#32191e]">
                                    Balay Alumni
                                </strong>
                                <small className="mt-1 block text-[9px] font-semibold uppercase tracking-[.24em] text-[#8c6e73]">
                                    Venue & café
                                </small>
                            </span>
                        </button>

                        {/* Animated Navigation Pill Bar */}
                        <nav className="hidden items-center gap-1 rounded-full border border-[#eadfd9] bg-white/85 p-1.5 text-sm font-medium shadow-2xs backdrop-blur-xs md:flex">
                            {nav.map(([label, id]) => {
                                const isActive = activeSection === id;
                                return (
                                    <button
                                        key={id}
                                        type="button"
                                        onClick={() => go(id)}
                                        className={`relative cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-300 ease-out active:scale-95 sm:text-sm ${
                                            isActive
                                                ? 'bg-[#7d1933] text-white shadow-md shadow-[#7d1933]/25'
                                                : 'text-[#725b5e] hover:bg-[#7d1933]/8 hover:text-[#7d1933]'
                                        }`}
                                    >
                                        {label}
                                    </button>
                                );
                            })}
                        </nav>

                        <div className="hidden items-center gap-3 sm:flex">
                            {auth.user ? (
                                <Link
                                    href={dashboard()}
                                    className="rounded-xl bg-[#7d1933] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#7d1933]/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#5e1227] active:scale-95"
                                >
                                    My dashboard
                                </Link>
                            ) : (
                                <Link
                                    href={login()}
                                    className="rounded-xl bg-[#7d1933] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#7d1933]/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#5e1227] active:scale-95"
                                >
                                    Sign in
                                </Link>
                            )}
                        </div>

                        <button
                            onClick={() => setOpen(!open)}
                            className="cursor-pointer rounded-lg p-2 text-[#7d1933] transition hover:bg-[#7d1933]/10 active:scale-90 md:hidden"
                            aria-label="Toggle navigation"
                        >
                            {open ? <X /> : <Menu />}
                        </button>
                    </div>

                    {open && (
                        <div className="border-t border-[#eadfd9] bg-[#fcf8f5] px-5 py-4 animate-in fade-in slide-in-from-top-2 duration-200 md:hidden">
                            <div className="flex flex-col gap-2 text-sm font-medium text-[#725b5e]">
                                {nav.map(([label, id]) => {
                                    const isActive = activeSection === id;
                                    return (
                                        <button
                                            key={id}
                                            type="button"
                                            onClick={() => {
                                                go(id);
                                                close();
                                            }}
                                            className={`cursor-pointer rounded-xl px-3.5 py-2.5 text-left font-semibold transition active:scale-98 ${
                                                isActive
                                                    ? 'bg-[#7d1933] text-white'
                                                    : 'hover:bg-[#7d1933]/8 hover:text-[#7d1933]'
                                            }`}
                                        >
                                            {label}
                                        </button>
                                    );
                                })}
                                <Link
                                    href={cta}
                                    onClick={close}
                                    className="mt-1 rounded-xl bg-[#7d1933] px-4 py-3 text-center font-semibold text-white shadow-md"
                                >
                                    {auth.user ? 'My dashboard' : 'Sign in'}
                                </Link>
                            </div>
                        </div>
                    )}
                </header>

                <main>
                    {/* FIT-TO-SCREEN HERO SECTION */}
                    <section
                        id="home"
                        className="relative flex min-h-[calc(100svh-4.5rem)] items-center overflow-hidden py-8 lg:h-[calc(100svh-4.5rem)] lg:py-6"
                    >
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_15%,#f1d5d4,transparent_35%),linear-gradient(135deg,#fcf8f5,#f5e9e6)]" />

                        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-8 px-5 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:gap-12">
                            {/* Left Hero Column */}
                            <div className="max-w-xl animate-in fade-in slide-in-from-bottom-4 duration-700">
                                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#dcb9bd] bg-white/70 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[.18em] text-[#7d1933] shadow-2xs backdrop-blur-xs">
                                    <Star size={13} fill="currentColor" /> Where
                                    alumni reunite
                                </div>

                                <h1 className="font-serif text-4xl font-semibold leading-[1.05] tracking-tight text-[#32191e] sm:text-5xl xl:text-6xl">
                                    Make room for{' '}
                                    <em className="font-normal text-[#9b4053]">
                                        meaningful
                                    </em>{' '}
                                    moments.
                                </h1>

                                <p className="mt-4 max-w-lg text-base leading-7 text-[#765f63] sm:text-lg">
                                    A warm space for celebrations,
                                    conversations, and the memories you will
                                    carry home. Plan your next gathering at
                                    Balay Alumni.
                                </p>

                                <div className="mt-6 flex flex-wrap gap-3">
                                    <Link
                                        href={
                                            auth.user
                                                ? dashboard()
                                                : guestRoutes.portal()
                                        }
                                        onClick={() => {
                                            if (!auth.user) {
                                                startNextGuestSession();
                                            }
                                        }}
                                        className="group inline-flex items-center gap-2 rounded-xl bg-[#7d1933] px-6 py-3 text-sm font-bold text-white shadow-xl shadow-[#7d1933]/20 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#5e1227] active:scale-95"
                                    >
                                        Reserve your space
                                        <ArrowRight
                                            size={16}
                                            className="transition-transform duration-300 group-hover:translate-x-1"
                                        />
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={() => go('venues')}
                                        className="group inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#cbaeb0] bg-white/60 px-6 py-3 text-sm font-bold text-[#7d1933] backdrop-blur-xs transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:shadow-md active:scale-95"
                                    >
                                        Explore venues
                                        <ChevronDown
                                            size={16}
                                            className="transition-transform duration-300 group-hover:translate-y-0.5"
                                        />
                                    </button>
                                </div>

                                <div className="mt-7 flex flex-wrap gap-8 border-t border-[#ddc9c7] pt-5">
                                    <div>
                                        <strong className="block font-serif text-2xl text-[#7d1933] sm:text-3xl">
                                            2,800+
                                        </strong>
                                        <span className="text-xs uppercase tracking-wide text-[#8c6e73]">
                                            events hosted
                                        </span>
                                    </div>
                                    <div>
                                        <strong className="block font-serif text-2xl text-[#7d1933] sm:text-3xl">
                                            15k+
                                        </strong>
                                        <span className="text-xs uppercase tracking-wide text-[#8c6e73]">
                                            happy alumni
                                        </span>
                                    </div>
                                    <div>
                                        <strong className="block font-serif text-2xl text-[#7d1933] sm:text-3xl">
                                            25
                                        </strong>
                                        <span className="text-xs uppercase tracking-wide text-[#8c6e73]">
                                            years of service
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Right Hero Image Column */}
                            <div className="relative mx-auto w-full max-w-2xl lg:pl-6 animate-in fade-in slide-in-from-right-6 duration-700">
                                <div className="overflow-hidden rounded-4xl shadow-2xl">
                                    <img
                                        src="https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=1200&h=1100&fit=crop&auto=format"
                                        alt="Warmly lit event venue prepared for a celebration"
                                        className="h-[320px] w-full object-cover transition-transform duration-700 ease-out hover:scale-105 sm:h-[400px] lg:h-[min(62svh,470px)]"
                                    />
                                </div>

                                <button
                                    type="button"
                                    onClick={() => go('venues')}
                                    className="group absolute -bottom-4 left-3 cursor-pointer rounded-2xl border border-[#f0e2df] bg-white p-3.5 text-left shadow-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl active:scale-95 sm:-left-4"
                                >
                                    <div className="flex items-center gap-3">
                                        <span className="flex size-10 items-center justify-center rounded-xl bg-[#f6e9e7] text-[#7d1933] transition-colors group-hover:bg-[#7d1933] group-hover:text-white">
                                            <CalendarCheck size={20} />
                                        </span>
                                        <div>
                                            <strong className="block text-sm text-[#32191e]">
                                                Your moment starts here
                                            </strong>
                                            <span className="text-xs text-[#8c6e73]">
                                                Venues available today →
                                            </span>
                                        </div>
                                    </div>
                                </button>
                            </div>
                        </div>
                    </section>

                    {/* VENUES SECTION */}
                    <section id="venues" className="scroll-mt-18 bg-white py-24">
                        <div className="mx-auto max-w-7xl px-5 sm:px-8">
                            <RevealOnScroll>
                                <div className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end">
                                    <div>
                                        <p className="mb-3 text-xs font-bold uppercase tracking-[.2em] text-[#9b4053]">
                                            Find your setting
                                        </p>
                                        <h2 className="font-serif text-4xl leading-tight text-[#32191e] sm:text-5xl">
                                            Spaces that feel
                                            <br />
                                            <em className="font-normal">
                                                like yours.
                                            </em>
                                        </h2>
                                    </div>
                                    <p className="max-w-sm text-sm leading-7 text-[#765f63]">
                                        Choose an intimate room for a thoughtful
                                        gathering or take over the whole venue
                                        for a celebration to remember.
                                    </p>
                                </div>
                            </RevealOnScroll>

                            <div className="grid gap-6 md:grid-cols-3">
                                {venues.map((venue, index) => (
                                    <RevealOnScroll
                                        key={venue.id}
                                        delayMs={index * 100}
                                    >
                                        <article
                                            onClick={() =>
                                                setSelectedVenue(venue)
                                            }
                                            className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#eadfd9] bg-[#fcf8f5] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl"
                                        >
                                            <div className="relative h-64 overflow-hidden">
                                                <img
                                                    src={
                                                        venue.image ||
                                                        '/images/venue/venue-functionhall.png'
                                                    }
                                                    alt={venue.name}
                                                    loading="lazy"
                                                    className="size-full object-cover transition duration-700 group-hover:scale-105"
                                                />

                                                <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[10px] font-bold uppercase text-[#7d1933]">
                                                    {venue.category}
                                                </span>
                                            </div>

                                            <div className="flex flex-1 flex-col justify-between p-6">
                                                <div>
                                                    <h3 className="font-serif text-2xl text-[#32191e]">
                                                        {venue.name}
                                                    </h3>

                                                    <p className="mt-2 text-sm leading-6 text-[#765f63]">
                                                        {venue.description}
                                                    </p>

                                                    <div className="mt-4 grid grid-cols-2 gap-3">
                                                        <div className="rounded-xl bg-white p-3">
                                                            <p className="text-xs text-[#8c6e73]">
                                                                Capacity
                                                            </p>

                                                            <p className="mt-1 text-sm font-semibold text-[#32191e]">
                                                                {
                                                                    venue.minimum_capacity_pax
                                                                }
                                                                –
                                                                {
                                                                    venue.maximum_capacity_pax
                                                                }{' '}
                                                                pax
                                                            </p>
                                                        </div>

                                                        <div className="rounded-xl bg-white p-3">
                                                            <p className="text-xs text-[#8c6e73]">
                                                                Minimum Booking
                                                            </p>

                                                            <p className="mt-1 text-sm font-semibold text-[#32191e]">
                                                                {
                                                                    venue.minimum_booking_hours
                                                                }{' '}
                                                                hour
                                                                {venue.minimum_booking_hours ===
                                                                1
                                                                    ? ''
                                                                    : 's'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="mt-4 flex items-end justify-between border-t border-[#eadfd9] pt-4">
                                                    <div>
                                                        <p className="text-xs text-[#8c6e73]">
                                                            Base Rate
                                                        </p>

                                                        <p className="font-serif text-xl text-[#7d1933]">
                                                            ₱
                                                            {Number(
                                                                venue.rate,
                                                            ).toLocaleString(
                                                                'en-PH',
                                                                {
                                                                    minimumFractionDigits: 2,
                                                                    maximumFractionDigits: 2,
                                                                },
                                                            )}
                                                        </p>

                                                        <p className="mt-1 text-xs text-[#8c6e73]">
                                                            Extension: ₱
                                                            {Number(
                                                                venue.extension_rate_per_hour,
                                                            ).toLocaleString(
                                                                'en-PH',
                                                                {
                                                                    minimumFractionDigits: 2,
                                                                    maximumFractionDigits: 2,
                                                                },
                                                            )}
                                                            /hour
                                                        </p>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        onClick={(event) => {
                                                            event.stopPropagation();
                                                            setSelectedVenue(
                                                                venue,
                                                            );
                                                        }}
                                                        className="cursor-pointer text-sm font-bold text-[#7d1933] transition-transform group-hover:translate-x-0.5"
                                                    >
                                                        View details
                                                        <ArrowRight
                                                            className="ml-1 inline"
                                                            size={14}
                                                        />
                                                    </button>
                                                </div>
                                            </div>
                                        </article>
                                    </RevealOnScroll>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* PACKAGES SECTION */}
                    <section
                        id="packages"
                        className="scroll-mt-18 bg-[#f5ebe8] py-24"
                    >
                        <div className="mx-auto max-w-7xl px-5 sm:px-8">
                            <RevealOnScroll>
                                <div className="mx-auto mb-12 max-w-xl text-center">
                                    <p className="mb-3 text-xs font-bold uppercase tracking-[.2em] text-[#9b4053]">
                                        Plan with ease
                                    </p>

                                    <h2 className="font-serif text-4xl text-[#32191e] sm:text-5xl">
                                        Thoughtfully prepared
                                        <br />
                                        <em className="font-normal">
                                            for every occasion.
                                        </em>
                                    </h2>
                                </div>
                            </RevealOnScroll>

                            <div className="grid gap-6 md:grid-cols-3">
                                {packages.map((pkg, index) => (
                                    <RevealOnScroll
                                        key={pkg.id}
                                        delayMs={index * 100}
                                    >
                                        <article
                                            onClick={() =>
                                                setSelectedPackage(pkg)
                                            }
                                            className={`group relative flex h-full cursor-pointer flex-col rounded-2xl border p-7 transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl ${
                                                pkg.type === 'Standard'
                                                    ? 'border-[#7d1933] bg-[#7d1933] text-white shadow-xl'
                                                    : pkg.type === 'Premium'
                                                      ? 'border-[#c9ded0] bg-[#f1fff6]'
                                                      : 'border-[#e0cdca] bg-white/80'
                                            }`}
                                        >
                                            {pkg.popular && (
                                                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#e6a9af] px-4 py-1 text-[10px] font-bold uppercase tracking-widest text-[#5e1227]">
                                                    Most loved
                                                </span>
                                            )}

                                            <p
                                                className={`text-xs font-bold uppercase tracking-[.2em] ${
                                                    pkg.type === 'Standard'
                                                        ? 'text-[#f7d8d8]'
                                                        : 'text-[#9b4053]'
                                                }`}
                                            >
                                                {pkg.type}
                                            </p>

                                            <h3 className="mt-3 font-serif text-3xl">
                                                {pkg.name}
                                            </h3>

                                            <p
                                                className={`mt-3 min-h-[72px] text-sm leading-6 ${
                                                    pkg.type === 'Standard'
                                                        ? 'text-white/75'
                                                        : 'text-[#765f63]'
                                                }`}
                                            >
                                                {pkg.description}
                                            </p>

                                            <p
                                                className={`mt-7 font-serif text-3xl ${
                                                    pkg.type === 'Standard'
                                                        ? 'text-white'
                                                        : 'text-[#7d1933]'
                                                }`}
                                            >
                                                ₱
                                                {Number(
                                                    pkg.price,
                                                ).toLocaleString()}
                                                <small className="ml-1 font-sans text-xs opacity-60">
                                                    starting
                                                </small>
                                            </p>

                                            <ul className="mt-7 space-y-3 border-t border-current/15 pt-6 text-sm">
                                                {pkg.features
                                                    .slice(0, 5)
                                                    .map((feature) => (
                                                        <li
                                                            key={feature}
                                                            className="flex items-start gap-2"
                                                        >
                                                            <Check
                                                                size={16}
                                                                className="mt-0.5 shrink-0 text-[#4b9568]"
                                                            />

                                                            <span>
                                                                {feature}
                                                            </span>
                                                        </li>
                                                    ))}
                                            </ul>

                                            <button
                                                type="button"
                                                onClick={(event) => {
                                                    event.stopPropagation();
                                                    handleChoosePackage(pkg);
                                                }}
                                                className={`mt-8 cursor-pointer rounded-xl px-4 py-3 text-center text-sm font-bold transition-all duration-200 active:scale-95 ${
                                                    pkg.type === 'Standard'
                                                        ? 'bg-white text-[#7d1933] hover:bg-[#fcf8f5]'
                                                        : 'border border-[#bd969c] text-[#7d1933] hover:bg-[#7d1933] hover:text-white'
                                                }`}
                                            >
                                                Choose {pkg.name}
                                            </button>

                                            <p
                                                className={`mt-3 text-center text-xs ${
                                                    pkg.type === 'Standard'
                                                        ? 'text-white/60'
                                                        : 'text-[#8c6e73]'
                                                }`}
                                            >
                                                Click the card to view full
                                                details
                                            </p>
                                        </article>
                                    </RevealOnScroll>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* CAFE SECTION */}
                    <section id="cafe" className="scroll-mt-18 bg-white py-24">
                        <div className="mx-auto max-w-7xl px-5 sm:px-8">
                            <RevealOnScroll>
                                <div className="mb-12">
                                    <p className="mb-3 text-xs font-bold uppercase tracking-[.2em] text-[#3d8657]">
                                        Pause, sip, stay awhile
                                    </p>
                                    <h2 className="font-serif text-4xl text-[#32191e] sm:text-5xl">
                                        Good coffee makes
                                        <br />
                                        <em className="font-normal">
                                            good company better.
                                        </em>
                                    </h2>
                                </div>
                            </RevealOnScroll>

                            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                                {menu.map(
                                    ([name, description, price, image], idx) => (
                                        <RevealOnScroll
                                            key={name}
                                            delayMs={idx * 90}
                                        >
                                            <article className="group overflow-hidden rounded-2xl border border-[#eadfd9] bg-[#fcf8f5] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl">
                                                <div className="overflow-hidden">
                                                    <img
                                                        src={image}
                                                        alt={name}
                                                        loading="lazy"
                                                        className="h-44 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                    />
                                                </div>
                                                <div className="p-5">
                                                    <h3 className="font-serif text-xl text-[#32191e]">
                                                        {name}
                                                    </h3>
                                                    <p className="mt-2 min-h-10 text-xs leading-5 text-[#765f63]">
                                                        {description}
                                                    </p>
                                                    <div className="mt-4 flex justify-between">
                                                        <span className="font-bold text-[#7d1933]">
                                                            {price}
                                                        </span>
                                                        <Coffee
                                                            size={16}
                                                            className="text-[#3d8657]"
                                                        />
                                                    </div>
                                                </div>
                                            </article>
                                        </RevealOnScroll>
                                    ),
                                )}
                            </div>
                        </div>
                    </section>

                    {/* OUR STORY SECTION */}
                    <section
                        id="story"
                        className="scroll-mt-18 bg-[#32191e] px-5 py-24 text-center text-white sm:px-8"
                    >
                        <RevealOnScroll className="mx-auto max-w-2xl">
                            <p className="mb-4 text-xs font-bold uppercase tracking-[.2em] text-[#e6a9af]">
                                More than a venue
                            </p>
                            <h2 className="font-serif text-4xl sm:text-5xl">
                                A place to come back to.
                            </h2>
                            <p className="mt-6 text-base leading-8 text-white/65">
                                Balay means home. We built this space so the
                                alumni community always has somewhere to gather,
                                celebrate, and create new stories together.
                            </p>
                            <Link
                                href={cta}
                                className="group mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-4 text-sm font-bold text-[#7d1933] shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#fcf8f5] active:scale-95"
                            >
                                Sign in to book
                                <ArrowRight
                                    size={16}
                                    className="transition-transform duration-300 group-hover:translate-x-1"
                                />
                            </Link>
                        </RevealOnScroll>
                    </section>

                    {/* CONTACT SECTION */}
                    <section
                        id="contact"
                        className="scroll-mt-18 bg-[#f5ebe8] px-5 py-20 text-center sm:px-8"
                    >
                        <RevealOnScroll>
                            <h2 className="font-serif text-4xl text-[#32191e] sm:text-5xl">
                                Let’s make it{' '}
                                <em className="font-normal text-[#9b4053]">
                                    worth remembering.
                                </em>
                            </h2>
                            <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-[#765f63]">
                                events@balayalumni.ph · +63 82 123 4567
                            </p>
                            <Link
                                href={
                                    auth.user
                                        ? dashboard()
                                        : guestRoutes.portal()
                                }
                                onClick={() => {
                                    if (!auth.user) {
                                        startNextGuestSession();
                                    }
                                }}
                                className="group mt-8 inline-flex items-center gap-2 rounded-xl bg-[#7d1933] px-7 py-4 text-sm font-bold text-white shadow-xl shadow-[#7d1933]/20 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#5e1227] active:scale-95"
                            >
                                Reserve your space
                                <ArrowRight
                                    size={16}
                                    className="transition-transform duration-300 group-hover:translate-x-1"
                                />
                            </Link>
                        </RevealOnScroll>
                    </section>
                </main>

                <footer className="bg-[#211216] px-5 py-10 text-white sm:px-8">
                    <div className="mx-auto flex max-w-7xl items-center justify-between gap-6">
                        <div className="flex items-center gap-3">
                            <span className="flex size-9 items-center justify-center rounded-lg bg-[#7d1933]">
                                <Leaf size={17} />
                            </span>
                            <span className="font-serif text-lg">
                                Balay Alumni
                            </span>
                        </div>
                        <span className="text-right text-xs text-white/45">
                            Balay Alumni Complex, Davao City
                            <br />© {new Date().getFullYear()} Balay Alumni
                        </span>
                    </div>
                </footer>

                {/* Floating Back to Top Button */}
                <button
                    type="button"
                    onClick={() => go('home')}
                    aria-label="Back to top"
                    className={`fixed bottom-6 right-6 z-50 flex cursor-pointer items-center gap-2 rounded-full bg-[#7d1933] px-4 py-3 text-xs font-bold text-white shadow-xl shadow-[#7d1933]/30 ring-4 ring-white/80 transition-all duration-300 hover:-translate-y-1 hover:bg-[#5e1227] active:scale-90 ${
                        showBackToTop
                            ? 'translate-y-0 scale-100 opacity-100'
                            : 'pointer-events-none translate-y-4 scale-90 opacity-0'
                    }`}
                >
                    <ArrowUp size={16} />
                    <span className="hidden sm:inline">Back to top</span>
                </button>

                {selectedVenue && (
                    <div
                        className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200"
                        onClick={() => setSelectedVenue(null)}
                    >
                        <div
                            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl animate-in zoom-in-95 duration-200"
                            onClick={(event) => event.stopPropagation()}
                        >
                            <div className="relative">
                                <img
                                    src={
                                        selectedVenue.image ||
                                        '/images/venue/venue-functionhall.png'
                                    }
                                    alt={selectedVenue.name}
                                    className="h-64 w-full object-cover sm:h-80"
                                />

                                <button
                                    type="button"
                                    onClick={() => setSelectedVenue(null)}
                                    className="absolute right-4 top-4 cursor-pointer rounded-full bg-white/90 p-2 text-[#7d1933] shadow transition hover:bg-white"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="p-6 sm:p-8">
                                <span className="text-xs font-bold uppercase tracking-[.2em] text-[#9b4053]">
                                    {selectedVenue.category}
                                </span>

                                <h2 className="mt-2 font-serif text-3xl text-[#32191e]">
                                    {selectedVenue.name}
                                </h2>

                                <p className="mt-4 leading-7 text-[#765f63]">
                                    {selectedVenue.description}
                                </p>

                                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    <div className="rounded-xl bg-[#fcf8f5] p-4">
                                        <p className="text-xs text-[#8c6e73]">
                                            Capacity
                                        </p>

                                        <p className="mt-1 font-semibold text-[#32191e]">
                                            {
                                                selectedVenue.minimum_capacity_pax
                                            }
                                            –
                                            {
                                                selectedVenue.maximum_capacity_pax
                                            }{' '}
                                            pax
                                        </p>
                                    </div>

                                    <div className="rounded-xl bg-[#fcf8f5] p-4">
                                        <p className="text-xs text-[#8c6e73]">
                                            Minimum Booking
                                        </p>

                                        <p className="mt-1 font-semibold text-[#32191e]">
                                            {
                                                selectedVenue.minimum_booking_hours
                                            }{' '}
                                            hour
                                            {selectedVenue.minimum_booking_hours ===
                                            1
                                                ? ''
                                                : 's'}
                                        </p>
                                    </div>

                                    <div className="rounded-xl bg-[#fcf8f5] p-4">
                                        <p className="text-xs text-[#8c6e73]">
                                            Base Rate
                                        </p>

                                        <p className="mt-1 font-semibold text-[#32191e]">
                                            ₱
                                            {Number(
                                                selectedVenue.rate,
                                            ).toLocaleString('en-PH', {
                                                minimumFractionDigits: 2,
                                                maximumFractionDigits: 2,
                                            })}
                                        </p>
                                    </div>

                                    <div className="rounded-xl bg-[#fcf8f5] p-4">
                                        <p className="text-xs text-[#8c6e73]">
                                            Extension
                                        </p>

                                        <p className="mt-1 font-semibold text-[#32191e]">
                                            ₱
                                            {Number(
                                                selectedVenue.extension_rate_per_hour,
                                            ).toLocaleString('en-PH', {
                                                minimumFractionDigits: 2,
                                                maximumFractionDigits: 2,
                                            })}
                                            /hr
                                        </p>
                                    </div>
                                </div>

                                {selectedVenue.inclusions?.length > 0 && (
                                    <div className="mt-6">
                                        <h3 className="font-semibold text-[#32191e]">
                                            What's included
                                        </h3>

                                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                            {selectedVenue.inclusions.map(
                                                (inclusion) => (
                                                    <div
                                                        key={inclusion}
                                                        className="flex items-center gap-2 text-sm text-[#765f63]"
                                                    >
                                                        <Check
                                                            size={16}
                                                            className="shrink-0 text-emerald-600"
                                                        />
                                                        {inclusion}
                                                    </div>
                                                ),
                                            )}
                                        </div>
                                    </div>
                                )}

                                {selectedVenue.note && (
                                    <p className="mt-6 rounded-xl bg-[#f5ebe8] p-4 text-sm text-[#7d1933]">
                                        {selectedVenue.note}
                                    </p>
                                )}

                                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedVenue(null)}
                                        className="cursor-pointer rounded-xl border border-[#cbaeb0] px-6 py-3 text-sm font-semibold text-[#7d1933]"
                                    >
                                        Close
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleBookVenue(selectedVenue)
                                        }
                                        className="flex-1 cursor-pointer rounded-xl bg-[#7d1933] px-6 py-3 text-center text-sm font-bold text-white transition hover:bg-[#5e1227] active:scale-[0.99]"
                                    >
                                        Book Now
                                        <ArrowRight
                                            className="ml-2 inline"
                                            size={16}
                                        />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {selectedPackage && (
                <div
                    className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200"
                    onClick={() => setSelectedPackage(null)}
                >
                    <div
                        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl animate-in zoom-in-95 duration-200"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="relative bg-[#7d1933] px-6 py-8 text-white sm:px-8">
                            <button
                                type="button"
                                onClick={() => setSelectedPackage(null)}
                                className="absolute right-4 top-4 cursor-pointer rounded-full bg-white/15 p-2 transition hover:bg-white/25"
                            >
                                <X size={20} />
                            </button>

                            <p className="text-xs font-bold uppercase tracking-[.2em] text-[#e6a9af]">
                                {selectedPackage.type} Package
                            </p>

                            <h2 className="mt-2 font-serif text-4xl">
                                {selectedPackage.name}
                            </h2>

                            <p className="mt-3 max-w-2xl text-sm leading-6 text-white/75">
                                {selectedPackage.description}
                            </p>

                            <div className="mt-6 flex flex-wrap items-end gap-6">
                                <div>
                                    <p className="text-xs uppercase tracking-wide text-white/60">
                                        Package price
                                    </p>

                                    <p className="mt-1 font-serif text-3xl font-bold">
                                        ₱
                                        {Number(
                                            selectedPackage.price,
                                        ).toLocaleString()}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs uppercase tracking-wide text-white/60">
                                        Included duration
                                    </p>

                                    <p className="mt-1 text-lg font-semibold">
                                        {
                                            selectedPackage.included_duration_hours
                                        }{' '}
                                        hours
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-7 p-6 sm:p-8">
                            <section>
                                <h3 className="font-serif text-2xl text-[#32191e]">
                                    What's included
                                </h3>

                                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                    {selectedPackage.features.map((feature) => (
                                        <div
                                            key={feature}
                                            className="flex items-start gap-3 rounded-xl bg-[#fcf8f5] p-3"
                                        >
                                            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#edf7ef]">
                                                <Check
                                                    size={13}
                                                    className="text-[#3d8657]"
                                                    strokeWidth={3}
                                                />
                                            </span>

                                            <span className="text-sm text-[#765f63]">
                                                {feature}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            <section>
                                <h3 className="font-serif text-2xl text-[#32191e]">
                                    Available venues
                                </h3>

                                <div className="mt-4 space-y-3">
                                    {selectedPackage.venues.map((venue) => (
                                        <div
                                            key={venue.id}
                                            className="rounded-xl border border-[#eadfd9] p-4"
                                        >
                                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                                <div>
                                                    <p className="font-semibold text-[#32191e]">
                                                        {venue.name}
                                                    </p>

                                                    <p className="mt-1 text-sm text-[#765f63]">
                                                        Capacity:{' '}
                                                        {
                                                            venue.minimum_capacity_pax
                                                        }
                                                        –
                                                        {
                                                            venue.maximum_capacity_pax
                                                        }{' '}
                                                        pax
                                                    </p>
                                                </div>

                                                <p className="text-sm font-semibold text-[#7d1933]">
                                                    Extension: ₱
                                                    {Number(
                                                        venue.pivot
                                                            .extension_rate_per_hour,
                                                    ).toLocaleString()}
                                                    /hour
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            {selectedPackage.addons.length > 0 && (
                                <section>
                                    <h3 className="font-serif text-2xl text-[#32191e]">
                                        Optional add-ons
                                    </h3>

                                    <div className="mt-4 space-y-2">
                                        {selectedPackage.addons.map((addon) => (
                                            <div
                                                key={addon.name}
                                                className="flex justify-between rounded-xl bg-[#fcf8f5] px-4 py-3 text-sm"
                                            >
                                                <span className="text-[#765f63]">
                                                    {addon.name}
                                                </span>

                                                <span className="font-semibold text-[#7d1933]">
                                                    ₱
                                                    {Number(
                                                        addon.price,
                                                    ).toLocaleString()}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            )}

                            <div className="flex flex-col gap-3 border-t border-[#eadfd9] pt-6 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => setSelectedPackage(null)}
                                    className="cursor-pointer rounded-xl border border-[#d7c2c4] px-6 py-3 text-sm font-semibold text-[#7d1933]"
                                >
                                    Close
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        handleChoosePackage(selectedPackage)
                                    }
                                    className="cursor-pointer rounded-xl bg-[#7d1933] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#5e1227] active:scale-[0.99]"
                                >
                                    Book Now
                                    <ArrowRight
                                        className="ml-2 inline"
                                        size={16}
                                    />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
