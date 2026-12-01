import type { BackendBlock, BackendReservation, Block, GuestPackage, Reservation, Venue } from './types';


export const cn = (...classes: (string | undefined | false | null)[]) => classes.filter(Boolean).join(' ');


// Dates

export const formatDateStr = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');

    return `${y}-${m}-${day}`;
};

// Parse YYYY-MM-DD as a local date so the day never shifts with the timezone
export const parseDateStr = (s: string) => {
    const [y, m, d] = s.split('-').map(Number);

    return new Date(y, m - 1, d);
};

export const getWeekStart = (date: Date) => {
    const start = new Date(date);
    const day = start.getDay();
    start.setDate(start.getDate() - day + (day === 0 ? -6 : 1));

    return start;
};

export const buildMonthCells = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const shift = firstDay === 0 ? 6 : firstDay - 1;
    const prevMonthDays = new Date(year, month, 0).getDate();
    const cells: { day: number; isCurrentMonth: boolean; fullDate: Date }[] = [];

    for (let i = shift - 1; i >= 0; i--) {
        cells.push({ day: prevMonthDays - i, isCurrentMonth: false, fullDate: new Date(year, month - 1, prevMonthDays - i) });
    }

    for (let i = 1; i <= daysInMonth; i++) {
        cells.push({ day: i, isCurrentMonth: true, fullDate: new Date(year, month, i) });
    }

    const rows = Math.ceil(cells.length / 7);
    let nextDay = 1;

    while (cells.length < rows * 7) {
        cells.push({ day: nextDay, isCurrentMonth: false, fullDate: new Date(year, month + 1, nextDay) });
        nextDay++;
    }

    return { cells, rows };
};


// Time slots like "8:00 AM"

export const slotToMinutes = (slot: string) => {
    const match = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(slot);

    if (!match) {
        return null;
    }

    const hour = (Number(match[1]) % 12) + (match[3] === 'PM' ? 12 : 0);

    return hour * 60 + Number(match[2]);
};

export const minutesToSlot = (minutes: number) => {
    const hour = Math.floor(minutes / 60);

    if (minutes < 0 || hour >= 24) {
        return '';
    }

    const hour12 = hour % 12 === 0 ? 12 : hour % 12;

    return `${hour12}:${String(minutes % 60).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`;
};


// Price estimate, the server price is the final one

export const parseRate = (rate: string | number) => Number(String(rate).replace(/[^\d.]/g, '')) || 0;

type EstimateInput = {
    venue: Venue | undefined;
    pkg: GuestPackage | null;
    startTime: string;
    endTime: string;
    extensionHours: number;
    addonNames: string[];
};

export const estimateTotal = ({ venue, pkg, startTime, endTime, extensionHours, addonNames }: EstimateInput) => {
    if (!venue) {
        return null;
    }

    if (pkg) {
        const pivotRate = pkg.venues.find(v => v.id === venue.id)?.extension_rate_per_hour ?? 0;
        const addonTotal = pkg.addons
            .filter(addon => addonNames.includes(addon.name))
            .reduce((sum, addon) => sum + addon.price, 0);

        return pkg.price + addonTotal + extensionHours * pivotRate;
    }

    const start = slotToMinutes(startTime);
    const end = slotToMinutes(endTime);

    if (start === null || end === null || end <= start) {
        return null;
    }

    const duration = (end - start) / 60;
    const extraHours = Math.max(0, duration - Number(venue.minimum_booking_hours));

    return parseRate(venue.rate) + extraHours * parseRate(venue.extension_rate_per_hour);
};


// Text

export const getShortVenueName = (name: string) => {
    if (name.includes('Function Hall')) {
        return 'Function Hall';
    }

    if (name.includes('Conference Room')) {
        return 'Conference Room';
    }

    if (name.includes('Whole Area')) {
        return 'Whole Area';
    }

    return name;
};

export const firstErrorMessage = (errors: Record<string, unknown>, fallback: string) => {
    const first = Object.values(errors)[0];

    return Array.isArray(first) ? String(first[0]) : String(first ?? fallback);
};


// Data mapping

export const mapReservation = (r: BackendReservation): Reservation => ({
    id: r.id,
    referenceCode: r.reference_code,
    venueId: r.venue_id,
    venueName: r.venue_name,
    date: r.event_date,
    startTime: r.start_time,
    endTime: r.end_time,
    status: r.status === 'Approved' ? 'Booked' : 'Pending',
    eventName: r.event_type,
    clientName: r.guest_name,
    guestCount: r.guest_count,
    amount: r.total_amount,
    paymentStatus: r.payment_status,
    amountLocked: r.amount_locked,
});

export const mapBlock = (b: BackendBlock): Block => ({
    id: b.id,
    venueId: b.venue_id,
    date: b.block_date,
    reason: b.reason ?? 'Blocked',
});

export const groupByDate = <T extends { date: string }>(items: T[]) => {
    const map = new Map<string, T[]>();

    items.forEach(item => {
        const list = map.get(item.date) ?? [];
        list.push(item);
        map.set(item.date, list);
    });

    return map;
};
