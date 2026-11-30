import { useCallback, useEffect, useState } from 'react';
import type { MenuItem, Venue } from '@/types';

export type GuestAffiliation =
    | 'Walk-in / Campus Visitor'
    | 'UP Alumni (Guest)'
    | 'Event Organizer'
    | 'Corporate / Partner';

export type GuestVisitPurpose =
    | 'Explore & Reserve Venues'
    | 'Order at Balay Café'
    | 'Browse Event Packages & Schedule';

export type GuestSession = {
    name: string;
    email: string;
    phone: string;
    affiliation: GuestAffiliation;
    purpose: GuestVisitPurpose;
    tableNumber: string;
    isConfigured: boolean;
    startedAt: string;
};

export type GuestPackageAddon = {
    name: string;
    price: number;
};

export type GuestPackageVenue = Venue & {
    pivot: {
        extension_rate_per_hour: number;
    };
};

export type GuestEventPackage = {
    id: number;
    type: 'Basic' | 'Standard' | 'Premium';
    name: string;
    price: number;
    description: string;
    included_duration_hours: number;
    features: string[];
    addons: GuestPackageAddon[];
    popular: boolean;
    available: boolean;
    venues: GuestPackageVenue[];
};

export type GuestPaymentSubmission = {
    id: string;
    paymentType: 'downpayment' | 'full' | 'balance';
    paymentMethod: 'GCash' | 'Bank Transfer' | 'Cash';
    referenceNumber: string;
    amount: number;
    proofFileName: string;
    remarks: string;
    status: 'Pending' | 'Confirmed' | 'Rejected';
    submittedAt: string;
};

export type GuestReservationRequest = {
    id: string;
    referenceCode: string;
    accessToken: string;
    guestName: string;
    guestEmail: string;
    guestPhone: string;
    affiliation: GuestAffiliation;
    venueId: number;
    venueName: string;
    packageId: number | null;
    packageName: string | null;
    eventType: string;
    guestCount: number;
    eventDate: string;
    startTime: string;
    endTime: string;
    durationHours: number;
    extensionHours: number;
    selectedAddons: GuestPackageAddon[];
    paymentMethod: 'GCash' | 'Bank Transfer' | 'Cash at Venue';
    specialRequests: string;
    totalAmount: number;
    status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled' | 'Completed';\n    venuePrepared: boolean;
    paymentStatus: 'Unpaid' | 'Pending' | 'Confirmed' | 'Rejected';
    payments: GuestPaymentSubmission[];
    createdAt: string;
};

export type GuestCafeOrderLine = {
    itemId: number;
    name: string;
    price: number;
    quantity: number;
    image: string;
};

export type GuestCafeOrder = {
    id: string;
    queueNumber: string;
    accessToken: string;
    guestName: string;
    guestPhone: string;
    pickupTime: string;
    items: GuestCafeOrderLine[];
    totalAmount: number;
    status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'completed' | 'cancelled';
    createdAt: string;
};

export type PendingGuestBooking =
    | {
          type: 'venue';
          venue: Venue;
      }
    | {
          type: 'package';
          pkg: GuestEventPackage;
      };

const SESSION_KEY = 'balay_guest_session_v2';
const RESERVATIONS_KEY = 'balay_guest_reservations_v2';
const CAFE_ORDERS_KEY = 'balay_guest_cafe_orders_v2';
const PENDING_BOOKING_KEY = 'balay_guest_pending_booking_v1';
const GUEST_EVENT_NAME = 'balay-guest-storage-update';

function generateSecureGuestToken(prefix: 'res' | 'ord'): string {
    const chars = 'abcdef0123456789';
    let token = '';

    for (let i = 0; i < 16; i++) {
        token += chars[Math.floor(Math.random() * chars.length)];
    }
    
    return `gst_${prefix}_${token}`;
}

