
import { Head, router } from '@inertiajs/react';
import {
    Check,
    CheckCircle2,
    Clock,
    Coffee,
    Copy,
    KeyRound,
    Minus,
    Phone,
    Plus,
    Receipt,
    Search,
    ShoppingCart,
    User,
    X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { GuestHeader } from '@/components/guest-header';
import {
    type GuestCafeOrder,
    useGuestCafeOrders,
    useGuestSession,
} from '@/lib/guest-store';
import type { MenuItem } from '@/types';

const filters = [
    'All',
    'Coffee',
    'Non-Coffee',
    'Snacks',
    'Meals',
    'Desserts',
] as const;

const pickupOptions = [
    'ASAP (~10 min)',
    'In 15 minutes',
    'In 30 minutes',
    'In 1 hour',
];

const ORDER_STATUS_META: Record<
    GuestCafeOrder['status'],
    {
        label: string;
        badgeClass: string;
        stepIndex: number;
    }
> = {
    pending: {
        label: 'Order Placed',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
        stepIndex: 0,
    },
    confirmed: {
        label: 'Confirmed',
        badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
        stepIndex: 0,
    },
    preparing: {
        label: 'Preparing',
        badgeClass: 'bg-[#F7E3E0] text-[#7d1933] border-[#e6c2c7]',
        stepIndex: 1,
    },
    ready: {
        label: 'Ready for Pickup',
        badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        stepIndex: 2,
    },
    completed: {
        label: 'Completed',
        badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        stepIndex: 3,
    },
    cancelled: {
        label: 'Cancelled',
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
        stepIndex: -1,
    },
};

const TRACKING_STEPS = ['Ordered', 'Preparing', 'Ready'] as const;

export default function GuestCafe({ menu }: { menu: MenuItem[] }) {
    const { session, updateSession } = useGuestSession();
    const { orders, placeOrder } = useGuestCafeOrders();

    // Menu comes from the database
    const menuItems = useMemo(
        () =>
            menu.map((m) => {
                const raw = (m as { image?: string | null }).image ?? '';
                const image =
                    raw && !raw.startsWith('http') && !raw.startsWith('/')
                        ? `/storage/${raw}`
                        : raw;

                return {
                    ...m,
                    price: Number(m.price),
                    available: Boolean(m.available),
                    category: m.category ?? '',
                    description: m.description ?? '',
                    image,
                };
            }) as MenuItem[],
        [menu],
    );

    const [activeFilter, setActiveFilter] =
        useState<(typeof filters)[number]>('All');

    const [cart, setCart] = useState<Record<number, number>>({});
    const [cartOpen, setCartOpen] = useState(false);
    const [pickupTime, setPickupTime] = useState('ASAP (~10 min)');

    const [guestName, setGuestName] = useState(
        session.name &&
            session.name !== 'Guest' &&
            !session.name.startsWith('Guest ')
            ? session.name
            : '',
    );

    const [guestPhone, setGuestPhone] = useState(session.phone || '');

    // Order Status Tracking
    const [trackingOpen, setTrackingOpen] = useState(false);
    const [tokenInput, setTokenInput] = useState('');
    const [copiedToken, setCopiedToken] = useState<string | null>(null);

    const searchedOrders = useMemo(() => {
        const q = tokenInput.trim().toLowerCase();

        if (!q) {
            return [];
        }

        return orders.filter(
            (o) =>
                o.accessToken.toLowerCase().includes(q) ||
                o.queueNumber.toLowerCase().includes(q),
        );
    }, [orders, tokenInput]);

    const filteredItems = useMemo(() => {
        if (activeFilter === 'All') {
            return menuItems;
        }

        return menuItems.filter(
            (item) => item.category === activeFilter,
        );
    }, [activeFilter, menuItems]);

    const cartCount = useMemo(
        () => Object.values(cart).reduce((total, qty) => total + qty, 0),
        [cart],
    );

    const cartLines = useMemo(
        () =>
            Object.entries(cart)
                .map(([id, quantity]) => {
                    const item = menuItems.find(
                        (menuItem) => menuItem.id === Number(id),
                    );

                    return item ? { item, quantity } : null;
                })
                .filter(
                    (line): line is { item: MenuItem; quantity: number } =>
                        line !== null,
                ),
        [cart, menuItems],
    );

    const itemCount = cartLines.reduce(
        (sum, line) => sum + line.quantity,
        0,
    );

    const subtotal = cartLines.reduce(
        (sum, line) => sum + line.item.price * line.quantity,
        0,
    );

    function addToCart(itemId: number) {
        setCart((current) => ({
            ...current,
            [itemId]: (current[itemId] ?? 0) + 1,
        }));
    }

    function incrementItem(itemId: number) {
        setCart((current) => ({
            ...current,
            [itemId]: (current[itemId] ?? 0) + 1,
        }));
    }

    function decrementItem(itemId: number) {
        setCart((current) => {
            const next = { ...current };
            const newQty = (next[itemId] ?? 0) - 1;

            if (newQty <= 0) {
                delete next[itemId];
            } else {
                next[itemId] = newQty;
            }

            return next;
        });
    }

    function handlePlaceOrder() {
        if (cartLines.length === 0) {
            return;
        }

        if (!guestPhone.trim()) {
            window.alert('Please enter your contact number.');
            return;
        }

        const cleanName = guestName.trim() || session.name || 'Guest';

        updateSession({
            phone: guestPhone.trim(),
        });

        // Saves the order in the database
        router.post(
            '/guest/cafe/orders',
            {
                name: cleanName,
                phone: guestPhone.trim(),
                items: cartLines.map(({ item, quantity }) => ({
                    menu_item_id: item.id,
                    quantity,
                })),
            },
            {
                preserveScroll: true,
                preserveState: true,

                onSuccess: () => {
                    const created = placeOrder({
                        guestName: cleanName,
                        guestPhone: guestPhone.trim(),
                        pickupTime,
                        items: cartLines.map(({ item, quantity }) => ({
                            itemId: item.id,
                            name: item.name,
                            price: item.price,
                            quantity,
                            image: item.image,
                        })),
                        totalAmount: subtotal,
                    });

                    setCart({});
                    setCartOpen(false);
                    setTokenInput(created.accessToken);
                    setTrackingOpen(true);
                },

                onError: (errors) => {
                    window.alert(
                        Object.values(errors)[0] ??
                            'Could not place your order. Please try again.',
                    );
                },
            },
        );
    }

    function openTrackingModal() {
        setTokenInput('');
        setCopiedToken(null);
        setTrackingOpen(true);
    }

    function closeTrackingModal() {
        setTrackingOpen(false);
        setTokenInput('');
        setCopiedToken(null);
    }

    function handleCopyToken(token: string) {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            navigator.clipboard.writeText(token).catch(() => {});
        }

        setCopiedToken(token);

        window.setTimeout(() => {
            setCopiedToken((current) =>
                current === token ? null : current,
            );
        }, 2000);
    }

    return (
        <>
            <Head title="Balay Café — Guest Portal" />

            <div className="min-h-svh overflow-x-hidden bg-[#fcf8f5] text-[#27191b]">
                <GuestHeader />

                <main
                    className={`mx-auto flex max-w-7xl flex-col gap-5 px-4 py-5 sm:gap-6 sm:px-6 sm:py-7 lg:px-8 ${
                        cartCount > 0 ? 'pb-24 sm:pb-8' : 'pb-8'
                    }`}
                >
                    {/* Top Page Heading & Action Controls */}
                    <div className="flex flex-col justify-between gap-4 border-b border-[#eadfd9] pb-5 sm:flex-row sm:items-end sm:pb-6 animate-in fade-in slide-in-from-bottom-2 duration-400">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#254d38] sm:text-[11px]">
                                Balay Alumni · Specialty Coffee & Kitchen
                            </p>

                            <h1 className="mt-1 font-serif text-2xl font-semibold text-[#32191e] sm:text-3xl lg:text-4xl">
                                Balay Café Menu
                            </h1>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:shrink-0 sm:items-center">
                            <button
                                type="button"
                                onClick={openTrackingModal}
                                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#eadfd9] bg-white px-3.5 py-2.5 text-xs font-semibold text-neutral-700 shadow-2xs transition-all duration-200 hover:border-[#6B1E28] hover:text-[#6B1E28] active:scale-95 sm:px-4 sm:text-sm"
                            >
                                <KeyRound className="size-4 shrink-0 text-[#6B1E28]" />
                                <span>Track Order</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setCartOpen(true)}
                                className="relative flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#6B1E28] px-3.5 py-2.5 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#5A1821] active:scale-95 sm:px-4 sm:text-sm"
                            >
                                <ShoppingCart className="size-4 shrink-0" />
                                <span>Cart</span>

                                {cartCount > 0 && (
                                    <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-red-500 text-[11px] font-semibold text-white shadow-xs animate-in zoom-in duration-200 sm:-right-2 sm:-top-2">
                                        {cartCount}
                                    </span>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Category Filters */}
                    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden animate-in fade-in slide-in-from-bottom-2 duration-400">
                        {filters.map((filter) => (
                            <button
                                key={filter}
                                type="button"
                                onClick={() => setActiveFilter(filter)}
                                className={`cursor-pointer whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-medium transition-all duration-200 active:scale-95 sm:px-4 sm:text-sm ${
                                    activeFilter === filter
                                        ? 'bg-[#6B1E28] text-white shadow-xs'
                                        : 'border border-[#eadfd9] bg-white text-neutral-600 hover:bg-neutral-50'
                                }`}
                            >
                                {filter}
                            </button>
                        ))}
                    </div>

                    {/* Responsive Menu Grid */}
                    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 animate-in fade-in slide-in-from-bottom-3 duration-500">
                        {filteredItems.map((item) => {
                            const qtyInCart = cart[item.id] ?? 0;

                            return (
                                <div
                                    key={item.id}
                                    className="group flex flex-col overflow-hidden rounded-2xl border border-[#eadfd9] bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                                >
                                    <div className="relative aspect-[4/3] overflow-hidden bg-neutral-100 sm:aspect-square">
                                        <img
                                            src={item.image}
                                            alt={item.name}
                                            loading="lazy"
                                            className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                                        />
                                    </div>

                                    <div className="flex flex-1 flex-col gap-1.5 p-3 sm:gap-2 sm:p-4">
                                        <span className="w-fit rounded-full bg-[#F7E3E0] px-2.5 py-0.5 text-[10px] font-medium text-[#6B1E28] sm:px-3 sm:py-1 sm:text-xs">
                                            {item.category}
                                        </span>

                                        <h3 className="text-sm font-semibold leading-snug text-neutral-900 sm:text-base">
                                            {item.name}
                                        </h3>

                                        <p className="line-clamp-2 text-xs leading-relaxed text-neutral-500 sm:text-sm">
                                            {item.description}
                                        </p>

                                        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                                            <p className="text-base font-semibold text-[#3A1A1F] sm:text-lg">
                                                ₱{item.price}
                                            </p>

                                            <button
                                                type="button"
                                                onClick={() => addToCart(item.id)}
                                                className="flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[#6B1E28] px-2.5 py-1.5 text-xs font-medium text-white transition-all duration-200 hover:bg-[#5A1821] active:scale-95 sm:px-3.5 sm:text-sm"
                                            >
                                                <Plus className="size-3.5" />

                                                <span>
                                                    {qtyInCart > 0
                                                        ? `Add (${qtyInCart})`
                                                        : 'Add to Cart'}
                                                </span>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {filteredItems.length === 0 && (
                        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#eadfd9] bg-white py-16 text-center">
                            <Coffee className="size-6 text-neutral-300" />

                            <p className="text-sm text-neutral-500">
                                No items in this category yet.
                            </p>
                        </div>
                    )}
                </main>

                {/* Mobile Floating Cart Bar */}
                {cartCount > 0 && !cartOpen && !trackingOpen && (
                    <div className="fixed inset-x-4 bottom-4 z-40 sm:hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
                        <button
                            type="button"
                            onClick={() => setCartOpen(true)}
                            className="flex w-full cursor-pointer items-center justify-between rounded-2xl bg-[#6B1E28] px-4 py-3.5 text-sm font-semibold text-white shadow-xl shadow-[#6B1E28]/30 transition active:scale-[0.98]"
                        >
                            <span className="flex items-center gap-2.5">
                                <span className="flex size-6 items-center justify-center rounded-full bg-white/20 text-xs font-bold">
                                    {cartCount}
                                </span>

                                <span>View Cart</span>
                            </span>

                            <span className="font-serif text-base font-bold">
                                ₱{subtotal.toLocaleString()}
                            </span>
                        </button>
                    </div>
                )}
            </div>

            {/* Slide-Out Cart Drawer */}
            {cartOpen && (
                <div
                    className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs animate-in fade-in duration-200"
                    onClick={() => setCartOpen(false)}
                >
                    <div
                        className="flex h-[100dvh] w-full flex-col bg-white shadow-2xl animate-in slide-in-from-right duration-300 sm:max-w-md"
                        onClick={(event) => event.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex shrink-0 items-center justify-between border-b border-neutral-100 px-5 py-4">
                            <div>
                                <h2 className="font-serif text-lg font-semibold text-[#3A1A1F]">
                                    Your Cart
                                </h2>

                                {itemCount > 0 && (
                                    <p className="text-xs text-neutral-400">
                                        {itemCount} item
                                        {itemCount === 1 ? '' : 's'} selected
                                    </p>
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={() => setCartOpen(false)}
                                aria-label="Close cart"
                                className="cursor-pointer rounded-full p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-600"
                            >
                                <X className="size-5" />
                            </button>
                        </div>

                        {/* Scrollable Items + Guest Checkout Form */}
                        <div className="flex-1 overflow-y-auto px-5 py-4">
                            {cartLines.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-14 text-center">
                                    <ShoppingCart className="mb-2.5 size-8 text-neutral-300" />

                                    <p className="text-sm font-medium text-neutral-500">
                                        Your cart is empty.
                                    </p>

                                    <p className="mt-1 text-xs text-neutral-400">
                                        Add coffee, pastries, or meals from the menu to start an order.
                                    </p>
                                </div>
                            ) : (
                                <div className="flex flex-col gap-5">
                                    <div className="flex flex-col gap-3.5">
                                        {cartLines.map(({ item, quantity }) => (
                                            <div
                                                key={item.id}
                                                className="flex items-center gap-3 rounded-xl border border-neutral-100 bg-[#fcf8f5]/60 p-2.5"
                                            >
                                                <div className="size-14 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
                                                    <img
                                                        src={item.image}
                                                        alt={item.name}
                                                        className="size-full object-cover"
                                                    />
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-medium text-neutral-900">
                                                        {item.name}
                                                    </p>

                                                    <p className="text-sm font-semibold text-[#6B1E28]">
                                                        ₱{item.price}
                                                    </p>
                                                </div>

                                                <div className="flex shrink-0 items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            decrementItem(item.id)
                                                        }
                                                        aria-label={`Decrease ${item.name}`}
                                                        className="flex size-7 cursor-pointer items-center justify-center rounded-full bg-neutral-100 text-neutral-600 transition hover:bg-neutral-200 active:scale-95"
                                                    >
                                                        <Minus className="size-3.5" />
                                                    </button>

                                                    <span className="w-5 text-center text-sm font-semibold">
                                                        {quantity}
                                                    </span>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            incrementItem(item.id)
                                                        }
                                                        aria-label={`Increase ${item.name}`}
                                                        className="flex size-7 cursor-pointer items-center justify-center rounded-full bg-[#6B1E28] text-white transition hover:bg-[#5A1821] active:scale-95"
                                                    >
                                                        <Plus className="size-3.5" />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Guest Details */}
                                    <div className="space-y-3 border-t border-neutral-100 pt-4">
                                        <div>
                                            <label className="mb-1.5 block text-xs font-semibold text-neutral-700 sm:text-sm">
                                                Guest Name
                                            </label>

                                            <input
                                                type="text"
                                                value={guestName}
                                                onChange={(e) =>
                                                    setGuestName(e.target.value)
                                                }
                                                placeholder="Enter your name"
                                                className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-700 focus:border-[#6B1E28] focus:outline-none"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1.5 block text-xs font-semibold text-neutral-700 sm:text-sm">
                                                Contact Number
                                            </label>

                                            <input
                                                type="text"
                                                value={guestPhone}
                                                onChange={(e) =>
                                                    setGuestPhone(e.target.value)
                                                }
                                                placeholder="0917 123 4567"
                                                className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-700 focus:border-[#6B1E28] focus:outline-none"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1.5 block text-xs font-semibold text-neutral-700 sm:text-sm">
                                                Pickup Time
                                            </label>

                                            <select
                                                value={pickupTime}
                                                onChange={(event) =>
                                                    setPickupTime(
                                                        event.target.value,
                                                    )
                                                }
                                                className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-700 focus:border-[#6B1E28] focus:outline-none"
                                            >
                                                {pickupOptions.map((option) => (
                                                    <option
                                                        key={option}
                                                        value={option}
                                                    >
                                                        {option}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Pinned Checkout Footer */}
                        {cartLines.length > 0 && (
                            <div className="flex shrink-0 flex-col gap-3 border-t border-neutral-100 bg-white px-5 py-4">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-neutral-500">
                                        Subtotal ({itemCount} item
                                        {itemCount === 1 ? '' : 's'})
                                    </span>

                                    <span className="font-serif text-lg font-bold text-[#3A1A1F]">
                                        ₱{subtotal.toLocaleString()}
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    onClick={handlePlaceOrder}
                                    className="w-full cursor-pointer rounded-xl bg-[#6B1E28] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5A1821] active:scale-[0.99]"
                                >
                                    Place Order · ₱{subtotal.toLocaleString()}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Order Status Tracking Modal */}
            {trackingOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs animate-in fade-in duration-200 sm:p-4"
                    onClick={closeTrackingModal}
                >
                    <div
                        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#eadfd9] bg-[#fcf8f5] shadow-2xl animate-in zoom-in-95 duration-200 sm:max-h-[88vh] sm:rounded-3xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="relative shrink-0 bg-gradient-to-r from-[#7d1933] via-[#6B1E28] to-[#561123] px-5 py-4 text-white sm:px-6 sm:py-5">
                            <button
                                type="button"
                                onClick={closeTrackingModal}
                                aria-label="Close Order Status Tracking"
                                className="absolute right-3.5 top-3.5 cursor-pointer rounded-full bg-white/12 p-2 text-white/90 transition hover:bg-white/25 active:scale-95 sm:right-4 sm:top-4"
                            >
                                <X className="size-4" />
                            </button>

                            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#f7d8d8]">
                                <Coffee size={11} />
                                Balay Café
                            </span>

                            <h2 className="mt-2 pr-8 font-serif text-xl font-semibold tracking-tight text-white sm:text-2xl">
                                Order Status Tracking
                            </h2>

                            <p className="mt-1 text-xs text-white/75">
                                Type or paste your order token or queue number below to check live preparation status.
                            </p>
                        </div>

                        {/* Live Search Bar */}
                        <div className="shrink-0 border-b border-[#eadfd9] bg-white px-4 py-3.5 sm:px-6 sm:py-4">
                            <div className="relative">
                                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8c6e73]" />

                                <input
                                    type="text"
                                    autoFocus
                                    value={tokenInput}
                                    onChange={(e) =>
                                        setTokenInput(e.target.value)
                                    }
                                    placeholder="Enter order token (gst_ord_...) or queue #"
                                    className="h-11 w-full rounded-2xl border border-[#d8bec2] bg-[#fcf8f5] pl-10 pr-10 font-mono text-xs text-[#27191b] placeholder:font-sans placeholder:text-[#8c6e73] transition focus:border-[#7d1933] focus:bg-white focus:outline-none sm:text-sm"
                                />

                                {tokenInput && (
                                    <button
                                        type="button"
                                        onClick={() => setTokenInput('')}
                                        aria-label="Clear search"
                                        className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-600"
                                    >
                                        <X className="size-4" />
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Live Results Area */}
                        {tokenInput.trim() !== '' && (
                            <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
                                {searchedOrders.length === 0 ? (
                                    <div className="rounded-2xl border border-[#eadfd9] bg-white px-5 py-8 text-center animate-in fade-in duration-200 sm:px-6 sm:py-9">
                                        <span className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-[#F7E3E0] text-[#7d1933]">
                                            <KeyRound className="size-5" />
                                        </span>

                                        <p className="mt-3 break-words font-serif text-base font-semibold text-[#32191e] sm:text-lg">
                                            No order found for &ldquo;
                                            {tokenInput}&rdquo;
                                        </p>

                                        <p className="mt-1 text-xs text-[#765f63]">
                                            Please double-check your café order token or queue number and try again.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
                                        {searchedOrders.map((order) => {
                                            const statusMeta =
                                                ORDER_STATUS_META[order.status];

                                            const isCancelled =
                                                order.status === 'cancelled';

                                            return (
                                                <div
                                                    key={order.id}
                                                    className="overflow-hidden rounded-2xl border border-[#eadfd9] bg-white shadow-sm"
                                                >
                                                    {/* Ticket Header */}
                                                    <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#f0e4e1] bg-[#fcf8f5] px-4 py-3 sm:px-5 sm:py-3.5">
                                                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                                            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#7d1933] text-white shadow-xs">
                                                                <Coffee className="size-4" />
                                                            </span>

                                                            <div className="min-w-0">
                                                                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                                                    <p className="font-serif text-base font-bold text-[#32191e]">
                                                                        Order{' '}
                                                                        {order.queueNumber}
                                                                    </p>

                                                                    <span
                                                                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold sm:px-2.5 sm:text-[11px] ${statusMeta.badgeClass}`}
                                                                    >
                                                                        {order.status ===
                                                                            'preparing' && (
                                                                            <span className="size-1.5 animate-pulse rounded-full bg-[#7d1933]" />
                                                                        )}

                                                                        {statusMeta.label}
                                                                    </span>
                                                                </div>

                                                                <p className="mt-0.5 break-all font-mono text-[11px] text-[#8c6e73]">
                                                                    {order.accessToken}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleCopyToken(
                                                                    order.accessToken,
                                                                )
                                                            }
                                                            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#e3d1ce] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#6B1E28] transition hover:border-[#7d1933] hover:bg-[#fff6f5] active:scale-95"
                                                        >
                                                            {copiedToken ===
                                                            order.accessToken ? (
                                                                <>
                                                                    <Check className="size-3.5 text-emerald-600" />

                                                                    <span className="text-emerald-700">
                                                                        Copied
                                                                    </span>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <Copy className="size-3.5" />

                                                                    <span>
                                                                        Copy Token
                                                                    </span>
                                                                </>
                                                            )}
                                                        </button>
                                                    </div>

                                                    <div className="space-y-4 p-4 sm:p-5">
                                                        {/* Progress Stepper */}
                                                        {!isCancelled ? (
                                                            <div className="rounded-xl border border-[#f0e4e1] bg-[#fcf8f5]/70 px-3.5 py-3 sm:px-4 sm:py-3.5">
                                                                <div className="flex items-center justify-between">
                                                                    {TRACKING_STEPS.map(
                                                                        (label, idx) => {
                                                                            const isDone =
                                                                                statusMeta.stepIndex >
                                                                                    idx ||
                                                                                (statusMeta.stepIndex >=
                                                                                    2 &&
                                                                                    idx ===
                                                                                        2);

                                                                            const isCurrent =
                                                                                statusMeta.stepIndex ===
                                                                                    idx &&
                                                                                statusMeta.stepIndex <
                                                                                    2;

                                                                            return (
                                                                                <div
                                                                                    key={label}
                                                                                    className="flex flex-1 items-center last:flex-none"
                                                                                >
                                                                                    <div className="flex flex-col items-center gap-1 sm:flex-row sm:gap-2">
                                                                                        <span
                                                                                            className={`flex size-6 items-center justify-center rounded-full text-[11px] font-bold transition-all ${
                                                                                                isDone
                                                                                                    ? 'bg-[#254d38] text-white'
                                                                                                    : isCurrent
                                                                                                      ? 'bg-[#7d1933] text-white ring-4 ring-[#7d1933]/15'
                                                                                                      : 'border border-[#dccbc7] bg-white text-[#9c8488]'
                                                                                            }`}
                                                                                        >
                                                                                            {isDone ? (
                                                                                                <Check className="size-3.5" />
                                                                                            ) : (
                                                                                                idx + 1
                                                                                            )}
                                                                                        </span>

                                                                                        <span
                                                                                            className={`text-[11px] font-semibold sm:text-xs ${
                                                                                                isDone ||
                                                                                                isCurrent
                                                                                                    ? 'text-[#32191e]'
                                                                                                    : 'text-[#9c8488]'
                                                                                            }`}
                                                                                        >
                                                                                            {label}
                                                                                        </span>
                                                                                    </div>

                                                                                    {idx <
                                                                                        TRACKING_STEPS.length -
                                                                                            1 && (
                                                                                        <div
                                                                                            className={`mx-1.5 h-0.5 flex-1 rounded-full transition-colors sm:mx-2.5 ${
                                                                                                statusMeta.stepIndex >
                                                                                                idx
                                                                                                    ? 'bg-[#254d38]'
                                                                                                    : 'bg-[#e6d9d5]'
                                                                                            }`}
                                                                                        />
                                                                                    )}
                                                                                </div>
                                                                            );
                                                                        },
                                                                    )}
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                                                                This café order has been cancelled.
                                                            </div>
                                                        )}

                                                        {/* Guest & Pickup Info */}
                                                        <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-[#f0e4e1] bg-[#fcf8f5]/50 p-3.5 text-xs sm:grid-cols-2 sm:gap-3">
                                                            <div className="flex items-start gap-2">
                                                                <User className="mt-0.5 size-3.5 shrink-0 text-[#7d1933]" />

                                                                <div className="min-w-0">
                                                                    <p className="text-[11px] text-[#8c6e73]">
                                                                        Guest
                                                                    </p>

                                                                    <p className="truncate font-semibold text-[#32191e]">
                                                                        {order.guestName}
                                                                    </p>
                                                                </div>
                                                            </div>

                                                            <div className="flex items-start gap-2">
                                                                <Clock className="mt-0.5 size-3.5 shrink-0 text-[#7d1933]" />

                                                                <div className="min-w-0">
                                                                    <p className="text-[11px] text-[#8c6e73]">
                                                                        Pickup
                                                                    </p>

                                                                    <p className="truncate font-semibold text-[#32191e]">
                                                                        {order.pickupTime}
                                                                    </p>
                                                                </div>
                                                            </div>

                                                            <div className="flex items-start gap-2">
                                                                <Phone className="mt-0.5 size-3.5 shrink-0 text-[#7d1933]" />

                                                                <div className="min-w-0">
                                                                    <p className="text-[11px] text-[#8c6e73]">
                                                                        Contact
                                                                    </p>

                                                                    <p className="truncate font-semibold text-[#32191e]">
                                                                        {order.guestPhone}
                                                                    </p>
                                                                </div>
                                                            </div>

                                                            <div className="flex items-start gap-2">
                                                                <Receipt className="mt-0.5 size-3.5 shrink-0 text-[#7d1933]" />

                                                                <div className="min-w-0">
                                                                    <p className="text-[11px] text-[#8c6e73]">
                                                                        Placed
                                                                    </p>

                                                                    <p className="truncate font-semibold text-[#32191e]">
                                                                        {order.createdAt}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* Itemized Summary */}
                                                        <div>
                                                            <p className="mb-2.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#8c6e73]">
                                                                Order Items
                                                            </p>

                                                            <div className="divide-y divide-[#f3eae7] rounded-xl border border-[#f0e4e1] bg-white">
                                                                {order.items.map(
                                                                    (line) => (
                                                                        <div
                                                                            key={line.itemId}
                                                                            className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                                                                        >
                                                                            <div className="flex min-w-0 items-center gap-2.5">
                                                                                <img
                                                                                    src={line.image}
                                                                                    alt={line.name}
                                                                                    className="size-9 shrink-0 rounded-lg object-cover"
                                                                                />

                                                                                <div className="min-w-0">
                                                                                    <p className="truncate text-xs font-semibold text-[#32191e]">
                                                                                        {line.name}
                                                                                    </p>

                                                                                    <p className="text-[11px] text-[#8c6e73]">
                                                                                        {line.quantity}{' '}
                                                                                        × ₱
                                                                                        {line.price.toLocaleString()}
                                                                                    </p>
                                                                                </div>
                                                                            </div>

                                                                            <span className="shrink-0 text-xs font-semibold text-[#32191e]">
                                                                                ₱
                                                                                {(
                                                                                    line.price *
                                                                                    line.quantity
                                                                                ).toLocaleString()}
                                                                            </span>
                                                                        </div>
                                                                    ),
                                                                )}
                                                            </div>

                                                            <div className="mt-3 flex items-center justify-between px-1">
                                                                <span className="text-xs font-semibold text-[#765f63]">
                                                                    Total Amount
                                                                </span>

                                                                <span className="font-serif text-lg font-bold text-[#7d1933]">
                                                                    ₱
                                                                    {order.totalAmount.toLocaleString()}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {/* Footer Reminder */}
                                                        <div className="flex items-center gap-2 rounded-xl bg-[#eef6f1] px-3.5 py-2.5 text-xs font-medium text-[#254d38]">
                                                            <CheckCircle2 className="size-4 shrink-0" />

                                                            <span>
                                                                Present queue{' '}
                                                                <strong>
                                                                    {order.queueNumber}
                                                                </strong>{' '}
                                                                or your order token at the Balay Café counter.
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}
