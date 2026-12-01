import {
    Calendar,
    Check,
    Clock,
    Copy,
    CreditCard,
    Mail,
    Phone,
    Upload,
    User,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { canSubmitPayment, getPaymentSummary } from '@/lib/guest-payment';
import type {
    GuestPayment,
    GuestPaymentStatus,
    GuestReservation,
} from '@/lib/guest-reservation-types';

type Props = {
    reservation: GuestReservation;
    copiedToken: string | null;
    onCopyToken: (token: string) => void;
    onSubmitProof: (reservation: GuestReservation) => void;
};

const iconClass = 'mt-0.5 size-4 shrink-0 text-[#7d1933]';
const sectionTitleClass =
    'mb-3 text-[11px] font-bold uppercase tracking-[0.18em] text-[#7d1933]';

const paymentStatusStyles: Record<GuestPaymentStatus, string> = {
    Pending: 'bg-amber-100 text-amber-800',
    Confirmed: 'bg-emerald-100 text-emerald-800',
    Rejected: 'bg-rose-100 text-rose-800',
};

const paymentTypeLabels: Record<string, string> = {
    full: 'Full Payment',
    downpayment: 'Downpayment',
    balance: 'Balance',
};


// Label and value pair used in the reservation details grid
function DetailItem({
    label,
    children,
    className,
    valueClassName = 'font-semibold text-[#32191e]',
}: {
    label: string;
    children: ReactNode;
    className?: string;
    valueClassName?: string;
}) {
    return (
        <div className={className}>
            <p className="text-xs text-[#8c6e73]">{label}</p>
            <p className={valueClassName}>{children}</p>
        </div>
    );
}

// Guest contact item with an icon on the left
function GuestInfoItem({
    icon,
    label,
    value,
    valueClassName,
}: {
    icon: ReactNode;
    label: string;
    value: string;
    valueClassName: string;
}) {
    return (
        <div className="flex min-w-0 items-start gap-2.5">
            {icon}
            <div className="min-w-0">
                <p className="text-xs text-[#8c6e73]">{label}</p>
                <p className={`${valueClassName} font-semibold text-[#32191e]`}>
                    {value}
                </p>
            </div>
        </div>
    );
}

// Amount shown in the money box (Total, Paid, Balance)
function MoneyItem({
    label,
    amount,
    amountClassName,
    className,
}: {
    label: string;
    amount: number;
    amountClassName: string;
    className: string;
}) {
    return (
        <div className={className}>
            <p className="text-xs text-[#8c6e73]">{label}</p>
            <p
                className={`font-serif text-base font-bold sm:text-lg ${amountClassName}`}
            >
                ₱{amount.toLocaleString()}
            </p>
        </div>
    );
}

// Every payment the guest submitted and what staff decided
function PaymentHistory({ payments }: { payments: GuestPayment[] }) {
    if (payments.length === 0) {
        return null;
    }

    return (
        <div className="rounded-2xl border border-[#eadfd9] bg-white p-4">
            <p className={sectionTitleClass}>Payment History</p>
            <ul className="space-y-2.5 text-sm">
                {payments.map((payment) => (
                    <li key={payment.id} className="rounded-xl bg-[#fcf8f5] p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-[#32191e]">
                                {paymentTypeLabels[payment.paymentType] ??
                                    payment.paymentType}{' '}
                                · ₱{payment.amount.toLocaleString()}
                            </span>
                            <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${paymentStatusStyles[payment.status]}`}
                            >
                                {payment.status}
                            </span>
                        </div>
                        <p className="mt-1 text-xs text-[#765f63]">
                            {payment.paymentMethod} · Ref: {payment.referenceNumber}
                        </p>
                        {payment.status === 'Rejected' && payment.adminRemarks && (
                            <p className="mt-1 text-xs text-rose-700">
                                Reason: {payment.adminRemarks}
                            </p>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    );
}

// The button or message next to the money box, depends on where the payment stands
function PaymentAction({
    reservation,
    onSubmitProof,
}: {
    reservation: GuestReservation;
    onSubmitProof: (reservation: GuestReservation) => void;
}) {
    const { confirmed, remaining, hasPending } = getPaymentSummary(reservation);
    const status: string = reservation.status;

    const notice =
        'inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-center text-xs font-semibold sm:w-auto';

    if (remaining === 0) {
        return (
            <span className={`${notice} bg-emerald-50 text-emerald-800`}>
                <Check className="size-4 shrink-0" />
                Fully Paid
            </span>
        );
    }

    if (hasPending) {
        return (
            <span className={`${notice} bg-amber-50 text-amber-800`}>
                <Clock className="size-4 shrink-0" />
                Awaiting Verification
            </span>
        );
    }

    if (status !== 'Pending' && status !== 'Approved') {
        return (
            <span className={`${notice} bg-neutral-100 text-neutral-600`}>
                Closed for payment
            </span>
        );
    }

    if (canSubmitPayment(reservation)) {
        return (
            <button
                type="button"
                onClick={() => onSubmitProof(reservation)}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#6B1E28] px-5 py-3 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#581821] active:scale-95 sm:w-auto"
            >
                <Upload className="size-4" />
                {confirmed > 0 ? 'Pay Remaining Balance' : 'Submit Payment Proof'}
            </button>
        );
    }

    return (
        <span className={`${notice} bg-neutral-100 text-neutral-600`}>
            Pay in cash at the venue. Staff will record your payment.
        </span>
    );
}

export function ReservationTicket({
    reservation,
    copiedToken,
    onCopyToken,
    onSubmitProof,
}: Props) {
    const { confirmed, remaining, hasPending } = getPaymentSummary(reservation);
    const isCopied = copiedToken === reservation.accessToken;

    const paymentBadge = hasPending
        ? {
              className: 'bg-amber-100 text-amber-800',
              text: 'Payment Pending Verification',
          }
        : confirmed > 0 && remaining === 0
          ? {
                className: 'bg-emerald-100 text-emerald-800',
                text: 'Payment Confirmed',
            }
          : confirmed > 0
            ? {
                  className: 'bg-sky-100 text-sky-800',
                  text: 'Partially Paid',
              }
            : {
                  className: 'bg-rose-100 text-rose-800',
                  text: 'Awaiting Payment Proof',
              };

    return (
        <div className="overflow-hidden rounded-3xl border border-[#eadfd9] bg-white shadow-md">
            {/* Ticket top banner */}
            <div className="flex flex-col justify-between gap-3 bg-[#7d1933] px-4 py-4 text-white sm:flex-row sm:items-center sm:px-6">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#f7d8d8] sm:text-sm">
                            Booking {reservation.referenceCode}
                        </span>
                        <span className="break-all rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-[11px] text-white sm:text-xs">
                            Token: {reservation.accessToken}
                        </span>
                        <button
                            type="button"
                            onClick={() => onCopyToken(reservation.accessToken)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white transition hover:bg-white/30 active:scale-95"
                        >
                            {isCopied ? (
                                <>
                                    <Check className="size-3" />
                                    <span>Copied</span>
                                </>
                            ) : (
                                <>
                                    <Copy className="size-3" />
                                    <span>Copy</span>
                                </>
                            )}
                        </button>
                    </div>
                    <h3 className="mt-1.5 font-serif text-xl font-semibold sm:text-2xl">
                        {reservation.venueName}
                    </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
                        Status: {reservation.status}
                    </span>
                    <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${paymentBadge.className}`}
                    >
                        {paymentBadge.text}
                    </span>
                </div>
            </div>

            <div className={`mx-4 mt-4 rounded-xl border px-4 py-3 text-sm font-semibold sm:mx-6 ${reservation.venuePrepared ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-amber-200 bg-amber-50 text-amber-800'}`}>
                {reservation.status !== 'Approved' && reservation.status !== 'Completed'
                    ? 'Venue preparation status will appear after your booking is approved.'
                    : reservation.venuePrepared
                        ? '✓ Your venue is prepared and ready for the event.'
                        : 'Your venue is being prepared by the staff.'}
            </div>

            {/* Full reservation details, matching what the guest submitted */}
            <div className="space-y-4 p-4 sm:space-y-5 sm:p-6">
                {/* Guest contact details */}
                <div className="rounded-2xl border border-[#eadfd9] bg-[#fcf8f5] p-4">
                    <p className={sectionTitleClass}>Guest Information</p>
                    <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                        <GuestInfoItem
                            icon={<User className={iconClass} />}
                            label="Guest Full Name"
                            value={reservation.guestName}
                            valueClassName="break-words"
                        />
                        <GuestInfoItem
                            icon={<Mail className={iconClass} />}
                            label="Email Address"
                            value={reservation.guestEmail}
                            valueClassName="break-all"
                        />
                        <GuestInfoItem
                            icon={<Phone className={iconClass} />}
                            label="Contact Number"
                            value={reservation.guestPhone}
                            valueClassName="break-words"
                        />
                    </div>
                </div>

                {/* Venue and event details */}
                <div className="rounded-2xl border border-[#eadfd9] bg-white p-4">
                    <p className={sectionTitleClass}>Reservation Details</p>
                    <div className="grid grid-cols-1 gap-3.5 text-sm sm:grid-cols-2 md:grid-cols-3">
                        <DetailItem label="Venue">
                            {reservation.venueName}
                        </DetailItem>
                        <DetailItem label="Event Package">
                            {reservation.packageName || 'Venue-Only Rental'}
                        </DetailItem>
                        <DetailItem label="Event Type">
                            {reservation.eventType}
                        </DetailItem>
                        <DetailItem
                            label="Event Date"
                            valueClassName="flex items-center gap-1.5 font-semibold text-[#32191e]"
                        >
                            <Calendar className="size-3.5 text-[#7d1933]" />
                            {reservation.eventDate}
                        </DetailItem>
                        <DetailItem label="Time & Duration">
                            {reservation.startTime} – {reservation.endTime} (
                            {reservation.durationHours} hrs)
                        </DetailItem>
                        <DetailItem label="Guest Count">
                            {reservation.guestCount} pax
                        </DetailItem>
                        <DetailItem
                            label="Payment Method"
                            valueClassName="flex items-center gap-1.5 font-semibold text-[#32191e]"
                        >
                            <CreditCard className="size-3.5 text-[#7d1933]" />
                            {reservation.paymentMethod}
                        </DetailItem>
                        {reservation.extensionHours > 0 && (
                            <DetailItem label="Extension Hours">
                                +{reservation.extensionHours} hrs
                            </DetailItem>
                        )}
                        {(reservation.selectedAddons?.length ?? 0) > 0 && (
                            <DetailItem
                                label="Selected Add-ons"
                                className="col-span-2 sm:col-span-1"
                            >
                                {reservation.selectedAddons
                                    .map((a) => a.name)
                                    .join(', ')}
                            </DetailItem>
                        )}
                    </div>

                    {reservation.specialRequests && (
                        <div className="mt-3 whitespace-pre-line border-t border-[#f0e4e1] pt-3 text-xs text-[#765f63]">
                            <strong className="text-[#32191e]">
                                Special Requests:
                            </strong>{' '}
                            {reservation.specialRequests}
                        </div>
                    )}
                </div>

                <PaymentHistory payments={reservation.payments} />

                {/* Money breakdown and payment action */}
                <div className="flex flex-col justify-between gap-4 rounded-2xl bg-[#fcf8f5] p-4 sm:flex-row sm:items-center">
                    <div className="grid flex-1 grid-cols-1 gap-2.5 divide-y divide-[#eadfd9]/70 sm:grid-cols-3 sm:gap-3 sm:divide-y-0">
                        <MoneyItem
                            label="Total Rate"
                            amount={reservation.totalAmount}
                            amountClassName="text-[#32191e]"
                            className="flex items-center justify-between sm:block"
                        />
                        <MoneyItem
                            label="Confirmed Paid"
                            amount={confirmed}
                            amountClassName="text-emerald-700"
                            className="flex items-center justify-between pt-2 sm:block sm:pt-0"
                        />
                        <MoneyItem
                            label="Remaining Balance"
                            amount={remaining}
                            amountClassName="text-[#7d1933]"
                            className="flex items-center justify-between pt-2 sm:block sm:pt-0"
                        />
                    </div>

                    <PaymentAction
                        reservation={reservation}
                        onSubmitProof={onSubmitProof}
                    />
                </div>
            </div>
        </div>
    );
}
