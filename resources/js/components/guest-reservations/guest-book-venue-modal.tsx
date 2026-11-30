import { X } from 'lucide-react';
import { useState } from 'react';
import { Stepper } from '@/components/guest-reservations/stepper';
import { getBookingPricing } from '@/lib/booking-pricing';
import { isStepComplete } from '@/lib/booking-validation';
import {
    GuestReservationError,
    submitGuestReservation,
} from '@/lib/guest-reservation-api';
import {
    useGuestSession,
    type GuestEventPackage,
    type GuestReservationRequest,
} from '@/lib/guest-store';
import type { Venue } from '@/types';
import { BookingConfirmStep } from './booking-confirm-step';
import { BookingDetailsStep } from './booking-details-step';
import { BookingScheduleStep } from './booking-schedule-step';
import type { BookingForm, UpdateBookingForm } from './booking-types';

type Props = {
    venue: Venue;
    package?: GuestEventPackage | null;
    onClose: () => void;
    onBooked: (created: GuestReservationRequest) => void;
};

// Tells us which step to open when the server rejects a field
const fieldStep: Record<string, 1 | 2 | 3> = {
    guest_name: 1,
    guest_email: 1,
    guest_phone: 1,
    venue_id: 1,
    event_type: 1,
    guest_count: 1,
    event_package_id: 2,
    event_date: 2,
    start_time: 2,
    end_time: 2,
    selected_addon_names: 2,
    extension_hours: 2,
    payment_method: 3,
};

export function GuestBookVenueModal({
    venue,
    package: selectedPackage = null,
    onClose,
    onBooked,
}: Props) {
    const { session } = useGuestSession();

    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [form, setForm] = useState<BookingForm>({
        guestName: '',
        guestEmail: '',
        guestPhone: '',
        eventType: '',
        guestCount: '',
        eventDate: '',
        startTime: '',
        endTime: '',
        specialRequests: '',
        paymentMethod: '',
        selectedAddonNames: [],
        extensionHours: '',
    });

    const pricing = getBookingPricing({ venue, selectedPackage, form });
    const canProceed = isStepComplete(step, { form, venue, pricing });


    const updateForm: UpdateBookingForm = (key, value) => {
        setForm((current) => ({ ...current, [key]: value }));
    };

    function toggleAddon(name: string) {
        setForm((current) => ({
            ...current,
            selectedAddonNames: current.selectedAddonNames.includes(name)
                ? current.selectedAddonNames.filter((item) => item !== name)
                : [...current.selectedAddonNames, name],
        }));
    }

    async function handleConfirm() {
        const allStepsComplete = ([1, 2, 3] as const).every((s) =>
            isStepComplete(s, { form, venue, pricing }),
        );

        if (isSubmitting || !allStepsComplete) {
            return;
        }

        setIsSubmitting(true);

        try {
            const created = await submitGuestReservation({
                guest_name: form.guestName.trim(),
                guest_email: form.guestEmail.trim(),
                guest_phone: form.guestPhone.trim(),
                affiliation: session.affiliation ?? null,
                venue_id: venue.id,
                event_package_id: selectedPackage?.id ?? null,
                event_type: form.eventType,
                guest_count: Number(form.guestCount),
                event_date: form.eventDate,
                start_time: form.startTime,
                end_time: form.endTime,
                selected_addon_names: selectedPackage
                    ? form.selectedAddonNames
                    : [],
                extension_hours: selectedPackage ? pricing.extensionHours : 0,
                payment_method: form.paymentMethod,
                special_requests: form.specialRequests,
            });

            onBooked(created);
        } catch (error) {
            if (error instanceof GuestReservationError) {
                const [field, messages] = Object.entries(error.errors)[0] ?? [];

                alert(messages?.[0] ?? error.message);

                if (field && fieldStep[field]) {
                    setStep(fieldStep[field]);
                }
            } else {
                alert('Something went wrong. Please try again.');
            }
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 backdrop-blur-xs animate-in fade-in duration-200 sm:p-4">
            <div className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl animate-in zoom-in-95 duration-200 sm:max-h-[90vh]">
                {/* Header */}
                <div className="flex shrink-0 items-start justify-between gap-3 border-b border-neutral-100 p-4 sm:p-5">
                    <div className="min-w-0">
                        <h2 className="font-serif text-base font-semibold text-[#3A1A1F] sm:text-lg">
                            Book {venue.name}
                        </h2>
                        <div className="mt-2">
                            <Stepper step={step} />
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close booking modal"
                        className="shrink-0 cursor-pointer rounded-full p-1 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-600"
                    >
                        <X className="size-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5">
                    {step === 1 && (
                        <BookingDetailsStep
                            venue={venue}
                            form={form}
                            updateForm={updateForm}
                        />
                    )}

                    {step === 2 && (
                        <BookingScheduleStep
                            form={form}
                            updateForm={updateForm}
                            selectedPackage={selectedPackage}
                            pricing={pricing}
                            onToggleAddon={toggleAddon}
                        />
                    )}

                    {step === 3 && (
                        <BookingConfirmStep
                            venue={venue}
                            form={form}
                            updateForm={updateForm}
                            selectedPackage={selectedPackage}
                            pricing={pricing}
                        />
                    )}

                    {!canProceed && (
                        <p className="mt-4 text-xs text-neutral-500">
                            Fill in all fields marked with{' '}
                            <span className="text-red-500">*</span> to continue.
                        </p>
                    )}
                </div>

                {/* Footer */}
                <div className="flex shrink-0 items-center justify-between gap-3 border-t border-neutral-100 p-4 sm:p-5">
                    <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={
                            step === 1
                                ? onClose
                                : () => setStep((current) => (current - 1) as 1 | 2)
                        }
                        className="cursor-pointer rounded-full border border-neutral-300 px-5 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {step === 1 ? 'Cancel' : 'Back'}
                    </button>
                    <button
                        type="button"
                        disabled={isSubmitting || !canProceed}
                        onClick={
                            step < 3
                                ? () => setStep((current) => (current + 1) as 2 | 3)
                                : handleConfirm
                        }
                        className="cursor-pointer rounded-full bg-[#6B1E28] px-6 py-2 text-sm font-medium text-white transition hover:bg-[#5A1821] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {step < 3
                            ? 'Next'
                            : isSubmitting
                              ? 'Submitting...'
                              : 'Confirm Booking'}
                    </button>
                </div>
            </div>
        </div>
    );
}
