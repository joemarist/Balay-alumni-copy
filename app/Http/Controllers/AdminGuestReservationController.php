<?php

namespace App\Http\Controllers;

use App\Http\Resources\GuestReservationResource;
use App\Models\GuestReservation;
use App\Models\VenueBlock;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminGuestReservationController extends Controller
{
    private const STATUSES = ['Pending', 'Approved', 'Completed', 'Cancelled', 'Rejected'];

    // Statuses that keep the time slot taken
    private const ACTIVE_STATUSES = ['Pending', 'Approved'];


    public function index(Request $request): Response
    {
        $this->authorizeStaff($request);

        $filters = $this->filters($request);

        $reservations = $this->filteredQuery($filters)
            ->with(['venue', 'eventPackage'])
            ->orderByDesc('created_at')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (GuestReservation $reservation) => $this->payload($reservation));

        return Inertia::render('reservations', [
            'reservations' => $reservations,
            'counts' => $this->statusCounts(),
            'filters' => $filters,
        ]);
    }

    // Downloads every reservation that matches the current filters
    public function export(Request $request): StreamedResponse
    {
        $this->authorizeStaff($request);

        $reservations = $this->filteredQuery($this->filters($request))
            ->with(['venue', 'eventPackage'])
            ->orderByDesc('created_at')
            ->get();

        $filename = 'balay_reservations_' . now()->format('Y-m-d') . '.csv';

        return response()->streamDownload(function () use ($reservations) {
            $output = fopen('php://output', 'w');

            fputcsv($output, [
                'Reference', 'Guest', 'Email', 'Phone', 'Venue', 'Package', 'Event Type',
                'Date', 'Start', 'End', 'Guests', 'Amount', 'Status',
            ]);

            foreach ($reservations as $reservation) {
                fputcsv($output, [
                    $reservation->reference_code,
                    $this->csvSafe($reservation->guest_name),
                    $this->csvSafe($reservation->guest_email),
                    $this->csvSafe($reservation->guest_phone),
                    $this->csvSafe($reservation->venue->name),
                    $this->csvSafe($reservation->eventPackage?->name ?? 'Venue-Only Rental'),
                    $this->csvSafe($reservation->event_type),
                    $reservation->event_date->format('Y-m-d'),
                    Carbon::parse($reservation->start_time)->format('g:i A'),
                    Carbon::parse($reservation->end_time)->format('g:i A'),
                    $reservation->guest_count,
                    number_format($reservation->total_amount, 2, '.', ''),
                    $reservation->status,
                ]);
            }

            fclose($output);
        }, $filename, ['Content-Type' => 'text/csv']);
    }

    public function updateStatus(Request $request, GuestReservation $guestReservation): RedirectResponse
    {
        $this->authorizeStaff($request);

        $data = $request->validate([
            'status' => ['required', Rule::in(self::STATUSES)],
        ]);

        $status = $data['status'];

        // Reopening or approving must not collide with another active booking
        if (in_array($status, self::ACTIVE_STATUSES, true) && $this->hasConflict($guestReservation)) {
            $this->fail('Another active reservation already uses this venue, date, and time.');
        }

        if ($status === 'Approved') {
            $this->assertCanApprove($guestReservation);
        }

        $updates = [
            'status' => $status,
            'venue_prepared_at' => in_array($status, ['Approved', 'Completed'], true) ? $guestReservation->venue_prepared_at : null,
        ];

        if ($status === 'Approved' && empty($guestReservation->preparation_checklist)) {
            $lines = preg_split('/\\r\\n|\\r|\\n/', trim((string) $guestReservation->special_requests)) ?: [];
            $items = collect($lines)
                ->map(fn (string $line) => trim(preg_replace('/^[-*•]\\s*/u', '', $line)))
                ->filter()
                ->values();

            if ($items->isEmpty()) {
                $items = collect(['Complete standard venue setup and final inspection.']);
            }

            $updates['preparation_checklist'] = $items->map(fn (string $text) => [
                'id' => (string) Str::uuid(),
                'text' => $text,
                'done' => false,
            ])->all();
        }

        $guestReservation->update($updates);

        return back();
    }

    public function updateNotes(Request $request, GuestReservation $guestReservation): RedirectResponse
    {
        $this->authorizeStaff($request);

        $data = $request->validate([
            'staff_notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $guestReservation->update(['staff_notes' => $data['staff_notes'] ?? null]);

        return back();
    }


    // Status, search text and event date taken from the query string
    private function filters(Request $request): array
    {
        $status = (string) $request->query('status', '');
        $date = (string) $request->query('date', '');

        return [
            'status' => in_array($status, self::STATUSES, true) ? $status : '',
            'search' => trim((string) $request->query('search', '')),
            'date' => preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) === 1 ? $date : '',
        ];
    }

    private function filteredQuery(array $filters): Builder
    {
        $search = $filters['search'];

        return GuestReservation::query()
            ->when($filters['status'] !== '', fn (Builder $query) => $query->where('status', $filters['status']))
            ->when($filters['date'] !== '', fn (Builder $query) => $query->whereDate('event_date', $filters['date']))
            ->when($search !== '', fn (Builder $query) => $query->where(function (Builder $builder) use ($search) {
                $builder->where('reference_code', 'like', "%{$search}%")
                    ->orWhere('guest_name', 'like', "%{$search}%")
                    ->orWhere('guest_email', 'like', "%{$search}%")
                    ->orWhere('guest_phone', 'like', "%{$search}%")
                    ->orWhere('event_type', 'like', "%{$search}%")
                    ->orWhereHas('venue', fn (Builder $venue) => $venue->where('name', 'like', "%{$search}%"));
            }));
    }

    // Reservation as the admin page needs it, without the guest access token
    private function payload(GuestReservation $reservation): array
    {
        $data = (new GuestReservationResource($reservation))->resolve();

        return Arr::except($data, ['accessToken']) + [
            'staffNotes' => $reservation->staff_notes ?? '',
        ];
    }

    // Number of reservations per status, plus the total for the All tab
    private function statusCounts(): array
    {
        $totals = GuestReservation::query()
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $counts = collect(self::STATUSES)
            ->mapWithKeys(fn (string $status) => [$status => (int) ($totals[$status] ?? 0)])
            ->all();

        return ['All' => array_sum($counts)] + $counts;
    }

    private function hasConflict(GuestReservation $reservation): bool
    {
        return GuestReservation::query()
            ->whereKeyNot($reservation->id)
            ->where('venue_id', $reservation->venue_id)
            ->whereDate('event_date', $reservation->event_date->toDateString())
            ->whereIn('status', self::ACTIVE_STATUSES)
            ->where('start_time', '<', $reservation->end_time)
            ->where('end_time', '>', $reservation->start_time)
            ->exists();
    }

    // Same checks the old approval used: capacity and blocked dates
    private function assertCanApprove(GuestReservation $reservation): void
    {
        $venue = $reservation->venue;
        $min = $venue->minimum_capacity_pax;
        $max = $venue->maximum_capacity_pax;

        if (($min !== null && $reservation->guest_count < $min) || ($max !== null && $reservation->guest_count > $max)) {
            $this->fail("This reservation cannot be approved because the guest count is outside the venue capacity range of {$min}-{$max} pax.");
        }

        $isBlocked = VenueBlock::query()
            ->where('venue_id', $reservation->venue_id)
            ->whereDate('block_date', $reservation->event_date->toDateString())
            ->exists();

        if ($isBlocked) {
            $this->fail('This reservation cannot be approved because the venue is blocked on this date.');
        }
    }

    // Stops spreadsheet programs from running a guest's text as a formula
    private function csvSafe(?string $value): string
    {
        $value = (string) $value;

        return preg_match('/^[=+\-@\t\r]/', $value) === 1 ? "'" . $value : $value;
    }

    private function fail(string $message): never
    {
        throw ValidationException::withMessages(['status' => $message]);
    }

    // Same roles that were allowed on the old reservations page
    private function authorizeStaff(Request $request): void
    {
        abort_unless($request->user()?->hasAnyRole(['admin', 'superadmin', 'staff']), 403);
    }
}
