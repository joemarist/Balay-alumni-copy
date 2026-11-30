import {
    FormField,
    emptySelectClass,
    inputClass,
} from '@/components/guest-reservations/form-field';
import { PriceRow } from '@/components/guest-reservations/price-row';
import { paymentMethods, parseRate } from '@/lib/guest-booking-utils';
import type { GuestEventPackage } from '@/lib/guest-store';
import type { Venue } from '@/types';
import type {
    BookingForm,
    BookingPricing,
    UpdateBookingForm,
} from './booking-types';

type Props = {
    venue: Venue;
    form: BookingForm;
    updateForm: UpdateBookingForm;
    selectedPackage: GuestEventPackage | null;
    pricing: BookingPricing;
};

// One line in the reservation summary, long values wrap instead of overflowing
function SummaryRow({
    label,
    value,
    valueClassName = 'text-right font-medium text-neutral-900',
}: {
    label: string;
    value: string;
    valueClassName?: string;
}) {
    return (
        <div className="flex justify-between gap-3">
            <dt className="shrink-0 text-neutral-500">{label}</dt>
            <dd className={valueClassName}>{value}</dd>
        </div>
    );
}

const wrapValue = 'min-w-0 break-words text-right font-medium text-neutral-900';

// Step 3: reservation summary, price breakdown and payment method
export function BookingConfirmStep({
    venue,
    form,
    updateForm,
    selectedPackage,
    pricing,
}: Props) {
    const {
        minimumBookingHours,
        automaticVenueExtensionHours,
        automaticVenueExtensionRate,
        automaticVenueExtensionAmount,
        venueRental,
        packageAmount,
        addonAmount,
        extensionHours,
        extensionAmount,
        serviceFee,
        total,
    } = pricing;

    return (
        <div className="flex flex-col gap-4 animate-in fade-in duration-200">
            <div className="rounded-lg bg-neutral-50 p-4">
                <p className="mb-3 font-medium text-[#6B1E28]">
                    Reservation Summary
                </p>
                <dl className="flex flex-col gap-2 text-sm">
                    <SummaryRow
                        label="Guest Full Name"
                        value={form.guestName}
                        valueClassName={wrapValue}
                    />
                    <SummaryRow
                        label="Contact"
                        value={`${form.guestPhone} · ${form.guestEmail}`}
                        valueClassName="min-w-0 break-all text-right font-medium text-neutral-900"
                    />
                    <SummaryRow
                        label="Venue"
                        value={venue.name}
                        valueClassName={wrapValue}
                    />
                    <SummaryRow label="Date" value={form.eventDate} />
                    <SummaryRow
                        label="Time"
                        value={`${form.startTime} – ${form.endTime}`}
                    />
                    <SummaryRow
                        label="Guests"
                        value={`${form.guestCount} pax`}
                    />
                    <SummaryRow
                        label="Event Type"
                        value={form.eventType}
                        valueClassName={wrapValue}
                    />
                </dl>
            </div>

            {/* Price breakdown */}
            <div className="rounded-lg border border-neutral-200 p-4">
                {selectedPackage && (
                    <PriceRow
                        label={selectedPackage.name}
                        amount={packageAmount}
                    />
                )}

                {addonAmount > 0 && (
                    <PriceRow
                        label="Add-ons"
                        amount={addonAmount}
                        className="mt-1.5 flex justify-between text-sm text-neutral-600"
                    />
                )}

                {extensionAmount > 0 && (
                    <PriceRow
                        label={`Venue Extension (${extensionHours} hrs)`}
                        amount={extensionAmount}
                        className="mt-1.5 flex justify-between text-sm text-neutral-600"
                    />
                )}

                {!selectedPackage && (
                    <>
                        <PriceRow
                            label={`Base Venue Rate (${minimumBookingHours} hrs)`}
                            amount={parseRate(String(venue.rate))}
                        />

                        {automaticVenueExtensionHours > 0 && (
                            <PriceRow
                                label={`Extension (${automaticVenueExtensionHours} hrs × ₱${automaticVenueExtensionRate.toLocaleString(
                                    'en-PH',
                                    {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                    },
                                )})`}
                                amount={automaticVenueExtensionAmount}
                                className="mt-1.5 flex justify-between text-sm text-neutral-600"
                            />
                        )}

                        <PriceRow
                            label="Venue Rental"
                            amount={venueRental}
                            className="mt-1.5 flex justify-between font-medium text-[#3A1A1F]"
                        />
                    </>
                )}

                <PriceRow
                    label="Service Fee (5%)"
                    amount={serviceFee}
                    className="mt-1.5 flex justify-between text-sm text-neutral-600"
                />

                <PriceRow
                    label="Total"
                    amount={total}
                    className="mt-2 flex justify-between border-t border-neutral-200 pt-2 font-semibold text-[#3A1A1F]"
                />
            </div>

            <FormField label="Payment Method" required>
                <select
                    required
                    value={form.paymentMethod}
                    onChange={(e) =>
                        updateForm(
                            'paymentMethod',
                            e.target.value as BookingForm['paymentMethod'],
                        )
                    }
                    className={`${inputClass} ${
                        form.paymentMethod === '' ? emptySelectClass : ''
                    }`}
                >
                    <option value="" disabled>
                        Select payment method
                    </option>
                    {paymentMethods.map((method) => (
                        <option
                            key={method}
                            value={method}
                            className="text-neutral-700"
                        >
                            {method}
                        </option>
                    ))}
                </select>
            </FormField>
        </div>
    );
}
