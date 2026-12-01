<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreGuestPaymentRequest;
use App\Http\Resources\GuestReservationResource;
use App\Models\GuestReservation;
use App\Models\GuestReservationPayment;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class GuestPaymentController extends Controller
{
    // Reservations that can still receive payments
    private const PAYABLE_STATUSES = ['Pending', 'Approved'];


    public function store(StoreGuestPaymentRequest $request): JsonResponse
    {
        $data = $request->validated();

        $reservation = DB::transaction(function () use ($request, $data) {
            $reservation = GuestReservation::query()
                ->where('access_token', GuestReservation::normalizeAccessToken($data['access_token']))
                ->lockForUpdate()
                ->first();

            if (! $reservation) {
                $this->fail('access_token', 'We could not find that reservation.');
            }

            if (! in_array($reservation->status, self::PAYABLE_STATUSES, true)) {
                $this->fail('payment_option', 'This reservation is no longer open for payment.');
            }

            [$type, $amountCents] = $this->resolvePayment($reservation, $data['payment_option']);

            // Proof files stay private and are only served to admins
            $proofPath = $request->file('proof')->store('guest-payment-proofs', 'local');

            $reservation->payments()->create([
                'payment_type' => $type,
                'payment_method' => $data['payment_method'],
                'reference_number' => trim($data['reference_number']),
                'amount' => number_format($amountCents / 100, 2, '.', ''),
                'proof_path' => $proofPath,
                'remarks' => $data['remarks'] ?? null,
                'submitted_at' => now(),
                'status' => GuestReservationPayment::STATUS_PENDING,
            ]);

            return $reservation;
        });

        $reservation->load(['venue', 'eventPackage', 'payments']);

        return response()->json((new GuestReservationResource($reservation))->resolve(), 201);
    }


    // Works out the payment type and the amount in cents from the server's own totals
    private function resolvePayment(GuestReservation $reservation, string $option): array
    {
        $totalCents = $reservation->totalCents();
        $confirmedCents = $reservation->confirmedCents();
        $remainingCents = $totalCents - $confirmedCents;

        if ($remainingCents <= 0) {
            $this->fail('payment_option', 'This reservation is already fully paid.');
        }

        $hasPending = $reservation->payments()
            ->where('status', GuestReservationPayment::STATUS_PENDING)
            ->exists();

        if ($hasPending) {
            $this->fail('proof', 'A payment is already awaiting verification.');
        }

        // After a confirmed payment, only the balance can be paid
        if ($confirmedCents > 0) {
            if ($option !== 'balance') {
                $this->fail('payment_option', 'Only the remaining balance can be submitted now.');
            }

            return ['balance', $remainingCents];
        }

        if ($option === 'balance') {
            $this->fail('payment_option', 'There is no earlier confirmed payment to settle.');
        }

        if ($option === 'downpayment') {
            if (! $reservation->hasValidPartialPolicy()) {
                $this->fail('payment_option', 'Partial payment is not available for this reservation.');
            }

            return ['downpayment', (int) round($totalCents * $reservation->downpayment_percentage / 100)];
        }

        return ['full', $totalCents];
    }

    private function fail(string $field, string $message): never
    {
        throw ValidationException::withMessages([$field => $message]);
    }
}
