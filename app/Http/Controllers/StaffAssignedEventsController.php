<?php

namespace App\\Http\\Controllers;

use App\\Models\\GuestReservation;
use Illuminate\\Http\\RedirectResponse;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Str;
use Illuminate\\Validation\\ValidationException;
use Inertia\\Inertia;
use Inertia\\Response;

class StaffAssignedEventsController extends Controller
{
    public function index(Request $request): Response
    {
        $this->authorizeStaff($request);

        $events = GuestReservation::query()
            ->with(['venue'])
            ->where('status', 'Approved')
            ->orderBy('event_date')
            ->orderBy('start_time')
            ->get()
            ->map(function (GuestReservation $reservation) {
                if (empty($reservation->preparation_checklist)) {
                    $reservation->forceFill([
                        'preparation_checklist' => $this->buildChecklist($reservation->special_requests),
                    ])->save();
                }

                return [
                    'id' => $reservation->id,
                    'bookingId' => $reservation->reference_code,
                    'eventType' => $reservation->event_type,
                    'venue' => $reservation->venue->name,
                    'date' => $reservation->event_date->format('Y-m-d'),
                    'startTime' => \\Carbon\\Carbon::parse($reservation->start_time)->format('g:i A'),
                    'endTime' => \\Carbon\\Carbon::parse($reservation->end_time)->format('g:i A'),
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

        abort_unless($guestReservation->status === 'Approved', 404);

        $data = $request->validate([
            'item_id' => ['required', 'string', 'max:80'],
            'done' => ['required', 'boolean'],
        ]);

        $guestReservation->refresh();
        $checklist = $guestReservation->preparation_checklist ?? [];
        $found = false;

        foreach ($checklist as &$item) {
            if (($item['id'] ?? null) === $data['item_id']) {
                $item['done'] = $data['done'];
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

        $allDone = count($checklist) > 0 && collect($checklist)->every(fn (array $item) => (bool) ($item['done'] ?? false));

        $guestReservation->forceFill([
            'preparation_checklist' => $checklist,
            'venue_prepared_at' => $allDone ? ($guestReservation->venue_prepared_at ?? now()) : null,
        ])->save();

        return back();
    }

    private function buildChecklist(?string $specialRequests): array
    {
        $lines = preg_split('/\\r\\n|\\r|\\n/', trim((string) $specialRequests)) ?: [];
        $items = collect($lines)
            ->map(fn (string $line) => trim(preg_replace('/^[-*•]\\s*/u', '', $line)))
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
        $checklist = $reservation->preparation_checklist ?? [];

        if ($reservation->venue_prepared_at !== null) {
            return 'Ready';
        }

        return collect($checklist)->contains(fn (array $item) => (bool) ($item['done'] ?? false))
            ? 'In Progress'
            : 'Not Started';
    }

    private function authorizeStaff(Request $request): void
    {
        abort_unless($request->user()?->hasAnyRole(['admin', 'superadmin', 'staff']), 403);
    }
}
