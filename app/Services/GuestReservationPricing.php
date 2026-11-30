<?php

namespace App\Services;

use App\Models\EventPackage;
use App\Models\Venue;
use Carbon\Carbon;
use Illuminate\Validation\ValidationException;

// Server copy of getBookingPricing, so the browser can never send its own total
class GuestReservationPricing
{
    public const SERVICE_FEE_RATE = 0;


    public function calculate(Venue $venue, ?EventPackage $package, array $data): array
    {
        $duration = $this->durationInHours($data['start_time'], $data['end_time']);

        $this->assertBookable($venue, $package, $data, $duration);

        return $package
            ? $this->quotePackage($venue, $package, $data)
            : $this->quoteVenueOnly($venue, $duration);
    }


    private function assertBookable(Venue $venue, ?EventPackage $package, array $data, float $duration): void
    {
        if (isset($venue->available) && ! $venue->available) {
            $this->fail('venue_id', 'This venue is not available for booking.');
        }

        $guestCount = (int) $data['guest_count'];

        if ($guestCount < $venue->minimum_capacity_pax || $guestCount > $venue->maximum_capacity_pax) {
            $this->fail(
                'guest_count',
                "This venue accepts between {$venue->minimum_capacity_pax} and {$venue->maximum_capacity_pax} guests."
            );
        }

        if ($duration <= 0) {
            $this->fail('end_time', 'End time must be later than the start time.');
        }

        if ($package) {
            if (isset($package->available) && ! $package->available) {
                $this->fail('event_package_id', 'This package is not available for booking.');
            }

            if (! $package->venues->contains('id', $venue->id)) {
                $this->fail('venue_id', 'This venue is not part of the selected package.');
            }

            return;
        }

        $minimumHours = (float) $venue->minimum_booking_hours;

        if ($duration < $minimumHours) {
            $this->fail('end_time', "This venue requires a minimum reservation of {$minimumHours} hours.");
        }
    }


    private function quoteVenueOnly(Venue $venue, float $duration): array
    {
        $extensionHours = max(0, $duration - (float) $venue->minimum_booking_hours);
        $extensionRate = (float) ($venue->extension_rate_per_hour ?? 0);

        $subtotal = $this->parseRate($venue->rate) + ($extensionHours * $extensionRate);

        return $this->result($subtotal, $duration, $extensionHours, []);
    }

    private function quotePackage(Venue $venue, EventPackage $package, array $data): array
    {
        $pivotRate = (float) ($package->venues->firstWhere('id', $venue->id)?->pivot?->extension_rate_per_hour ?? 0);
        $extensionHours = (int) ($data['extension_hours'] ?? 0);

        if ($extensionHours > 0 && $pivotRate <= 0) {
            $this->fail('extension_hours', 'Venue extension is not available for this package.');
        }

        $requestedNames = array_values(array_unique($data['selected_addon_names'] ?? []));

        $selectedAddons = collect($package->addons)
            ->map(fn ($addon) => [
                'name' => (string) data_get($addon, 'name'),
                'price' => (float) data_get($addon, 'price'),
            ])
            ->whereIn('name', $requestedNames)
            ->values();

        if ($selectedAddons->count() !== count($requestedNames)) {
            $this->fail('selected_addon_names', 'One or more add-ons are not part of this package.');
        }

        $subtotal = (float) $package->price
            + $selectedAddons->sum('price')
            + ($extensionHours * $pivotRate);

        $duration = (float) $package->included_duration_hours + $extensionHours;

        return $this->result($subtotal, $duration, $extensionHours, $selectedAddons->all());
    }


    private function result(float $subtotal, float $duration, float $extensionHours, array $addons): array
    {
        $serviceFee = round($subtotal * self::SERVICE_FEE_RATE, 2);

        return [
            'duration_hours' => $duration,
            'extension_hours' => $extensionHours,
            'selected_addons' => $addons,
            'total' => $subtotal + $serviceFee,
        ];
    }

    private function durationInHours(string $startTime, string $endTime): float
    {
        $start = Carbon::createFromFormat('g:i A', $startTime);
        $end = Carbon::createFromFormat('g:i A', $endTime);

        $minutes = ($end->hour * 60 + $end->minute) - ($start->hour * 60 + $start->minute);

        return max(0, $minutes) / 60;
    }

    private function parseRate(mixed $rate): float
    {
        return (float) preg_replace('/[^\d.]/', '', (string) $rate);
    }

    private function fail(string $field, string $message): never
    {
        throw ValidationException::withMessages([$field => $message]);
    }
}
