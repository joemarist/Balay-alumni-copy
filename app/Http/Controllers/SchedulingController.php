<?php

namespace App\Http\Controllers;

use App\Models\Reservation;
use App\Models\User;
use App\Models\Venue;
use App\Models\VenueBlock;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class SchedulingController extends Controller
{
    private function authorizeAdmin(): void
    {
        $user = Auth::user();

        abort_unless(
            $user instanceof User &&
            $user->hasAnyRole(['admin', 'superadmin', 'staff']),
            403
        );
    }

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
            ]);

        $reservations = Reservation::query()
            ->with([
                'venue:id,name',
                'user:id,name',
            ])
            ->orderBy('event_date')
            ->orderBy('start_time')
            ->get();

        $blocks = VenueBlock::query()
            ->with('venue:id,name')
            ->orderBy('block_date')
            ->get();

        return Inertia::render('AdminScheduling', [
            'venues' => $venues,
            'reservations' => $reservations,
            'blocks' => $blocks,
        ]);
    }

    public function block(Request $request): RedirectResponse
    {
        $this->authorizeAdmin();

        $validated = $request->validate([
            'venue_id' => [
                'required',
                'integer',
                'exists:venues,id',
            ],
            'start_date' => [
                'required',
                'date',
            ],
            'end_date' => [
                'required',
                'date',
                'after_or_equal:start_date',
            ],
            'reason' => [
                'nullable',
                'string',
                'max:255',
            ],
        ]);

        $counts = DB::transaction(function () use ($validated) {
            $venue = Venue::query()
                ->lockForUpdate()
                ->findOrFail($validated['venue_id']);

            $start = \Carbon\Carbon::parse($validated['start_date']);
            $end = \Carbon\Carbon::parse($validated['end_date']);

            $counts = [
                'created' => 0,
                'skipped' => 0,
                'existing' => 0,
            ];

            for (
                $date = $start->copy();
                $date->lte($end);
                $date->addDay()
            ) {
                $dateString = $date->toDateString();

                $hasReservation = Reservation::query()
                    ->where('venue_id', $venue->id)
                    ->whereDate('event_date', $dateString)
                    ->whereIn('status', ['pending', 'approved'])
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
                        'reason' => $validated['reason']
                            ?? 'Blocked by administrator',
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

        $message = sprintf(
            'Bulk blocking complete: %d newly blocked, %d skipped due to reservations, %d already blocked.',
            $counts['created'],
            $counts['skipped'],
            $counts['existing']
        );

        return back()->with('success', $message);
    }

    public function quickAdd(Request $request): RedirectResponse
    {
        $this->authorizeAdmin();

        $validated = $request->validate([
            'venue_id' => [
                'required',
                'integer',
                'exists:venues,id',
            ],
            'event_type' => [
                'required',
                'string',
                'max:255',
            ],
            'client_name' => [
                'required',
                'string',
                'max:255',
            ],
            'guest_count' => [
                'required',
                'integer',
                'min:1',
            ],
            'event_date' => [
                'required',
                'date',
            ],
            'start_time' => [
                'required',
                'date_format:H:i',
            ],
            'end_time' => [
                'required',
                'date_format:H:i',
                'after:start_time',
            ],
            'status' => [
                'required',
                'in:pending'
            ],
        ]);

        DB::transaction(function () use ($validated) {
            $venue = Venue::query()
                ->lockForUpdate()
                ->findOrFail($validated['venue_id']);

            if (!$venue->available) {
                throw ValidationException::withMessages([
                    'venue_id' =>
                        'This venue is currently unavailable.',
                ]);
            }

            if (
                $validated['guest_count'] <
                $venue->minimum_capacity_pax ||
                $validated['guest_count'] >
                $venue->maximum_capacity_pax
            ) {
                throw ValidationException::withMessages([
                    'guest_count' =>
                        'The number of guests must be between ' .
                        $venue->minimum_capacity_pax .
                        ' and ' .
                        $venue->maximum_capacity_pax .
                        ' pax for this venue.',
                ]);
            }

            $hasConflict = Reservation::query()
                ->where('venue_id', $venue->id)
                ->whereDate(
                    'event_date',
                    $validated['event_date']
                )
                ->whereIn('status', ['pending', 'approved'])
                ->where(
                    'start_time',
                    '<',
                    $validated['end_time']
                )
                ->where(
                    'end_time',
                    '>',
                    $validated['start_time']
                )
                ->exists();

            if ($hasConflict) {
                throw ValidationException::withMessages([
                    'start_time' =>
                        'This venue already has a reservation during the selected time.',
                ]);
            }

            $hasBlock = VenueBlock::query()
                ->where('venue_id', $venue->id)
                ->whereDate(
                    'block_date',
                    $validated['event_date']
                )
                ->exists();

            if ($hasBlock) {
                throw ValidationException::withMessages([
                    'event_date' =>
                        'This venue is blocked on the selected date.',
                ]);
            }

            $venueRental = (float) $venue->rate;
            $serviceFee = 0;

            Reservation::create([
                'user_id' => Auth::id(),
                'venue_id' => $venue->id,
                'event_type' => $validated['event_type'],
                'guest_count' => $validated['guest_count'],
                'event_date' => $validated['event_date'],
                'start_time' => $validated['start_time'],
                'end_time' => $validated['end_time'],
                'special_requests' =>
                    'Quick Add by admin. Client: ' .
                    $validated['client_name'],
                'payment_method' => 'Admin Quick Add',
                'venue_rental' => $venueRental,
                'service_fee' => $serviceFee,
                'total_amount' => $venueRental,
                'status' => $validated['status'],
            ]);
        });

        return back()->with(
            'success',
            'Reservation added successfully.'
        );
    }
    public function update(
        Request $request,
        Reservation $reservation
    ): RedirectResponse {
        $this->authorizeAdmin();

        $validated = $request->validate([
            'venue_id' => [
                'required',
                'integer',
                'exists:venues,id',
            ],
            'event_type' => [
                'required',
                'string',
                'max:255',
            ],
            'client_name' => [
                'required',
                'string',
                'max:255',
            ],
            'guest_count' => [
                'required',
                'integer',
                'min:1',
            ],
            'event_date' => [
                'required',
                'date',
            ],
            'start_time' => [
                'required',
                'date_format:H:i',
            ],
            'end_time' => [
                'required',
                'date_format:H:i',
                'after:start_time',
            ],
            'status' => [
                'required',
                'in:pending,approved',
            ],
            'amount' => [
                'required',
                'numeric',
                'min:0',
            ],
        ]);

        DB::transaction(function () use ($validated, $reservation) {
            $lockedReservation = Reservation::query()
                ->lockForUpdate()
                ->findOrFail($reservation->id);

            $currentAmount = (int) round(
                (float) $lockedReservation->total_amount * 100
            );

            $newAmount = (int) round(
                (float) $validated['amount'] * 100
            );

            $amountChanged = $currentAmount !== $newAmount;

            $hasSubmittedPayment =
                $lockedReservation->payment_status === 'pending'
                && !empty($lockedReservation->payment_proof);

            if (
                $amountChanged
                && (
                    $lockedReservation->payment_status === 'confirmed'
                    || $hasSubmittedPayment
                )
            ) {
                throw ValidationException::withMessages([
                    'amount' => 'The reservation amount cannot be changed while payment is pending review or already confirmed. If payment was rejected, you may edit the amount.',
                ]);
            }

            $amountBreakdown = [];

            if ($amountChanged) {
                $totalAmount = round((float) $validated['amount'], 2);

                $amountBreakdown = [
                    'venue_rental' => $totalAmount,
                    'service_fee' => 0,
                    'total_amount' => $totalAmount,
                ];
            }

            $venue = Venue::query()
                ->lockForUpdate()
                ->findOrFail($validated['venue_id']);

            if (!$venue->available) {
                throw ValidationException::withMessages([
                    'venue_id' => 'This venue is currently unavailable.',
                ]);
            }

            if (
                $validated['guest_count'] < $venue->minimum_capacity_pax ||
                $validated['guest_count'] > $venue->maximum_capacity_pax
            ) {
                throw ValidationException::withMessages([
                    'guest_count' =>
                        'The number of guests must be between ' .
                        $venue->minimum_capacity_pax .
                        ' and ' .
                        $venue->maximum_capacity_pax .
                        ' pax for this venue.',
                ]);
            }

            $hasConflict = Reservation::query()
                ->where('venue_id', $venue->id)
                ->whereDate('event_date', $validated['event_date'])
                ->whereIn('status', ['pending', 'approved'])
                ->where('id', '!=', $reservation->id)
                ->where('start_time', '<', $validated['end_time'])
                ->where('end_time', '>', $validated['start_time'])
                ->exists();

            if ($hasConflict) {
                throw ValidationException::withMessages([
                    'start_time' =>
                        'This venue already has a reservation during the selected time.',
                ]);
            }

            $hasBlock = VenueBlock::query()
                ->where('venue_id', $venue->id)
                ->whereDate('block_date', $validated['event_date'])
                ->exists();

            if ($hasBlock) {
                throw ValidationException::withMessages([
                    'event_date' =>
                        'This venue is blocked on the selected date.',
                ]);
            }

            if (
                $validated['status'] === 'approved'
                && $lockedReservation->payment_status !== 'confirmed'
            ) {
                throw ValidationException::withMessages([
                    'status' =>
                        'This reservation cannot be approved until the payment has been confirmed.',
                ]);
            }

            $lockedReservation->update([
                'venue_id' => $venue->id,
                'event_type' => $validated['event_type'],
                'guest_count' => $validated['guest_count'],
                'event_date' => $validated['event_date'],
                'start_time' => $validated['start_time'],
                'end_time' => $validated['end_time'],
                'special_requests' =>
                    'Quick Add by admin. Client: ' .
                    $validated['client_name'],
                'status' => $validated['status'],
                ...$amountBreakdown,
            ]);
        });



        return back()->with(
            'success',
            'Reservation updated successfully.'
        );
    }

    public function destroy(
        Reservation $reservation
    ): RedirectResponse {
        $this->authorizeAdmin();

        $reservation->delete();

        return back()->with(
            'success',
            'Reservation deleted successfully.'
        );
    }

    public function unblock(
        VenueBlock $venueBlock
    ): RedirectResponse {
        $this->authorizeAdmin();

        $venueBlock->delete();

        return back()->with(
            'success',
            'Venue date unblocked successfully.'
        );
    }
}