export const DEFAULT_GUEST_SESSION: GuestSession = {
    name: 'Guest',
    email: '',
    phone: '',
    affiliation: 'Walk-in / Campus Visitor',
    purpose: 'Explore & Reserve Venues',
    tableNumber: 'Table 4',
    isConfigured: false,
    startedAt: new Date().toISOString(),
};

export const GUEST_VENUES: Venue[] = [
    {
        id: 1,
        name: 'Balay Alumni Function Hall',
        description:
            'Fully air-conditioned function hall perfect for events, gatherings, and celebrations.',
        category: 'Function Hall',
        minimum_capacity_pax: 80,
        maximum_capacity_pax: 100,
        rate: 15000,
        rate_duration: '4 hours use',
        minimum_booking_hours: 4,
        extension_rate_per_hour: 2500,
        inclusions: [
            'Tables & Chairs',
            'Basic Sound System',
            'Fully Air-Conditioned',
            'Big Parking Area',
        ],
        note: 'Corkage Fee: ₱500 for lechon.',
        image: '/images/venue/venue-functionhall.png',
        available: true,
    },
    {
        id: 2,
        name: 'Balay Cafe Conference Room',
        description:
            'Intimate air-conditioned conference room ideal for meetings and small group sessions.',
        category: 'Conference',
        minimum_capacity_pax: 10,
        maximum_capacity_pax: 20,
        rate: 3000,
        rate_duration: '4 hours use',
        minimum_booking_hours: 4,
        extension_rate_per_hour: 2500,
        inclusions: [
            'Long Table & Office Chairs',
            'Basic Sound System',
            'Flat Screen TV',
            'Air-Conditioned',
        ],
        note: undefined,
        image: '/images/venue/venue-conference.png',
        available: true,
    },
    {
        id: 3,
        name: 'Whole Area of Balay Alumni',
        description:
            'The entire Balay Alumni venue — perfect for company occasions and large events.',
        category: 'Whole Venue',
        minimum_capacity_pax: 150,
        maximum_capacity_pax: 200,
        rate: 30000,
        rate_duration: '4 hours use',
        minimum_booking_hours: 4,
        extension_rate_per_hour: 2500,
        inclusions: [
            'Function Hall',
            'Cafe Mini Hall',
            'Open Place at Balay Alumni',
            'Big Parking Area',
        ],
        note: undefined,
        image: '/images/venue/venue-wholearea.png',
        available: true,
    },
];

export const GUEST_PACKAGES: GuestEventPackage[] = [
    {
        id: 1,
        name: 'Halo Package',
        type: 'Basic',
        price: 25000,
        included_duration_hours: 4,
        description:
            'A simple and practical package for intimate gatherings and celebrations.',
        features: [
            'Tables and chairs',
            'Basic sound system',
            '1 event coordinator',
            'Welcome signage',
            'Basic floral centerpieces',
        ],
        addons: [
            { name: 'Photo booth', price: 3000 },
            { name: 'Catering', price: 8000 },
            { name: 'Live music', price: 5000 },
        ],
        popular: false,
        available: true,
        venues: [
            {
                ...GUEST_VENUES[0],
                pivot: { extension_rate_per_hour: 2500 },
            },
            {
                ...GUEST_VENUES[1],
                pivot: { extension_rate_per_hour: 1500 },
            },
        ],
    },
    {
        id: 2,
        name: 'Dungan Package',
        type: 'Standard',
        price: 55000,
        included_duration_hours: 8,
        description:
            'A complete package for larger celebrations with enhanced event services.',
        features: [
            'Tables and chairs',
            'Full sound and lighting',
            '2 event coordinators',
            'Custom backdrop and signage',
            'Premium floral arrangements',
            'Café orders for 50 pax',
            'Dedicated parking slots',
        ],
        addons: [
            { name: 'Drone coverage', price: 6000 },
            { name: 'Photo & video', price: 12000 },
            { name: 'Catering upgrade', price: 15000 },
        ],
        popular: true,
        available: true,
        venues: [
            {
                ...GUEST_VENUES[0],
                pivot: { extension_rate_per_hour: 2500 },
            },
            {
                ...GUEST_VENUES[2],
                pivot: { extension_rate_per_hour: 5000 },
            },
        ],
    },
    {
        id: 3,
        name: 'Balay Package',
        type: 'Premium',
        price: 95000,
        included_duration_hours: 12,
        description:
            'A premium full-service package for large-scale celebrations and special occasions.',
        features: [
            'Premium AV and lighting system',
            '3 senior coordinators',
            'Full décor and theming',
            'Gourmet catering',
            'Open café bar for 4 hours',
            'Photo and video coverage',
            'Dedicated valet parking',
            'Post-event cleanup',
        ],
        addons: [
            { name: 'International DJ', price: 20000 },
            { name: 'Fireworks', price: 15000 },
            { name: 'Honeymoon suite', price: 8000 },
        ],
        popular: false,
        available: true,
        venues: [
            {
                ...GUEST_VENUES[0],
                pivot: { extension_rate_per_hour: 2500 },
            },
            {
                ...GUEST_VENUES[2],
                pivot: { extension_rate_per_hour: 5000 },
            },
        ],
    },
];

