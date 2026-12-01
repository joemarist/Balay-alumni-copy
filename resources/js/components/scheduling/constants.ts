import type { PaymentStatus, StatusType } from './types';


// Shared form and button styles
export const inputClass = 'w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl min-h-[44px] px-4 text-sm text-gray-900 dark:text-white focus:border-rose-500 outline-none';
export const labelClass = 'text-xs font-bold text-gray-600 dark:text-slate-400 uppercase tracking-widest mb-1.5 block';
export const btnGhost = 'flex-1 sm:flex-none px-5 py-3 min-h-[44px] text-sm font-bold text-gray-600 dark:text-slate-300 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 rounded-xl cursor-pointer transition-colors truncate';
export const btnPrimary = 'flex-1 sm:flex-none px-5 py-3 min-h-[44px] text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 dark:bg-rose-700 dark:hover:bg-rose-600 rounded-xl cursor-pointer transition-colors shadow-md truncate';
export const navBtn = 'hover:bg-white dark:hover:bg-slate-800 text-gray-500 dark:text-slate-400 rounded-lg transition-colors flex items-center justify-center flex-shrink-0';


// Status colors and labels
export const STATUS_STYLE: Record<StatusType, { chip: string; badge: string; card: string; label: string }> = {
    Booked: {
        label: 'Confirmed',
        chip: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-900/60',
        badge: 'bg-rose-100 dark:bg-rose-900/50 text-rose-800 dark:text-rose-300',
        card: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/50',
    },
    Pending: {
        label: 'Pending',
        chip: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-900/60',
        badge: 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300',
        card: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/50',
    },
};

export const PAYMENT_LABEL: Record<PaymentStatus, string> = {
    unpaid: 'Unpaid',
    pending: 'Payment Pending',
    partial: 'Partially Paid',
    confirmed: 'Fully Paid',
    rejected: 'Payment Rejected',
};


// Week grid columns
export const GRID_COLUMNS = 'minmax(80px, 1.2fr) repeat(7, minmax(0, 1fr))';


// Booking options, keep these the same as StoreGuestReservationRequest.php
export const EVENT_TYPES = [
    'Reunion / Alumni Event',
    'Wedding',
    'Birthday Party',
    'Corporate Event',
    'Conference / Seminar',
    'Other',
];

export const RESERVATION_PAYMENT_METHODS = ['GCash', 'Bank Transfer', 'Cash at Venue'];

// Payment methods the admin can record, same as AdminGuestPaymentController
export const ADMIN_PAYMENT_METHODS = ['Cash', 'GCash', 'Bank Transfer'];

// Hourly slots from 8:00 AM to 10:00 PM
export const TIME_SLOTS = Array.from({ length: 15 }, (_, i) => {
    const hour = 8 + i;
    const hour12 = hour % 12 === 0 ? 12 : hour % 12;

    return `${hour12}:00 ${hour >= 12 ? 'PM' : 'AM'}`;
});
