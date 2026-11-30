// Shared constants for the guest reservation pages
export const venueFilters = [
    'All',
    'Function Hall',
    'Conference',
    'Whole Venue',
] as const;

export const eventTypes = [
    'Reunion / Alumni Event',
    'Wedding',
    'Birthday Party',
    'Corporate Event',
    'Conference / Seminar',
    'Other',
];

export const timeSlots = [
    '8:00 AM',
    '9:00 AM',
    '10:00 AM',
    '11:00 AM',
    '12:00 PM',
    '1:00 PM',
    '2:00 PM',
    '3:00 PM',
    '4:00 PM',
    '5:00 PM',
    '6:00 PM',
    '7:00 PM',
    '8:00 PM',
    '9:00 PM',
    '10:00 PM',
];

export const paymentMethods = ['GCash', 'Bank Transfer', 'Cash at Venue'] as const;

export const SERVICE_FEE_RATE = 0;


// Money helpers
export function parseRate(rate: string): number {
    return Number(rate.replace(/[^\d.]/g, ''));
}

// Peso with two decimals, used for most prices
export function formatPeso(value: number): string {
    return `₱${value.toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

// Peso with the default locale format, used for add-ons and package prices
export function formatPesoShort(value: number | string): string {
    return `₱${Number(value).toLocaleString()}`;
}


// Time helpers
export function convertTo24Hour(time: string): string {
    const [timePart, modifier] = time.split(' ');
    let [hours, minutes] = timePart.split(':').map(Number);

    if (modifier === 'PM' && hours !== 12) {
        hours += 12;
    }

    if (modifier === 'AM' && hours === 12) {
        hours = 0;
    }

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function calculateDurationInHours(
    startTime: string,
    endTime: string,
): number {
    // Nothing to calculate until both times are chosen
    if (!startTime || !endTime) {
        return 0;
    }

    const start = convertTo24Hour(startTime);
    const end = convertTo24Hour(endTime);

    const [startHour, startMinute] = start.split(':').map(Number);
    const [endHour, endMinute] = end.split(':').map(Number);

    const startMinutes = startHour * 60 + startMinute;
    const endMinutes = endHour * 60 + endMinute;

    if (endMinutes <= startMinutes) {
        return 0;
    }

    return (endMinutes - startMinutes) / 60;
}
