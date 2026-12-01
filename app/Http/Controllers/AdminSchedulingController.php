<?php

namespace App\Http\Controllers;

use App\Http\Requests\AdminQuickAddReservationRequest;
use App\Models\EventPackage;
use App\Models\GuestReservation;
use App\Models\GuestReservationPayment;
use App\Models\User;
use App\Models\Venue;
use App\Models\VenueBlock;
use App\Services\GuestReservationPricing;
use App\Support\AdminAudit;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AdminSchedulingController extends Controller
{
    // Reservation statuses used by this page
    private const STATUS_PENDING = 'Pending';
    private const STATUS_APPROVED = 'Approved';

    // Only these statuses hold a time slot
    private const OCCUPYING_STATUSES = [
        self::STATUS_PENDING,
        self::STATUS_APPROVED,
    ];


    private function authorizeAdmin(): void
    {
        $user = Auth::user();

        abort_unless(
            $user instanceof User &&
            $user->hasAnyRole(['admin', 'superadmin']),
            403
        );
    }


    // Page data

    public function index(): Response
    {
        $this->authorizeAdmin();

        $venues = Venue::query()
            ->orderBy('name')
            ->get([
                'id',
                'name',
                'minimum_capacity_pax',
                'maximum_capacity_pax',
                'available',
                'category',
                'rate',
                'minimum_booking_hours',
                'extension_rate_per_hour',
            ]);

        $packages = EventPackage::query()
            ->where('available', true)
            ->with('venues:id')
            ->orderBy('name')
            ->get()
            ->map(fn (EventPackage $package) => [
                'id' => $package->id,
                'name' => $package->name,
                'price' => (float) $package->price,
                'included_duration_hours' => (int) $package->included_duration_hours,
                'addons' => collect($package->addons ?? [])
                    ->map(fn ($addon) => [
                        'name' => (string) data_get($addon, 'name'),
                        'price' => (float) data_get($addon, 'price'),
                    ])
                    ->values(),
                'venues' => $package->venues
                    ->map(fn (Venue $venue) => [
                        'id' => $venue->id,
                        'extension_rate_per_hour' => (float) ($venue->pivot->extension_rate_per_hour ?? 0),
                    ])
                    ->values(),
            ])
            ->values();

        $reservations = GuestReservation::query()
            ->with([
                'venue:id,name',
                'payments:id,guest_reservation_id,amount,status',
            ])
            ->whereIn('status', self::OCCUPYING_STATUSES)
            ->orderBy('event_date')
            ->orderBy('start_time')
            ->get()
            ->map(fn (GuestReservation $reservation) => $this->transformReservation($reservation))
            ->values();

        $blocks = VenueBlock::query()
            ->orderBy('block_date')
            ->get()
            ->map(fn (VenueBlock $block) => [
                'id' => $block->id,
                'venue_id' => $block->venue_id,
                'block_date' => $block->block_date->toDateString(),
                'reason' => $block->reason,
            ])
            ->values();

        return Inertia::render('AdminScheduling', [
            'venues' => $venues,
            'packages' => $packages,
            'reservations' => $reservations,
            'blocks' => $blocks,
            // Set only on the request right after a quick add, so the form can show the access token
            'createdReservation' => session('created_reservation'),
        ]);
    }


    // Quick add, same as a guest booking made at the physical store

    public function quickAdd(
        AdminQuickAddReservationRequest $request,
        GuestReservationPricing $pricing
    ): RedirectResponse {
        $data = $request->validated();

        $venue = Venue::findOrFail($data['venue_id']);

        $package = ! empty($data['event_package_id'])
            ? EventPackage::with('venues')->findOrFail($data['event_package_id'])
            : null;

        $quote = $pricing->calculate($venue, $package, $data);

        $start = Carbon::createFromFormat('g:i A', $data['start_time'])->format('H:i:s');
        $end = Carbon::createFromFormat('g:i A', $data['end_time'])->format('H:i:s');

        $paymentCents = isset($data['pay_amount'])
            ? (int) round(((float) $data['pay_amount']) * 100)
            : 0;

        $reservation = DB::transaction(function () use ($data, $venue, $package, $quote, $start, $end, $paymentCents) {
            // Lock the venue row so two bookings cannot take the same slot at once
            Venue::whereKey($venue->id)->lockForUpdate()->first();

            $this->assertSlotFree($venue, $data['event_date'], $start, $end);

            $totalCents = (int) round($quote['total'] * 100);

            if ($paymentCents > $totalCents) {
                throw ValidationException::withMessages([
                    'pay_amount' => 'The payment is more than the total of PHP ' . number_format($totalCents / 100, 2) . '.',
                ]);
            }

            $reservation = GuestReservation::create([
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

                'payment_method' => $data['payment_method'],
                'special_requests' => $data['special_requests'] ?? null,
                'total_amount' => $quote['total'],

                // Keep the venue's partial payment policy as it was at booking time
                'allow_partial_payment' => (bool) $venue->allow_partial_payment,
                'downpayment_percentage' => $venue->allow_partial_payment
                    ? $venue->downpayment_percentage
                    : null,

                'status' => self::STATUS_PENDING,
            ]);

            // Optional payment received at the store, saved as confirmed like the admin payment form
            if ($paymentCents > 0) {
                $reservation->payments()->create([
                    'payment_type' => $paymentCents >= $totalCents ? 'full' : 'downpayment',
                    'payment_method' => $data['pay_method'],
                    'reference_number' => trim($data['pay_reference'] ?? '') ?: 'N/A',
                    'amount' => number_format($paymentCents / 100, 2, '.', ''),
                    'proof_path' => null,
                    'remarks' => null,
                    'submitted_at' => now(),
                    'status' => GuestReservationPayment::STATUS_CONFIRMED,
                    'admin_remarks' => $data['pay_remarks'] ?? 'Recorded by admin during quick add.',
                    'reviewed_by' => Auth::id(),
                    'reviewed_at' => now(),
                ]);
            }

            return $reservation;
        });

        AdminAudit::record($request, 'Scheduling', 'Created reservation from schedule', $reservation, [], [
            'reference_code' => $reservation->reference_code,
            'venue' => $venue->name,
            'event_date' => $reservation->event_date->toDateString(),
            'start_time' => $start,
            'end_time' => $end,
            'total_amount' => $reservation->total_amount,
            'payment_recorded' => $paymentCents > 0,
        ], 'created');

        session()->flash('created_reservation', [
            'reference_code' => $reservation->reference_code,
            'access_token' => $reservation->access_token,
            'guest_name' => $reservation->guest_name,
        ]);

        return back()->with('success', 'Reservation ' . $reservation->reference_code . ' added successfully.');
    }


    // Update

    public function update(Request $request, GuestReservation $guestReservation): RedirectResponse
    {
        $this->authorizeAdmin();

        $validated = $request->validate([
            'venue_id' => ['required', 'integer', 'exists:venues,id'],
            'event_type' => ['required', 'string', 'max:255'],
            'client_name' => ['required', 'string', 'max:255'],
            'guest_count' => ['required', 'integer', 'min:1'],
            'event_date' => ['required', 'date'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i', 'after:start_time'],
            'status' => ['required', 'in:' . self::STATUS_PENDING . ',' . self::STATUS_APPROVED],
            'amount' => ['required', 'numeric', 'min:0'],
        ]);

        $auditOld = [
            'venue_id' => $guestReservation->venue_id,
            'event_type' => $guestReservation->event_type,
            'guest_count' => $guestReservation->guest_count,
            'event_date' => $guestReservation->event_date?->toDateString(),
            'start_time' => (string) $guestReservation->start_time,
            'end_time' => (string) $guestReservation->end_time,
            'status' => $guestReservation->status,
            'total_amount' => $guestReservation->total_amount,
        ];

        DB::transaction(function () use ($validated, $guestReservation) {
            $reservation = GuestReservation::query()
                ->lockForUpdate()
                ->findOrFail($guestReservation->id);

            $venue = Venue::query()
                ->lockForUpdate()
                ->findOrFail($validated['venue_id']);

            // Availability only matters when the venue is changed
            if ((int) $reservation->venue_id !== (int) $venue->id && ! $venue->available) {
                throw ValidationException::withMessages([
                    'venue_id' => 'This venue is currently unavailable.',
                ]);
            }

            $this->assertCapacity($venue, (int) $validated['guest_count']);

            $this->assertSlotFree(
                $venue,
                $validated['event_date'],
                $validated['start_time'],
                $validated['end_time'],
                $reservation->id
            );

            // Amount rules
            $currentCents = (int) round((float) $reservation->total_amount * 100);
            $newCents = (int) round((float) $validated['amount'] * 100);
            $amountChanged = $currentCents !== $newCents;

            $hasActivePayment = $reservation->payments()
                ->whereIn('status', [
                    GuestReservationPayment::STATUS_PENDING,
                    GuestReservationPayment::STATUS_CONFIRMED,
                ])
                ->exists();

            if ($amountChanged && $hasActivePayment) {
                throw ValidationException::withMessages([
                    'amount' => 'The amount cannot be changed while a payment is pending review or already confirmed.',
                ]);
            }

            // Approval rule
            if (
                $validated['status'] === self::STATUS_APPROVED
                && $reservation->status !== self::STATUS_APPROVED
                && $reservation->confirmedCents() < $reservation->requiredCents()
            ) {
                throw ValidationException::withMessages([
                    'status' => 'This reservation cannot be approved until the required payment has been confirmed.',
                ]);
            }

            $duration = $this->durationHours($validated['start_time'], $validated['end_time']);

            $changes = [
                'venue_id' => $venue->id,
                'guest_name' => $validated['client_name'],
                'event_type' => $validated['event_type'],
                'guest_count' => $validated['guest_count'],
                'event_date' => $validated['event_date'],
                'start_time' => $validated['start_time'],
                'end_time' => $validated['end_time'],
                'duration_hours' => $duration,
                'extension_hours' => max(0, round($duration - (float) $venue->minimum_booking_hours, 2)),
                'status' => $validated['status'],
            ];

            if ($amountChanged) {
                $changes['total_amount'] = round((float) $validated['amount'], 2);
            }

            $reservation->update($changes);
        });

        $guestReservation->refresh();
        $auditNew = [
            'venue_id' => $guestReservation->venue_id,
            'event_type' => $guestReservation->event_type,
            'guest_count' => $guestReservation->guest_count,
            'event_date' => $guestReservation->event_date?->toDateString(),
            'start_time' => (string) $guestReservation->start_time,
            'end_time' => (string) $guestReservation->end_time,
            'status' => $guestReservation->status,
            'total_amount' => $guestReservation->total_amount,
        ];
        $oldChanges = [];
        $newChanges = [];
        foreach ($auditNew as $field => $value) {
            if (($auditOld[$field] ?? null) != $value) {
                $oldChanges[$field] = $auditOld[$field] ?? null;
                $newChanges[$field] = $value;
            }
        }
        if ($newChanges !== []) {
            AdminAudit::record($request, 'Scheduling', 'Updated scheduled reservation', $guestReservation, $oldChanges, $newChanges);
        }

        return back()->with('success', 'Reservation updated successfully.');
    }


    // Delete

    public function destroy(Request $request, GuestReservation $guestReservation): RedirectResponse
    {
        $this->authorizeAdmin();

        if ($guestReservation->payments()->exists()) {
            throw ValidationException::withMessages([
                'reservation' => 'This reservation has payment records. Reject it from the Reservations page instead of deleting it.',
            ]);
        }

        AdminAudit::record($request, 'Scheduling', 'Deleted scheduled reservation', $guestReservation, [
            'reference_code' => $guestReservation->reference_code,
            'event_date' => $guestReservation->event_date->toDateString(),
            'status' => $guestReservation->status,
        ], [], 'deleted');
        $guestReservation->delete();

        return back()->with('success', 'Reservation deleted successfully.');
    }


    // Bulk block

    public function block(Request $request): RedirectResponse
    {
        $this->authorizeAdmin();

        $validated = $request->validate([
            'venue_id' => ['required', 'integer', 'exists:venues,id'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $start = Carbon::parse($validated['start_date']);
        $end = Carbon::parse($validated['end_date']);

        if ($start->diffInDays($end) > 365) {
            throw ValidationException::withMessages([
                'end_date' => 'You can block at most one year at a time.',
            ]);
        }

        $counts = DB::transaction(function () use ($validated, $start, $end) {
            $venue = Venue::query()
                ->lockForUpdate()
                ->findOrFail($validated['venue_id']);

            $counts = ['created' => 0, 'skipped' => 0, 'existing' => 0];

            for ($date = $start->copy(); $date->lte($end); $date->addDay()) {
                $dateString = $date->toDateString();

                $hasReservation = GuestReservation::query()
                    ->where('venue_id', $venue->id)
                    ->whereDate('event_date', $dateString)
                    ->whereIn('status', self::OCCUPYING_STATUSES)
                    ->exists();

                if ($hasReservation) {
                    $counts['skipped']++;
                    continue;
                }

                $block = VenueBlock::firstOrCreate(
                    [
                        'venue_id' => $venue->id,
                        'block_date' => $dateString,
                    ],
                    [
                        'reason' => $validated['reason'] ?? 'Blocked by administrator',
                    ]
                );

                if ($block->wasRecentlyCreated) {
                    $counts['created']++;
                } else {
                    $counts['existing']++;
                }
            }

            return $counts;
        });

        if ($counts['created'] > 0) {
            $venue = Venue::find($validated['venue_id']);
            AdminAudit::record($request, 'Scheduling', 'Blocked venue dates', $venue, [], [
                'start_date' => $start->toDateString(),
                'end_date' => $end->toDateString(),
                'reason' => $validated['reason'] ?? 'Blocked by administrator',
            ], 'created', $counts);
        }

        $message = sprintf(
            'Bulk blocking complete: %d newly blocked, %d skipped due to reservations, %d already blocked.',
            $counts['created'],
            $counts['skipped'],
            $counts['existing']
        );

        return back()->with('success', $message);
    }


    // Unblock

    public function unblock(Request $request, VenueBlock $venueBlock): RedirectResponse
    {
        $this->authorizeAdmin();

        AdminAudit::record($request, 'Scheduling', 'Unblocked venue date', $venueBlock, [
            'block_date' => $venueBlock->block_date->toDateString(),
            'reason' => $venueBlock->reason,
        ], [], 'deleted');
        $venueBlock->delete();

        return back()->with('success', 'Venue date unblocked successfully.');
    }


    // Helpers

    private function transformReservation(GuestReservation $reservation): array
    {
        $hasActivePayment = $reservation->payments->contains(
            fn ($payment) => in_array($payment->status, [
                GuestReservationPayment::STATUS_PENDING,
                GuestReservationPayment::STATUS_CONFIRMED,
            ], true)
        );

        return [
            'id' => $reservation->id,
            'reference_code' => $reservation->reference_code,
            'venue_id' => $reservation->venue_id,
            'venue_name' => $reservation->venue?->name ?? 'Unknown Venue',
            'event_date' => $reservation->event_date->toDateString(),
            'start_time' => substr((string) $reservation->start_time, 0, 5),
            'end_time' => substr((string) $reservation->end_time, 0, 5),
            'status' => $reservation->status,
            'event_type' => $reservation->event_type,
            'guest_name' => $reservation->guest_name,
            'guest_count' => (int) $reservation->guest_count,
            'total_amount' => (float) $reservation->total_amount,
            'payment_status' => $this->paymentStatus($reservation),
            'amount_locked' => $hasActivePayment,
        ];
    }

    private function paymentStatus(GuestReservation $reservation): string
    {
        $payments = $reservation->payments;

        $confirmedCents = (int) round(
            $payments->where('status', GuestReservationPayment::STATUS_CONFIRMED)->sum('amount') * 100
        );

        if ($reservation->totalCents() > 0 && $confirmedCents >= $reservation->totalCents()) {
            return 'confirmed';
        }

        if ($payments->contains('status', GuestReservationPayment::STATUS_PENDING)) {
            return 'pending';
        }

        if ($confirmedCents > 0) {
            return 'partial';
        }

        if ($payments->sortBy('id')->last()?->status === GuestReservationPayment::STATUS_REJECTED) {
            return 'rejected';
        }

        return 'unpaid';
    }

    private function assertCapacity(Venue $venue, int $guestCount): void
    {
        if (
            $guestCount < $venue->minimum_capacity_pax ||
            $guestCount > $venue->maximum_capacity_pax
        ) {
            throw ValidationException::withMessages([
                'guest_count' => 'The number of guests must be between '
                    . $venue->minimum_capacity_pax . ' and '
                    . $venue->maximum_capacity_pax . ' pax for this venue.',
            ]);
        }
    }

    private function assertSlotFree(
        Venue $venue,
        string $date,
        string $start,
        string $end,
        ?int $ignoreId = null
    ): void {
        $hasConflict = GuestReservation::query()
            ->where('venue_id', $venue->id)
            ->whereDate('event_date', $date)
            ->whereIn('status', self::OCCUPYING_STATUSES)
            ->when($ignoreId, fn ($query) => $query->where('id', '!=', $ignoreId))
            ->where('start_time', '<', $end)
            ->where('end_time', '>', $start)
            ->exists();

        if ($hasConflict) {
            throw ValidationException::withMessages([
                'start_time' => 'This venue already has a reservation during the selected time.',
            ]);
        }

        $isBlocked = VenueBlock::query()
            ->where('venue_id', $venue->id)
            ->whereDate('block_date', $date)
            ->exists();

        if ($isBlocked) {
            throw ValidationException::withMessages([
                'event_date' => 'This venue is blocked on the selected date.',
            ]);
        }
    }

    private function durationHours(string $start, string $end): float
    {
        $startTime = Carbon::createFromFormat('H:i', $start);
        $endTime = Carbon::createFromFormat('H:i', $end);

        return round(abs($startTime->diffInMinutes($endTime)) / 60, 2);
    }
}