export const GUEST_MENU_ITEMS: MenuItem[] = [
    {
        id: 101,
        name: 'Signature Espresso',
        category: 'Coffee',
        description: 'Rich double shot, house-roasted beans.',
        price: 95,
        image: '/images/cafe/espresso.jpg',
        available: true,
    },
    {
        id: 102,
        name: 'Creamy Cappuccino',
        category: 'Coffee',
        description: 'Velvety microfoam with a bold base.',
        price: 120,
        image: '/images/cafe/cappuccino.jpg',
        available: true,
    },
    {
        id: 103,
        name: 'Café Latte',
        category: 'Coffee',
        description: 'Smooth espresso balanced with silky steamed milk.',
        price: 130,
        image: '/images/cafe/cafe-latte.webp',
        available: true,
    },
    {
        id: 104,
        name: 'Cold Brew Delight',
        category: 'Coffee',
        description: '18-hour slow-steeped cold brew with a smooth finish.',
        price: 145,
        image: '/images/cafe/cold-brew-delight.jpg',
        available: true,
    },
    {
        id: 105,
        name: 'Matcha Cream Latte',
        category: 'Non-Coffee',
        description: 'Whisked ceremonial matcha layered over fresh milk.',
        price: 150,
        image: 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=600&h=600&fit=crop&auto=format',
        available: true,
    },
    {
        id: 106,
        name: 'Davao Tablea Tsokolate',
        category: 'Non-Coffee',
        description: 'Traditional stone-ground cacao whisked with creamy milk.',
        price: 135,
        image: 'https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?w=600&h=600&fit=crop&auto=format',
        available: true,
    },
    {
        id: 107,
        name: 'Butter Croissant',
        category: 'Snacks',
        description: 'Freshly baked, golden, and flaky.',
        price: 80,
        image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&h=600&fit=crop&auto=format',
        available: true,
    },
    {
        id: 108,
        name: 'Truffle Parmesan Fries',
        category: 'Snacks',
        description: 'Crisp potato fries tossed in truffle oil and parmesan.',
        price: 165,
        image: 'https://images.unsplash.com/photo-1576107232684-1279f3908594?w=600&h=600&fit=crop&auto=format',
        available: true,
    },
    {
        id: 109,
        name: 'Pesto Pasta',
        category: 'Meals',
        description: 'Al dente pasta with house-made pesto.',
        price: 195,
        image: 'https://images.unsplash.com/photo-1555949258-eb67b1ef0ceb?w=600&h=600&fit=crop&auto=format',
        available: true,
    },
    {
        id: 110,
        name: 'Balay Beef Tapa Bowl',
        category: 'Meals',
        description: 'Tender cured sirloin tapa with garlic rice and farm egg.',
        price: 240,
        image: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=600&h=600&fit=crop&auto=format',
        available: true,
    },
    {
        id: 111,
        name: 'Burnt Basque Cheesecake',
        category: 'Desserts',
        description: 'Caramelized top with a creamy custard center.',
        price: 175,
        image: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=600&h=600&fit=crop&auto=format',
        available: true,
    },
    {
        id: 112,
        name: 'Classic Affogato',
        category: 'Desserts',
        description: 'Vanilla bean gelato topped with a hot espresso shot.',
        price: 155,
        image: 'https://images.unsplash.com/photo-1579954115545-a95591f28bfc?w=600&h=600&fit=crop&auto=format',
        available: false,
    },
];

