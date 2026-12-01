<?php

namespace App\Http\Controllers;

use App\Models\GuestReservation;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class StaffAssignedEventsController extends Controller
{
    public function index(Request $request): Response
    {
        $this->authorizeStaff($request);

        $events = GuestReservation::query()
            ->with('venue')
            ->where('status', 'Approved')
            ->orderBy('event_date')
            ->orderBy('start_time')
            ->get()
            ->map(function (GuestReservation $reservation) {
                // Backfill checklist data for bookings approved before this feature.
                if (empty($reservation->preparation_checklist)) {
                    $reservation->forceFill([
                        'preparation_checklist' => $this->buildChecklist(
                            $reservation->venue?->inclusions ?? [],
                        ),
                    ])->save();
                    $reservation->refresh();
                }

                return [
                    'id' => $reservation->id,
                    'bookingId' => $reservation->reference_code,
                    'eventType' => $reservation->event_type,
                    'venue' => $reservation->venue?->name ?? 'Venue unavailable',
                    'date' => $reservation->event_date->format('Y-m-d'),
                    'startTime' => Carbon::parse($reservation->start_time)->format('g:i A'),
                    'endTime' => Carbon::parse($reservation->end_time)->format('g:i A'),
                    'guests' => $reservation->guest_count,
                    'customer' => $reservation->guest_name,
                    'phone' => $reservation->guest_phone,
                    'email' => $reservation->guest_email,
                    'organizerNotes' => $reservation->special_requests ?? '',
                    'checklist' => $reservation->preparation_checklist ?? [],
                    'prepStatus' => $this->prepStatus($reservation),
                    'venuePrepared' => $reservation->venue_prepared_at !== null,
                ];
            })
            ->values();

        return Inertia::render('StaffAssigned-Events', [
            'events' => $events,
        ]);
    }

    public function updateChecklist(Request $request, GuestReservation $guestReservation): RedirectResponse
    {
        $this->authorizeStaff($request);

        $data = $request->validate([
            'item_id' => ['required', 'string', 'max:80'],
            'done' => ['required', 'boolean'],
        ]);

        DB::transaction(function () use ($guestReservation, $data) {
            $reservation = GuestReservation::query()
                ->whereKey($guestReservation->id)
                ->lockForUpdate()
                ->firstOrFail();

            abort_unless($reservation->status === 'Approved', 404);

            $checklist = $reservation->preparation_checklist ?? [];
            $found = false;

            foreach ($checklist as &$item) {
                if (($item['id'] ?? null) === $data['item_id']) {
                    $item['done'] = (bool) $data['done'];
                    $found = true;
                    break;
                }
            }
            unset($item);

            if (! $found) {
                throw ValidationException::withMessages([
                    'item_id' => 'This preparation item no longer exists. Refresh the page and try again.',
                ]);
            }

            $allDone = count($checklist) > 0
                && collect($checklist)->every(fn (array $item) => (bool) ($item['done'] ?? false));

            $reservation->forceFill([
                'preparation_checklist' => $checklist,
                'venue_prepared_at' => $allDone
                    ? ($reservation->venue_prepared_at ?? now())
                    : null,
            ])->save();
        });

        return back();
    }

    private function buildChecklist(array $inclusions): array
    {
        $items = collect($inclusions)
            ->map(fn ($inclusion) => trim((string) $inclusion))
            ->filter()
            ->values();

        if ($items->isEmpty()) {
            $items = collect(['Complete standard venue setup and final inspection.']);
        }

        return $items->map(fn (string $text) => [
            'id' => (string) Str::uuid(),
            'text' => $text,
            'done' => false,
        ])->all();
    }

    private function prepStatus(GuestReservation $reservation): string
    {
        if ($reservation->venue_prepared_at !== null) {
            return 'Ready';
        }

        return collect($reservation->preparation_checklist ?? [])
            ->contains(fn (array $item) => (bool) ($item['done'] ?? false))
                ? 'In Progress'
                : 'Not Started';
    }

    private function authorizeStaff(Request $request): void
    {
        abort_unless(
            $request->user()?->hasAnyRole(['admin', 'superadmin', 'staff']),
            403,
        );
    }
}
