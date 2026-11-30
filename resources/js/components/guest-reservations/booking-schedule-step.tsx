import {
    FormField,
    emptySelectClass,
    inputClass,
} from '@/components/guest-reservations/form-field';
import { todayString } from '@/lib/booking-validation';
import { formatPesoShort, timeSlots } from '@/lib/guest-booking-utils';
import type { GuestEventPackage } from '@/lib/guest-store';
import type {
    BookingForm,
    BookingPricing,
    UpdateBookingForm,
} from './booking-types';

type Props = {
    form: BookingForm;
    updateForm: UpdateBookingForm;
    selectedPackage: GuestEventPackage | null;
    pricing: BookingPricing;
    onToggleAddon: (name: string) => void;
};

// Step 2: date, time, add-ons, extension hours and special requests
export function BookingScheduleStep({
    form,
    updateForm,
    selectedPackage,
    pricing,
    onToggleAddon,
}: Props) {
    const {
        durationHours,
        minimumBookingHours,
        hasMinimumDurationError,
        extensionRate,
    } = pricing;

    const hourLabel = (hours: number) => (hours === 1 ? '' : 's');

    const showEndTimeError =
        form.startTime !== '' && form.endTime !== '' && durationHours === 0;

    return (
        <div className="flex flex-col gap-4 animate-in fade-in duration-200">
            <FormField label="Event Date" required>
                <input
                    type="date"
                    required
                    min={todayString()}
                    value={form.eventDate}
                    onChange={(e) => updateForm('eventDate', e.target.value)}
                    className={inputClass}
                />
            </FormField>

            <div className="grid grid-cols-2 gap-3">
                <FormField label="Start Time" required>
                    <select
                        required
                        value={form.startTime}
                        onChange={(e) =>
                            updateForm('startTime', e.target.value)
                        }
                        className={`${inputClass} ${
                            form.startTime === '' ? emptySelectClass : ''
                        }`}
                    >
                        <option value="" disabled>
                            Select start time
                        </option>
                        {timeSlots.map((time) => (
                            <option
                                key={time}
                                value={time}
                                className="text-neutral-700"
                            >
                                {time}
                            </option>
                        ))}
                    </select>
                </FormField>
                <FormField label="End Time" required>
                    <select
                        required
                        value={form.endTime}
                        onChange={(e) => updateForm('endTime', e.target.value)}
                        className={`${inputClass} ${
                            form.endTime === '' ? emptySelectClass : ''
                        }`}
                    >
                        <option value="" disabled>
                            Select end time
                        </option>
                        {timeSlots.map((time) => (
                            <option
                                key={time}
                                value={time}
                                className="text-neutral-700"
                            >
                                {time}
                            </option>
                        ))}
                    </select>
                </FormField>
            </div>

            {showEndTimeError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    End time must be later than the start time.
                </div>
            )}

            {!selectedPackage && (
                <div className="rounded-lg bg-[#FDF6F3] p-3">
                    <p className="text-xs font-medium text-[#6B1E28]">
                        Minimum Booking Duration
                    </p>

                    <p className="mt-1 text-sm text-neutral-700">
                        This venue requires at least{' '}
                        <strong>
                            {minimumBookingHours} hour
                            {hourLabel(minimumBookingHours)}
                        </strong>{' '}
                        of reservation time.
                    </p>

                    {durationHours > 0 && (
                        <p className="mt-1 text-xs text-neutral-500">
                            Selected duration: {durationHours} hour
                            {hourLabel(durationHours)}
                        </p>
                    )}
                </div>
            )}

            {hasMinimumDurationError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    This venue requires a minimum reservation of{' '}
                    <strong>{minimumBookingHours} hours</strong>. Please choose
                    a later end time.
                </div>
            )}

            {selectedPackage && selectedPackage.addons.length > 0 && (
                <FormField label="Optional Add-ons">
                    <div className="space-y-2">
                        {selectedPackage.addons.map((addon) => (
                            <label
                                key={addon.name}
                                className="flex cursor-pointer items-center justify-between rounded-lg border border-neutral-200 px-3 py-2 text-sm"
                            >
                                <span className="flex items-center gap-2 text-neutral-700">
                                    <input
                                        type="checkbox"
                                        checked={form.selectedAddonNames.includes(
                                            addon.name,
                                        )}
                                        onChange={() => onToggleAddon(addon.name)}
                                        className="accent-[#6B1E28]"
                                    />
                                    {addon.name}
                                </span>
                                <span className="font-medium text-[#6B1E28]">
                                    {formatPesoShort(addon.price)}
                                </span>
                            </label>
                        ))}
                    </div>
                </FormField>
            )}

            {selectedPackage && (
                <FormField label="Additional Venue Hours">
                    <input
                        type="number"
                        min={0}
                        max={12}
                        value={form.extensionHours}
                        onChange={(e) =>
                            updateForm('extensionHours', e.target.value)
                        }
                        placeholder="0"
                        disabled={extensionRate <= 0}
                        className={`${inputClass} disabled:bg-neutral-100 disabled:text-neutral-400`}
                    />
                    <p className="mt-1.5 text-xs text-neutral-500">
                        {extensionRate > 0
                            ? `Extension rate: ₱${extensionRate.toLocaleString(
                                  'en-PH',
                              )} per hour.`
                            : 'Venue extension is not available for this package.'}
                    </p>
                </FormField>
            )}

            <FormField label="Special Requests">
                <textarea
                    value={form.specialRequests}
                    onChange={(e) =>
                        updateForm('specialRequests', e.target.value)
                    }
                    placeholder="Any special arrangements, setup preferences, or accessibility needs..."
                    rows={3}
                    className={inputClass}
                />
            </FormField>
        </div>
    );
}