function getRelativeDateString(offsetDays: number): string {
    const date = new Date();
    date.setDate(date.getDate() + offsetDays);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export const INITIAL_GUEST_RESERVATIONS: GuestReservationRequest[] = [
    {
        id: '1042',
        referenceCode: 'B-1042',
        accessToken: 'gst_res_8f92a4c1d7e03b19',
        guestName: 'Maria Santos',
        guestEmail: 'maria.santos@example.com',
        guestPhone: '0917 555 0192',
        affiliation: 'UP Alumni (Guest)',
        venueId: 1,
        venueName: 'Balay Alumni Function Hall',
        packageId: null,
        packageName: null,
        eventType: 'Reunion / Alumni Event',
        guestCount: 85,
        eventDate: getRelativeDateString(6),
        startTime: '2:00 PM',
        endTime: '6:00 PM',
        durationHours: 4,
        extensionHours: 0,
        selectedAddons: [],
        paymentMethod: 'GCash',
        specialRequests: 'Standard round table setup.',
        totalAmount: 15000,
        status: 'Pending',
        paymentStatus: 'Unpaid',
        payments: [],
        createdAt: getRelativeDateString(0),
    },
];

export const INITIAL_GUEST_CAFE_ORDERS: GuestCafeOrder[] = [
    {
        id: '1047',
        queueNumber: 'C-1047',
        accessToken: 'gst_ord_4c81e9b0a2f56d12',
        guestName: 'Maria Santos',
        guestPhone: '0917 555 0192',
        pickupTime: 'ASAP (~10 min)',
        items: [
            {
                itemId: 102,
                name: 'Creamy Cappuccino',
                price: 120,
                quantity: 1,
                image: '/images/cafe/cappuccino.jpg',
            },
            {
                itemId: 107,
                name: 'Butter Croissant',
                price: 80,
                quantity: 1,
                image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&h=600&fit=crop&auto=format',
            },
        ],
        totalAmount: 200,
        status: 'preparing',
        createdAt: 'Just now',
    },
];

function notifyGuestStorageUpdate() {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event(GUEST_EVENT_NAME));
    }
}

export function startNextGuestSession(): GuestSession {
    const nextSession: GuestSession = {
        ...DEFAULT_GUEST_SESSION,
        name: 'Guest',
        isConfigured: true,
        startedAt: new Date().toISOString(),
    };

    if (typeof window !== 'undefined') {
        try {
            window.sessionStorage.setItem(
                SESSION_KEY,
                JSON.stringify(nextSession),
            );
            notifyGuestStorageUpdate();
        } catch {
            // ignore
        }
    }

    return nextSession;
}

export function readGuestSession(): GuestSession {
    if (typeof window === 'undefined') {
        return DEFAULT_GUEST_SESSION;
    }

    try {
        const raw = window.sessionStorage.getItem(SESSION_KEY);
        if (!raw) {
            return startNextGuestSession();
        }
        const parsed = { ...DEFAULT_GUEST_SESSION, ...JSON.parse(raw) };
        if (/^Guest\s+\d+$/i.test(parsed.name)) {
            parsed.name = 'Guest';
            window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(parsed));
        }
        return parsed;
    } catch {
        return DEFAULT_GUEST_SESSION;
    }
}

