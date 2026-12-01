<?php

namespace App\Http\Controllers;

use App\Models\GuestReservation;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StaffAssignedEventsController extends Controller
{
    public function index(Request $request): Response
    {
        abort_unless($request->user()?->hasAnyRole(['staff', 'admin', 'superadmin']), 403);

        $reservations = GuestReservation::query()
            ->with(['venue', 'eventPackage'])
            ->where('status', 'Approved')
            ->orderBy('event_date')
            ->orderBy('start_time')
            ->get()
            ->map(fn (GuestReservation $reservation) => $this->eventPayload($reservation));

        return Inertia::render('StaffAssigned-Events', [
            'events' => $reservations,
        ]);
    }

    public function updateChecklist(Request $request, GuestReservation $guestReservation)
    {
        abort_unless($request->user()?->hasAnyRole(['staff', 'admin', 'superadmin']), 403);
        abort_unless($guestReservation->status === 'Approved', 404);

        $data = $request->validate([
            'completedInclusions' => ['present', 'array'],
            'completedInclusions.*' => ['string', 'max:255'],
        ]);

        $venueInclusions = $this->inclusions($guestReservation->venue?->inclusions);
        $completed = array_values(array_unique(array_intersect(
            $data['completedInclusions'],
            $venueInclusions
        )));

        $guestReservation->update(['completed_inclusions' => $completed]);

        return back();
    }

    private function eventPayload(GuestReservation $reservation): array
    {
        $inclusions = $this->inclusions($reservation->venue?->inclusions);
        $completed = array_values(array_intersect(
            $reservation->completed_inclusions ?? [],
            $inclusions
        ));
        $total = count($inclusions);
        $done = count($completed);
        $ready = $total > 0 && $done === $total;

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
            'specialRequests' => $reservation->special_requests ?? '',
            'checklist' => array_map(fn (string $item) => [
                'text' => $item,
                'done' => in_array($item, $completed, true),
            ], $inclusions),
            'prepStatus' => $ready ? 'Ready' : ($done > 0 ? 'In Progress' : 'Not Started'),
            'venueReady' => $ready,
            'completedCount' => $done,
            'totalCount' => $total,
        ];
    }

    private function inclusions(mixed $value): array
    {
        if (is_string($value)) {
            $value = json_decode($value, true);
        }

        if (! is_array($value)) {
            return [];
        }

        return array_values(array_unique(array_filter(
            array_map(fn ($item) => trim((string) $item), $value),
            fn ($item) => $item !== ''
        )));
    }
}
