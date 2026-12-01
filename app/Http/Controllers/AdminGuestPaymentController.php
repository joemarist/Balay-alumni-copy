<?php

namespace App\Http\Controllers;

use App\Models\GuestReservation;
use App\Models\GuestReservationPayment;
use App\Support\AdminAudit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class AdminGuestPaymentController extends Controller
{
    // Reservations that can still receive payments
    private const PAYABLE_STATUSES = ['Pending', 'Approved'];


    // Shows the private proof file, only admins can open it
    public function proof(Request $request, GuestReservationPayment $payment): BinaryFileResponse
    {
        $this->authorizeAdmin($request);

        $path = $payment->proof_path;

        abort_unless(
            is_string($path) && $path !== '' && Storage::disk('local')->exists($path),
            404,
        );

        return response()->file(Storage::disk('local')->path($path), [
            'Content-Disposition' => 'inline; filename="' . basename($path) . '"',
        ]);
    }

    // Confirms or rejects a payment the guest submitted
    public function updateStatus(Request $request, GuestReservationPayment $payment): RedirectResponse
    {
        $this->authorizeAdmin($request);

        $data = $request->validate([
            'status' => ['required', Rule::in([
                GuestReservationPayment::STATUS_CONFIRMED,
                GuestReservationPayment::STATUS_REJECTED,
            ])],
            // The guest sees this reason on their ticket, so a rejection needs one
            'admin_remarks' => ['nullable', 'string', 'max:500', 'required_if:status,Rejected'],
        ]);

        $previousStatus = $payment->status;
        DB::transaction(function () use ($request, $payment, $data) {
            $reservation = GuestReservation::query()
                ->whereKey($payment->guest_reservation_id)
                ->lockForUpdate()
                ->firstOrFail();

            $lockedPayment = $reservation->payments()
                ->whereKey($payment->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedPayment->status !== GuestReservationPayment::STATUS_PENDING) {
                $this->fail('status', 'Only pending payments can be verified.');
            }

            if ($data['status'] === GuestReservationPayment::STATUS_CONFIRMED) {
                $this->assertCanConfirm($reservation, $lockedPayment);
            }

            $lockedPayment->update([
                'status' => $data['status'],
                'admin_remarks' => $data['admin_remarks'] ?? $lockedPayment->admin_remarks,
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
            ]);
        });

        $payment->refresh();
        if ($previousStatus !== $payment->status) {
            AdminAudit::record($request, 'Reservations', 'Reviewed guest payment', $payment, [
                'status' => $previousStatus,
            ], [
                'status' => $payment->status,
            ], 'updated', [
                'reservation_id' => $payment->guest_reservation_id,
                'amount' => $payment->amount,
                'remarks_provided' => trim((string) ($data['admin_remarks'] ?? '')) !== '',
            ]);
        }

        return back();
    }

    // Records a payment the admin received directly, for example cash at the venue
    public function store(Request $request, GuestReservation $guestReservation): RedirectResponse
    {
        $this->authorizeAdmin($request);

        $data = $request->validate([
            'payment_method' => ['required', Rule::in(['Cash', 'GCash', 'Bank Transfer'])],
            'amount' => ['required', 'numeric', 'gt:0'],
            'reference_number' => ['nullable', 'string', 'max:100'],
            'remarks' => ['nullable', 'string', 'max:500'],
        ]);

        $createdPayment = DB::transaction(function () use ($request, $guestReservation, $data) {
            $reservation = GuestReservation::query()
                ->whereKey($guestReservation->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (! in_array($reservation->status, self::PAYABLE_STATUSES, true)) {
                $this->fail('amount', 'This reservation is no longer open for payment.');
            }

            $hasPending = $reservation->payments()
                ->where('status', GuestReservationPayment::STATUS_PENDING)
                ->exists();

            if ($hasPending) {
                $this->fail('amount', 'Review the payment that is waiting for verification first.');
            }

            $totalCents = $reservation->totalCents();
            $confirmedCents = $reservation->confirmedCents();
            $remainingCents = $totalCents - $confirmedCents;
            $amountCents = (int) round(((float) $data['amount']) * 100);

            if ($remainingCents <= 0) {
                $this->fail('amount', 'This reservation is already fully paid.');
            }

            if ($amountCents > $remainingCents) {
                $this->fail('amount', 'The amount is more than the remaining balance of PHP ' . number_format($remainingCents / 100, 2) . '.');
            }

            $type = $confirmedCents > 0
                ? 'balance'
                : ($amountCents >= $totalCents ? 'full' : 'downpayment');

            return $reservation->payments()->create([
                'payment_type' => $type,
                'payment_method' => $data['payment_method'],
                'reference_number' => trim($data['reference_number'] ?? '') ?: 'N/A',
                'amount' => number_format($amountCents / 100, 2, '.', ''),
                'proof_path' => null,
                'remarks' => null,
                'submitted_at' => now(),
                'status' => GuestReservationPayment::STATUS_CONFIRMED,
                'admin_remarks' => $data['remarks'] ?? 'Recorded by admin.',
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
            ]);
        });

        AdminAudit::record($request, 'Reservations', 'Recorded manual payment', $createdPayment, [], [
            'amount' => $createdPayment->amount,
            'payment_method' => $createdPayment->payment_method,
            'payment_type' => $createdPayment->payment_type,
        ], 'created', [
            'reservation_reference' => $guestReservation->reference_code,
        ]);

        return back();
    }


    // Confirming needs an open reservation, a real proof file and an amount that fits the total
    private function assertCanConfirm(GuestReservation $reservation, GuestReservationPayment $payment): void
    {
        if (in_array($reservation->status, ['Rejected', 'Cancelled'], true)) {
            $this->fail('status', 'Payments cannot be confirmed for rejected or cancelled reservations.');
        }

        $path = $payment->proof_path;
        $amountCents = (int) round($payment->amount * 100);

        $hasProof = is_string($path) && $path !== '' && Storage::disk('local')->exists($path);
        $fitsTotal = $reservation->confirmedCents() + $amountCents <= $reservation->totalCents();

        if (! $hasProof || $amountCents <= 0 || ! $fitsTotal) {
            $this->fail('status', 'This payment cannot be confirmed. Check its proof and amount.');
        }
    }

    private function fail(string $field, string $message): never
    {
        throw ValidationException::withMessages([$field => $message]);
    }

    // Payments are handled by the admin only, staff only prepare the venue
    private function authorizeAdmin(Request $request): void
    {
        abort_unless($request->user()?->hasAnyRole(['admin', 'superadmin']), 403);
    }
}