export function ensureGuestSession(): GuestSession {
    return readGuestSession();
}

export function setPendingGuestBooking(booking: PendingGuestBooking): void {
    if (typeof window !== 'undefined') {
        try {
            window.sessionStorage.setItem(
                PENDING_BOOKING_KEY,
                JSON.stringify(booking),
            );
        } catch {
            // ignore storage errors
        }
    }
}

export function readPendingGuestBooking(): PendingGuestBooking | null {
    if (typeof window === 'undefined') {
        return null;
    }
    try {
        const raw = window.sessionStorage.getItem(PENDING_BOOKING_KEY);
        if (!raw) {
            return null;
        }
        return JSON.parse(raw) as PendingGuestBooking;
    } catch {
        return null;
    }
}

export function clearPendingGuestBooking(): void {
    if (typeof window !== 'undefined') {
        try {
            window.sessionStorage.removeItem(PENDING_BOOKING_KEY);
        } catch {
            // ignore
        }
    }
}

export function writeGuestSession(patch: Partial<GuestSession>): GuestSession {
    const next = {
        ...readGuestSession(),
        ...patch,
    };

    if (typeof window !== 'undefined') {
        try {
            window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
            notifyGuestStorageUpdate();
        } catch {
            // ignore storage errors
        }
    }

    return next;
}

export function clearGuestSession(): void {
    if (typeof window !== 'undefined') {
        try {
            window.sessionStorage.removeItem(SESSION_KEY);
            window.sessionStorage.removeItem(RESERVATIONS_KEY);
            window.sessionStorage.removeItem(CAFE_ORDERS_KEY);
            notifyGuestStorageUpdate();
        } catch {
            // ignore
        }
    }
}

export function useGuestSession() {
    const [session, setSession] = useState<GuestSession>(() =>
        readGuestSession(),
    );

    useEffect(() => {
        const sync = () => setSession(readGuestSession());
        window.addEventListener(GUEST_EVENT_NAME, sync);
        window.addEventListener('storage', sync);
        return () => {
            window.removeEventListener(GUEST_EVENT_NAME, sync);
            window.removeEventListener('storage', sync);
        };
    }, []);

    const updateSession = useCallback((patch: Partial<GuestSession>) => {
        const updated = writeGuestSession(patch);
        setSession(updated);
        return updated;
    }, []);

    const loginAsNewGuest = useCallback(() => {
        const created = startNextGuestSession();
        setSession(created);
        return created;
    }, []);

    return { session, updateSession, clearGuestSession, loginAsNewGuest };
}

