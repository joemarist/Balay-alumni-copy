import { Check } from 'lucide-react';
import type { Venue } from '@/types';
import {
    FormField,
    emptySelectClass,
    inputClass,
} from '@/components/guest-reservations/form-field';
import { eventTypes, formatPeso } from '@/lib/guest-booking-utils';
import {
    isEmailValid,
    isGuestCountValid,
    isPhoneValid,
} from '@/lib/booking-validation';
import type { BookingForm, UpdateBookingForm } from './booking-types';

type Props = {
    venue: Venue;
    form: BookingForm;
    updateForm: UpdateBookingForm;
};

// Same as inputClass but with a red border, swapped instead of added so the colors do not clash
const invalidInputClass = inputClass
    .replace('border-neutral-200', 'border-red-400')
    .replace('focus:border-[#6B1E28]', 'focus:border-red-500');

// Step 1: venue summary, guest contact info, event type and guest count
export function BookingDetailsStep({ venue, form, updateForm }: Props) {
    const showEmailError =
        form.guestEmail.trim() !== '' && !isEmailValid(form.guestEmail);
    const showPhoneError =
        form.guestPhone !== '' && !isPhoneValid(form.guestPhone);
    const showCountError =
        form.guestCount !== '' && !isGuestCountValid(form, venue);

    return (
        <div className="flex flex-col gap-4 animate-in fade-in duration-200">
            <div className="aspect-video overflow-hidden rounded-lg bg-neutral-100">
                <img
                    src={venue.image || '/images/venue/venue-functionhall.png'}
                    alt={venue.name}
                    className="size-full object-cover"
                />
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-neutral-50 p-3">
                    <p className="text-xs text-neutral-500">Capacity</p>
                    <p className="font-semibold text-[#3A1A1F]">
                        {venue.minimum_capacity_pax}-
                        {venue.maximum_capacity_pax} pax
                    </p>
                </div>
                <div className="rounded-lg bg-neutral-50 p-3">
                    <p className="text-xs text-neutral-500">
                        Base Rate ({venue.minimum_booking_hours} hrs)
                    </p>
                    <p className="font-semibold text-[#3A1A1F]">
                        {formatPeso(Number(venue.rate))}
                    </p>
                </div>
            </div>

            <div className="rounded-lg bg-neutral-50 p-4">
                <p className="mb-2 text-sm font-medium text-[#6B1E28]">
                    Inclusions
                </p>
                <div className="grid grid-cols-1 gap-x-4 gap-y-1.5 text-sm text-neutral-700 sm:grid-cols-2">
                    {venue.inclusions.map((inclusion) => (
                        <span
                            key={inclusion}
                            className="flex items-center gap-1.5"
                        >
                            <Check className="size-3.5 shrink-0 text-emerald-600" />
                            {inclusion}
                        </span>
                    ))}
                </div>
                {venue.note && (
                    <p className="mt-3 border-t border-neutral-200 pt-2 text-xs text-[#6B1E28]">
                        {venue.note}
                    </p>
                )}
            </div>

            {/* Guest contact information */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField
                    label="Guest Full Name"
                    className="sm:col-span-2"
                    required
                >
                    <input
                        type="text"
                        required
                        value={form.guestName}
                        onChange={(e) => updateForm('guestName', e.target.value)}
                        placeholder="Maria Santos"
                        className={inputClass}
                    />
                </FormField>
                <FormField label="Email Address" required>
                    <input
                        type="email"
                        required
                        value={form.guestEmail}
                        onChange={(e) =>
                            updateForm('guestEmail', e.target.value)
                        }
                        placeholder="email@example.com"
                        className={inputClass}
                    />
                    {showEmailError && (
                        <p className="mt-1.5 text-xs text-red-600">
                            Enter a valid email address.
                        </p>
                    )}
                </FormField>
                <FormField label="Contact Number" required>
                    <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={11}
                        required
                        value={form.guestPhone}
                        onChange={(e) =>
                            updateForm(
                                'guestPhone',
                                e.target.value.replace(/\D/g, '').slice(0, 11),
                            )
                        }
                        placeholder="09171234567"
                        aria-invalid={showPhoneError}
                        className={showPhoneError ? invalidInputClass : inputClass}
                    />
                    {showPhoneError && (
                        <p className="mt-1.5 text-xs text-red-600">
                            Number must start with 09 and have 11 digits, like
                            09171234567.
                        </p>
                    )}
                </FormField>
            </div>

            <FormField label="Event Type" required>
                <select
                    required
                    value={form.eventType}
                    onChange={(e) => updateForm('eventType', e.target.value)}
                    className={`${inputClass} ${
                        form.eventType === '' ? emptySelectClass : ''
                    }`}
                >
                    <option value="" disabled>
                        Select event type
                    </option>
                    {eventTypes.map((type) => (
                        <option
                            key={type}
                            value={type}
                            className="text-neutral-700"
                        >
                            {type}
                        </option>
                    ))}
                </select>
            </FormField>

            <FormField label="Guest Count" required>
                <input
                    type="number"
                    required
                    min={venue.minimum_capacity_pax}
                    max={venue.maximum_capacity_pax}
                    value={form.guestCount}
                    onChange={(e) => updateForm('guestCount', e.target.value)}
                    placeholder={`${venue.minimum_capacity_pax}-${venue.maximum_capacity_pax} guests`}
                    className={inputClass}
                />
                <p
                    className={`mt-1.5 text-xs ${
                        showCountError ? 'text-red-600' : 'text-neutral-500'
                    }`}
                >
                    This venue accepts bookings for {venue.minimum_capacity_pax}
                    -{venue.maximum_capacity_pax} guests.
                </p>
            </FormField>
        </div>
    );
}
