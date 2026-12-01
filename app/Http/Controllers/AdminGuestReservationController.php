<?php

namespace App\Http\Controllers;

use App\Http\Resources\GuestReservationResource;
use App\Models\GuestReservation;
use App\Models\GuestReservationPayment;
use App\Models\VenueBlock;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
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
        $this->authorizeAdmin($request);

        $filters = $this->filters($request);

        $reservations = $this->filteredQuery($filters)
            ->with(['venue', 'eventPackage', 'payments.reviewer'])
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
        $this->authorizeAdmin($request);

        $reservations = $this->filteredQuery($this->filters($request))
            ->with(['venue', 'eventPackage', 'payments'])
            ->orderByDesc('created_at')
            ->get();

        $filename = 'balay_reservations_' . now()->format('Y-m-d') . '.csv';

        return response()->streamDownload(function () use ($reservations) {
            $output = fopen('php://output', 'w');

            fputcsv($output, [
                'Reference', 'Guest', 'Email', 'Phone', 'Venue', 'Package', 'Event Type',
                'Date', 'Start', 'End', 'Guests', 'Amount', 'Confirmed Paid', 'Payment Status', 'Status',
            ]);

            foreach ($reservations as $reservation) {
                $summary = $this->paymentSummary($reservation);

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
                    number_format($summary['confirmedAmount'], 2, '.', ''),
                    $summary['paymentStatus'],
                    $reservation->status,
                ]);
            }

            fclose($output);
        }, $filename, ['Content-Type' => 'text/csv']);
    }

    public function updateStatus(Request $request, GuestReservation $guestReservation): RedirectResponse
    {
        $this->authorizeAdmin($request);

        $data = $request->validate([
            'status' => ['required', Rule::in(self::STATUSES)],
        ]);

        $status = $data['status'];

        DB::transaction(function () use ($request, $guestReservation, $status) {
            $reservation = GuestReservation::query()
                ->whereKey($guestReservation->id)
                ->lockForUpdate()
                ->firstOrFail();

            // Reopening or approving must not collide with another active booking
            if (in_array($status, self::ACTIVE_STATUSES, true) && $this->hasConflict($reservation)) {
                $this->fail('Another active reservation already uses this venue, date, and time.');
            }

            if ($status === 'Approved') {
                $this->assertCanApprove($reservation);
            }

            $reservation->loadMissing('venue');

            $updates = ['status' => $status];

            if ($status === 'Approved') {
                // Create a fresh checklist when a booking is approved or re-approved.
                if ($reservation->status !== 'Approved' || empty($reservation->preparation_checklist)) {
                    $updates['preparation_checklist'] = $this->buildPreparationChecklist(
                        $reservation->venue?->inclusions ?? [],
                    );
                    $updates['venue_prepared_at'] = null;
                }
            } elseif (! in_array($status, ['Completed'], true)) {
                $updates['venue_prepared_at'] = null;
            }

            $reservation->update($updates);

            // A rejected or cancelled reservation cannot keep payments waiting for review
            if (in_array($status, ['Rejected', 'Cancelled'], true)) {
                $reservation->payments()
                    ->where('status', GuestReservationPayment::STATUS_PENDING)
                    ->update([
                        'status' => GuestReservationPayment::STATUS_REJECTED,
                        'admin_remarks' => "Automatically rejected because the reservation was {$status}.",
                        'reviewed_by' => $request->user()->id,
                        'reviewed_at' => now(),
                    ]);
            }
        });

        return back();
    }

    public function updateNotes(Request $request, GuestReservation $guestReservation): RedirectResponse
    {
        $this->authorizeAdmin($request);

        $data = $request->validate([
            'staff_notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $guestReservation->update(['staff_notes' => $data['staff_notes'] ?? null]);

        return back();
    }


    /**
     * Snapshot each venue inclusion as an independent staff checklist item.
     * This keeps an approved booking's preparation requirements stable even
     * if an administrator edits the venue's inclusions later.
     */
    private function buildPreparationChecklist(array $inclusions): array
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

        return Arr::except($data, ['accessToken', 'payments']) + [
            'staffNotes' => $reservation->staff_notes ?? '',
            'payments' => $reservation->payments
                ->map(fn (GuestReservationPayment $payment) => $this->paymentPayload($payment))
                ->values()
                ->all(),
        ] + $this->paymentSummary($reservation);
    }

    // One payment with the review details and the link to its private proof file
    private function paymentPayload(GuestReservationPayment $payment): array
    {
        return [
            'id' => $payment->id,
            'paymentType' => $payment->payment_type,
            'paymentMethod' => $payment->payment_method,
            'referenceNumber' => $payment->reference_number,
            'amount' => $payment->amount,
            'remarks' => $payment->remarks ?? '',
            'adminRemarks' => $payment->admin_remarks ?? '',
            'status' => $payment->status,
            'submittedAt' => ($payment->submitted_at ?? $payment->created_at)->toIso8601String(),
            'reviewedAt' => $payment->reviewed_at?->toIso8601String(),
            'reviewerName' => $payment->reviewer?->name,
            'proofUrl' => $payment->proof_path
                ? "/admin/reservations/payments/{$payment->id}/proof"
                : null,
        ];
    }

    // Payment totals worked out from the payments already loaded on the reservation
    private function paymentSummary(GuestReservation $reservation): array
    {
        $confirmedCents = (int) round(
            $reservation->payments
                ->where('status', GuestReservationPayment::STATUS_CONFIRMED)
                ->sum('amount') * 100
        );

        $hasPending = $reservation->payments
            ->contains('status', GuestReservationPayment::STATUS_PENDING);

        $totalCents = $reservation->totalCents();
        $requiredCents = $reservation->requiredCents();

        $paymentStatus = match (true) {
            $hasPending => 'Pending',
            $totalCents > 0 && $confirmedCents >= $totalCents => 'Paid',
            $confirmedCents > 0 => 'Partially Paid',
            default => 'Unpaid',
        };

        return [
            'paymentStatus' => $paymentStatus,
            'confirmedAmount' => $confirmedCents / 100,
            'requiredAmount' => $requiredCents / 100,
            'canApprove' => $confirmedCents >= $requiredCents,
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

    // Approval needs the required payment, a fitting guest count and an unblocked date
    private function assertCanApprove(GuestReservation $reservation): void
    {
        if ($reservation->confirmedCents() < $reservation->requiredCents()) {
            $this->fail('This reservation cannot be approved until its required payment has been confirmed.');
        }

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

    // Reservations and payments are handled by the admin only, staff only prepare the venue
    private function authorizeAdmin(Request $request): void
    {
        abort_unless($request->user()?->hasAnyRole(['admin', 'superadmin']), 403);
    }
}