export function useGuestReservations() {
    const readList = (): GuestReservationRequest[] => {
        if (typeof window === 'undefined') {
            return INITIAL_GUEST_RESERVATIONS;
        }
        try {
            const raw = window.sessionStorage.getItem(RESERVATIONS_KEY);
            if (!raw) {
                return INITIAL_GUEST_RESERVATIONS;
            }
            return JSON.parse(raw);
        } catch {
            return INITIAL_GUEST_RESERVATIONS;
        }
    };

    const [reservations, setReservations] =
        useState<GuestReservationRequest[]>(readList);

    useEffect(() => {
        const sync = () => setReservations(readList());
        window.addEventListener(GUEST_EVENT_NAME, sync);
        return () => window.removeEventListener(GUEST_EVENT_NAME, sync);
    }, []);

    const addReservation = useCallback(
        (
            input: Omit<
                GuestReservationRequest,
                | 'id'
                | 'referenceCode'
                | 'accessToken'
                | 'status'
                | 'paymentStatus'
                | 'payments'
                | 'createdAt'
            >,
        ): GuestReservationRequest => {
            const current = readList();
            const randomDigits = Math.floor(1043 + Math.random() * 8900);
            const newRecord: GuestReservationRequest = {
                ...input,
                id: String(randomDigits),
                referenceCode: `B-${randomDigits}`,
                accessToken: generateSecureGuestToken('res'),
                status: 'Pending',
                paymentStatus: 'Unpaid',
                payments: [],
                createdAt: getRelativeDateString(0),
            };
            const next = [newRecord, ...current];
            if (typeof window !== 'undefined') {
                window.sessionStorage.setItem(
                    RESERVATIONS_KEY,
                    JSON.stringify(next),
                );
                notifyGuestStorageUpdate();
            }
            setReservations(next);
            return newRecord;
        },
        [],
    );

    const submitPaymentProof = useCallback(
        (
            reservationId: string,
            payment: Omit<
                GuestPaymentSubmission,
                'id' | 'status' | 'submittedAt'
            >,
        ) => {
            const current = readList();
            const next = current.map((res) => {
                if (res.id !== reservationId) {
                    return res;
                }
                const newPayment: GuestPaymentSubmission = {
                    ...payment,
                    id: `TXN-${Math.floor(1000 + Math.random() * 9000)}`,
                    status: 'Pending',
                    submittedAt: getRelativeDateString(0),
                };
                return {
                    ...res,
                    paymentStatus: 'Pending' as const,
                    payments: [newPayment, ...(res.payments ?? [])],
                };
            });
            if (typeof window !== 'undefined') {
                window.sessionStorage.setItem(
                    RESERVATIONS_KEY,
                    JSON.stringify(next),
                );
                notifyGuestStorageUpdate();
            }
            setReservations(next);
        },
        [],
    );

    const cancelReservation = useCallback((id: string) => {
        const current = readList();
        const next = current.map((item) =>
            item.id === id ? { ...item, status: 'Cancelled' as const } : item,
        );
        if (typeof window !== 'undefined') {
            window.sessionStorage.setItem(
                RESERVATIONS_KEY,
                JSON.stringify(next),
            );
            notifyGuestStorageUpdate();
        }
        setReservations(next);
    }, []);

    return {
        reservations,
        addReservation,
        submitPaymentProof,
        cancelReservation,
    };
}

export function useGuestCafeOrders() {
    const readList = (): GuestCafeOrder[] => {
        if (typeof window === 'undefined') {
            return INITIAL_GUEST_CAFE_ORDERS;
        }
        try {
            const raw = window.sessionStorage.getItem(CAFE_ORDERS_KEY);
            if (!raw) {
                return INITIAL_GUEST_CAFE_ORDERS;
            }
            return JSON.parse(raw);
        } catch {
            return INITIAL_GUEST_CAFE_ORDERS;
        }
    };

    const [orders, setOrders] = useState<GuestCafeOrder[]>(readList);

    useEffect(() => {
        const sync = () => setOrders(readList());
        window.addEventListener(GUEST_EVENT_NAME, sync);
        return () => window.removeEventListener(GUEST_EVENT_NAME, sync);
    }, []);

    const placeOrder = useCallback(
        (
            input: Omit<
                GuestCafeOrder,
                'id' | 'queueNumber' | 'accessToken' | 'status' | 'createdAt'
            >,
        ): GuestCafeOrder => {
            const current = readList();
            const nextNum = 1048 + current.length;
            const newOrder: GuestCafeOrder = {
                ...input,
                id: String(nextNum),
                queueNumber: `C-${nextNum}`,
                accessToken: generateSecureGuestToken('ord'),
                status: 'pending',
                createdAt: 'Just now',
            };
            const next = [newOrder, ...current];
            if (typeof window !== 'undefined') {
                window.sessionStorage.setItem(
                    CAFE_ORDERS_KEY,
                    JSON.stringify(next),
                );
                notifyGuestStorageUpdate();
            }
            setOrders(next);
            return newOrder;
        },
        [],
    );

    return { orders, placeOrder };
}
