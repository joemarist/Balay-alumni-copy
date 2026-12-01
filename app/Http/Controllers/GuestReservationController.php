<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreGuestReservationRequest;
use App\Http\Resources\GuestReservationResource;
use App\Models\EventPackage;
use App\Models\GuestReservation;
use App\Models\Venue;
use App\Models\VenueBlock;
use App\Services\GuestReservationPricing;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class GuestReservationController extends Controller
{
    // Shortest value that can be a booking reference or token, RSV-XXXXXXXX is 12 characters
    private const MIN_LOOKUP_LENGTH = 12;


    // Guest reservations page, venues come from the database
    public function index(): Response
    {
        $venues = Venue::query()
            ->orderBy('name')
            ->get()
            ->map(fn (Venue $venue) => $this->venuePayload($venue))
            ->values();

        return Inertia::render('GuestReservations', [
            'venues' => $venues,
            'blockedDates' => $this->blockedDatesByVenue(),
        ]);
    }

    // Finds a reservation by its full access token or full reference code
    public function lookup(Request $request): JsonResponse
    {
        $query = trim((string) $request->query('q', ''));

        if (strlen($query) < self::MIN_LOOKUP_LENGTH) {
            return response()->json([]);
        }

        $token = GuestReservation::normalizeAccessToken($query);

        $reservations = GuestReservation::query()
            ->with(['venue', 'eventPackage', 'payments'])
            ->where(function ($builder) use ($query, $token) {
                $builder->where('access_token', $token)
                    ->orWhere('reference_code', strtoupper($query));
            })
            ->latest()
            ->get();

        return response()->json(
            GuestReservationResource::collection($reservations)->resolve()
        );
    }

    public function store(
        StoreGuestReservationRequest $request,
        GuestReservationPricing $pricing,
    ): JsonResponse {
        $data = $request->validated();

        $venue = Venue::findOrFail($data['venue_id']);

        // Add-ons are a list stored on the package, not a relationship
        $package = ! empty($data['event_package_id'])
            ? EventPackage::with(['venues'])->findOrFail($data['event_package_id'])
            : null;

        $quote = $pricing->calculate($venue, $package, $data);

        $start = Carbon::createFromFormat('g:i A', $data['start_time'])->format('H:i:s');
        $end = Carbon::createFromFormat('g:i A', $data['end_time'])->format('H:i:s');


        $reservation = DB::transaction(function () use ($data, $venue, $package, $quote, $start, $end) {
            // Lock the venue row so two guests cannot take the same slot at once
            Venue::whereKey($venue->id)->lockForUpdate()->first();

            // Dates blocked by the admin cannot be booked, this runs before any payment step exists
            $isBlocked = VenueBlock::query()
                ->where('venue_id', $venue->id)
                ->whereDate('block_date', $data['event_date'])
                ->exists();

            if ($isBlocked) {
                throw ValidationException::withMessages([
                    'event_date' => 'This venue is not available on the selected date. Please choose another date.',
                ]);
            }

            // Only the booked time range is blocked, other time frames that day stay open
            $hasOverlap = GuestReservation::query()
                ->where('venue_id', $venue->id)
                ->whereDate('event_date', $data['event_date'])
                ->whereNotIn('status', ['Cancelled', 'Rejected'])
                ->where('start_time', '<', $end)
                ->where('end_time', '>', $start)
                ->exists();

            if ($hasOverlap) {
                throw ValidationException::withMessages([
                    'start_time' => 'This venue is already reserved for that date and time. Please choose another slot.',
                ]);
            }

            return GuestReservation::create([
                'reference_code' => GuestReservation::generateReferenceCode(),
                'access_token' => GuestReservation::generateAccessToken(),

                'guest_name' => trim($data['guest_name']),
                'guest_email' => trim($data['guest_email']),
                'guest_phone' => trim($data['guest_phone']),
                'affiliation' => $data['affiliation'] ?? null,

                'venue_id' => $venue->id,
                'event_package_id' => $package?->id,
                'event_type' => $data['event_type'],
                'guest_count' => $data['guest_count'],
                'event_date' => $data['event_date'],
                'start_time' => $start,
                'end_time' => $end,
                'duration_hours' => $quote['duration_hours'],
                'extension_hours' => $quote['extension_hours'],
                'selected_addons' => $quote['selected_addons'],
                // Preserve exactly what was included and selected when this booking was made.
                'checklist_items' => $this->buildChecklistItems($venue, $package, $quote['selected_addons']),

                'payment_method' => $data['payment_method'],
                'special_requests' => $data['special_requests'] ?? null,
                'total_amount' => $quote['total'],

                // Keep the venue's partial payment policy as it was at booking time
                'allow_partial_payment' => (bool) $venue->allow_partial_payment,
                'downpayment_percentage' => $venue->allow_partial_payment
                    ? $venue->downpayment_percentage
                    : null,

                'status' => 'Pending',
            ]);
        });

        $reservation->load(['venue', 'eventPackage', 'payments']);

        return response()->json((new GuestReservationResource($reservation))->resolve(), 201);
    }


    /**
     * Booking-time checklist snapshot: venue inclusions, curated package
     * features, and only the add-ons selected by this client.
     */
    private function buildChecklistItems(Venue $venue, ?EventPackage $package, array $selectedAddons): array
    {
        $items = [];

        foreach ($this->checklistValues($venue->inclusions) as $index => $text) {
            $items[] = [
                'key' => 'venue:' . $index,
                'category' => 'venue',
                'text' => $text,
            ];
        }

        foreach ($this->checklistValues($package?->features) as $index => $text) {
            $items[] = [
                'key' => 'package:' . $index,
                'category' => 'package',
                'text' => $text,
            ];
        }

        foreach ($selectedAddons as $index => $addon) {
            $name = trim((string) data_get($addon, 'name', ''));
            if ($name !== '') {
                $items[] = [
                    'key' => 'addon:' . $index,
                    'category' => 'addons',
                    'text' => $name,
                ];
            }
        }

        return $items;
    }

    private function checklistValues(mixed $value): array
    {
        if (is_string($value)) {
            $value = json_decode($value, true);
        }

        if (! is_array($value)) {
            return [];
        }

        return array_values(array_filter(
            array_map(fn ($item) => trim((string) $item), $value),
            fn ($item) => $item !== ''
        ));
    }

    // Upcoming blocked dates per venue, sent as plain YYYY-MM-DD text so the timezone cannot shift them
    private function blockedDatesByVenue(): array
    {
        return VenueBlock::query()
            ->whereDate('block_date', '>=', today())
            ->orderBy('block_date')
            ->get(['venue_id', 'block_date'])
            ->groupBy('venue_id')
            ->map(fn ($blocks) => $blocks
                ->map(fn (VenueBlock $block) => $block->block_date->toDateString())
                ->values())
            ->toArray();
    }

    // Only the fields the guest page needs, with the types React expects
    private function venuePayload(Venue $venue): array
    {
        $inclusions = is_string($venue->inclusions)
            ? json_decode($venue->inclusions, true)
            : $venue->inclusions;

        return [
            'id' => $venue->id,
            'name' => $venue->name,
            'description' => $venue->description,
            'category' => $venue->category,
            'minimum_capacity_pax' => $venue->minimum_capacity_pax,
            'maximum_capacity_pax' => $venue->maximum_capacity_pax,
            'rate' => (float) $venue->rate,
            'minimum_booking_hours' => (int) $venue->minimum_booking_hours,
            'extension_rate_per_hour' => (float) $venue->extension_rate_per_hour,
            'inclusions' => array_values((array) ($inclusions ?? [])),
            'note' => $venue->note,
            'image' => $this->imageUrl($venue),
            'available' => (bool) $venue->available,
        ];
    }

    // Use the same reliable endpoint as the authenticated venue pages.
    private function imageUrl(Venue $venue): ?string
    {
        $path = $venue->image;

        if (! $path) {
            return null;
        }

        if (Str::startsWith($path, ['http://', 'https://', '/'])) {
            return $path;
        }

        return Storage::disk('public')->exists($path)
            ? route('venues.image', ['venue' => $venue->getKey()], false)
            : null;
    }
}
