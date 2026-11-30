import type {
    BookingForm,
    BookingPricing,
} from '@/components/guest-reservations/booking-types';
import {
    SERVICE_FEE_RATE,
    calculateDurationInHours,
    parseRate,
} from '@/lib/guest-booking-utils';
import type { GuestEventPackage } from '@/lib/guest-store';
import type { Venue } from '@/types';

type PricingInput = {
    venue: Venue;
    selectedPackage: GuestEventPackage | null;
    form: BookingForm;
};

// Pure function, so it can be tested without rendering anything
export function getBookingPricing({
    venue,
    selectedPackage,
    form,
}: PricingInput): BookingPricing {
    const packageAmount = selectedPackage ? Number(selectedPackage.price) : 0;

    const durationHours = calculateDurationInHours(
        form.startTime,
        form.endTime,
    );
    const minimumBookingHours = Number(venue.minimum_booking_hours);
    const timesChosen = Boolean(form.startTime && form.endTime);

    const automaticVenueExtensionHours = !selectedPackage
        ? Math.max(0, durationHours - minimumBookingHours)
        : 0;

    const automaticVenueExtensionRate = !selectedPackage
        ? Number(venue.extension_rate_per_hour ?? 0)
        : 0;

    const automaticVenueExtensionAmount =
        automaticVenueExtensionHours * automaticVenueExtensionRate;

    const hasMinimumDurationError =
        !selectedPackage && timesChosen && durationHours < minimumBookingHours;

    const venueRental = selectedPackage
        ? 0
        : parseRate(String(venue.rate)) + automaticVenueExtensionAmount;

    const addonAmount = selectedPackage
        ? selectedPackage.addons
              .filter((addon) => form.selectedAddonNames.includes(addon.name))
              .reduce((sum, addon) => sum + Number(addon.price), 0)
        : 0;

    const extensionHours = selectedPackage
        ? Number(form.extensionHours) || 0
        : 0;

    const extensionRate = selectedPackage
        ? Number(
              selectedPackage.venues.find(
                  (packageVenue) => packageVenue.id === venue.id,
              )?.pivot.extension_rate_per_hour ?? 0,
          )
        : 0;

    const extensionAmount = extensionHours * extensionRate;

    const subtotal =
        packageAmount + venueRental + addonAmount + extensionAmount;
    const serviceFee = Math.round(subtotal * SERVICE_FEE_RATE * 100) / 100;
    const total = subtotal + serviceFee;

    return {
        durationHours,
        minimumBookingHours,
        hasMinimumDurationError,
        automaticVenueExtensionHours,
        automaticVenueExtensionRate,
        automaticVenueExtensionAmount,
        venueRental,
        packageAmount,
        addonAmount,
        extensionHours,
        extensionRate,
        extensionAmount,
        serviceFee,
        total,
    };
}
