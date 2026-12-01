<?php

namespace App\Http\Controllers;

use App\Models\GuestReservation;
use App\Support\AdminAudit;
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

        $validKeys = array_column($this->checklistItems($guestReservation), 'key');
        $completed = array_values(array_unique(array_intersect(
            $data['completedInclusions'],
            $validKeys
        )));

        $previous = $guestReservation->completed_inclusions ?? [];
        $checked = array_values(array_diff($completed, $previous));
        $unchecked = array_values(array_diff($previous, $completed));

        if ($checked !== [] || $unchecked !== []) {
            $labels = collect($this->checklistItems($guestReservation))->keyBy('key');
            AdminAudit::record($request, 'Assigned Events', 'Updated event preparation checklist', $guestReservation, [
                'completed_items' => array_map(fn ($key) => data_get($labels->get($key), 'text', $key), $unchecked),
            ], [
                'completed_items' => array_map(fn ($key) => data_get($labels->get($key), 'text', $key), $checked),
            ], 'updated', [
                'reference' => $guestReservation->reference_code,
                'checked_count' => count($checked),
                'unchecked_count' => count($unchecked),
            ]);
        }

        $guestReservation->update(['completed_inclusions' => $completed]);

        return back();
    }

    private function eventPayload(GuestReservation $reservation): array
    {
        $items = $this->checklistItems($reservation);
        $savedCompletion = $reservation->completed_inclusions ?? [];

        // Keep old completed text values working when a legacy booking is first loaded.
        $completedKeys = [];
        foreach ($items as $item) {
            if (
                in_array($item['key'], $savedCompletion, true)
                || in_array($item['text'], $savedCompletion, true)
            ) {
                $completedKeys[] = $item['key'];
            }
        }

        $groups = [
            ['key' => 'venue', 'title' => 'Venue Inclusions'],
            ['key' => 'package', 'title' => 'Package Inclusions'],
            ['key' => 'addons', 'title' => 'Selected Add-ons'],
        ];

        $checklistGroups = [];
        foreach ($groups as $group) {
            $groupItems = array_values(array_filter(
                $items,
                fn (array $item) => $item['category'] === $group['key']
            ));

            if ($groupItems === []) {
                continue;
            }

            $groupDone = count(array_filter(
                $groupItems,
                fn (array $item) => in_array($item['key'], $completedKeys, true)
            ));

            $checklistGroups[] = [
                ...$group,
                'items' => array_map(fn (array $item) => [
                    'key' => $item['key'],
                    'text' => $item['text'],
                    'done' => in_array($item['key'], $completedKeys, true),
                ], $groupItems),
                'completedCount' => $groupDone,
                'totalCount' => count($groupItems),
            ];
        }

        $total = count($items);
        $done = count($completedKeys);
        $ready = $total > 0 && $done === $total;

        return [
            'id' => $reservation->id,
            'bookingId' => $reservation->reference_code,
            'eventType' => $reservation->event_type,
            'packageName' => $reservation->eventPackage?->name,
            'venue' => $reservation->venue?->name ?? 'Venue unavailable',
            'date' => $reservation->event_date->format('Y-m-d'),
            'startTime' => Carbon::parse($reservation->start_time)->format('g:i A'),
            'endTime' => Carbon::parse($reservation->end_time)->format('g:i A'),
            'guests' => $reservation->guest_count,
            'customer' => $reservation->guest_name,
            'phone' => $reservation->guest_phone,
            'email' => $reservation->guest_email,
            'specialRequests' => $reservation->special_requests ?? '',
            'checklistGroups' => $checklistGroups,
            'prepStatus' => $ready ? 'Ready' : ($done > 0 ? 'In Progress' : 'Not Started'),
            'venueReady' => $ready,
            'completedCount' => $done,
            'totalCount' => $total,
        ];
    }

    /**
     * Prefer the booking-time snapshot so later package edits cannot change
     * what staff are expected to prepare for an existing reservation.
     * Older reservations are reconstructed from their related records.
     */
    private function checklistItems(GuestReservation $reservation): array
    {
        if (is_array($reservation->checklist_items)) {
            return $reservation->checklist_items;
        }

        $items = [];

        foreach ($this->values($reservation->venue?->inclusions) as $index => $text) {
            $items[] = ['key' => 'venue:' . $index, 'category' => 'venue', 'text' => $text];
        }

        foreach ($this->values($reservation->eventPackage?->features) as $index => $text) {
            $items[] = ['key' => 'package:' . $index, 'category' => 'package', 'text' => $text];
        }

        foreach (($reservation->selected_addons ?? []) as $index => $addon) {
            $name = trim((string) data_get($addon, 'name', ''));
            if ($name !== '') {
                $items[] = ['key' => 'addon:' . $index, 'category' => 'addons', 'text' => $name];
            }
        }

        return $items;
    }

    private function values(mixed $value): array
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
