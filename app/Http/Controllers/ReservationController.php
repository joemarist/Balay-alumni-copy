<?php

namespace App\Http\Controllers;

use App\Models\EventPackage;
use App\Models\Reservation;
use App\Models\User;
use App\Models\Venue;
use App\Models\ReservationPayment;
use App\Models\GuestReservation;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Illuminate\Support\Facades\Storage;
use App\Models\VenueBlock;
class ReservationController extends Controller
{
    public function index(): Response
    {
        $reservations = Reservation::with('venue')
            ->where('user_id', Auth::id())
            ->latest()
            ->get();

        return Inertia::render('reservations', [
            'reservations' => $reservations,
        ]);
    }

    public function adminIndex(): Response
    {
        $user = Auth::user();

        abort_unless(
            $user instanceof User &&
            $user->hasAnyRole(['admin', 'superadmin', 'staff']),
            403
        );

        $reservations = Reservation::with([
            'venue',
            'user',
            'eventPackage',
            'payments.reviewer',
        ])
            ->latest()
            ->get();

        return Inertia::render('reservations', [
            'reservations' => $reservations,
        ]);
    }

    public function payments(): Response
    {
        $user = Auth::user();
        $isAdmin = $user instanceof User
            && $user->hasAnyRole(['admin', 'superadmin', 'staff']);

        if ($isAdmin) {
            // Only successful payments attached to approved reservations belong in this ledger.
            $reservations = Reservation::query()
                ->where('status', 'approved')
                ->whereHas('payments', fn ($query) => $query->where('status', 'confirmed'))
                ->with([
                    'venue',
                    'user',
                    'eventPackage',
                    'payments' => fn ($query) => $query
                        ->where('status', 'confirmed')
                        ->with('reviewer'),
                ])
                ->latest()
                ->get();

            // Include the newer public guest reservation flow in the same ledger.
            $guestPayments = GuestReservation::query()
                ->where('status', 'Approved')
                ->whereHas('payments', fn ($query) => $query->where('status', 'Confirmed'))
                ->with([
                    'venue',
                    'payments' => fn ($query) => $query
                        ->where('status', 'Confirmed')
                        ->with('reviewer'),
                ])
                ->latest()
                ->get()
                ->flatMap(function (GuestReservation $reservation) {
                    return $reservation->payments->map(function ($payment) use ($reservation) {
                        return [
                            'id' => 'GUEST-TXN-' . $payment->id,
                            'paymentId' => $payment->id,
                            'reservationId' => $reservation->id,
                            'bookingRef' => $reservation->reference_code,
                            'customer' => $reservation->guest_name,
                            'email' => $reservation->guest_email,
                            'description' => ($reservation->venue?->name ?? 'Venue')
                                . ' — ' . $reservation->event_type
                                . ' (' . $payment->payment_type . ')',
                            'date' => ($payment->submitted_at ?? $payment->created_at)?->toDateTimeString(),
                            'method' => $payment->payment_method,
                            'amount' => (float) $payment->amount,
                            'reservationTotal' => (float) $reservation->total_amount,
                            'status' => 'Confirmed',
                            'reservationStatus' => 'Approved',
                            'paymentType' => $payment->payment_type,
                            'proofImage' => $payment->proof_path
                                ? route('admin.reservations.payments.proof', ['payment' => $payment->id], false)
                                : null,
                            'remarks' => $payment->admin_remarks
                                ?? $payment->remarks
                                ?? 'Confirmed payment.',
                        ];
                    });
                })
                ->values();
        } else {
            // Customer accounts retain their own reservation/payment workflow.
            $reservations = Reservation::with([
                'venue',
                'eventPackage',
                'payments',
            ])
                ->where('user_id', Auth::id())
                ->latest()
                ->get();

            $guestPayments = collect();
        }

        return Inertia::render('payments', [
            'reservations' => $reservations,
            'guestPayments' => $guestPayments,
        ]);
    }

    public function submitPaymentProof(
        Request $request,
        Reservation $reservation,
    ): RedirectResponse {
        $validated = $request->validate([
            'payment_option' => [
                'required',
                'in:downpayment,full,balance',
            ],
            'payment_method' => [
                'required',
                'in:GCash,Bank Transfer,Cash',
            ],
            'payment_reference' => [
                'required',
                'string',
                'max:255',
            ],
            'payment_remarks' => [
                'nullable',
                'string',
            ],
            'payment_proof' => [
                'required',
                'file',
                'mimes:jpg,jpeg,png,gif,webp,pdf',
                'max:10240',
            ],
        ]);

        DB::transaction(function () use (
            $validated,
            $request,
            $reservation
        ) {
            $lockedReservation = Reservation::whereKey($reservation->id)
                ->lockForUpdate()
                ->firstOrFail();

            abort_unless(
                $lockedReservation->user_id === Auth::id(),
                403,
            );

            $totalCents = (int) round(
                (float) $lockedReservation->total_amount * 100
            );

            $confirmedAmount = $lockedReservation->payments()
                ->where('status', 'confirmed')
                ->sum('amount');

            $confirmedCents = (int) round(
                (float) $confirmedAmount * 100
            );

            $remainingCents = $totalCents - $confirmedCents;

            if ($remainingCents <= 0) {
                throw ValidationException::withMessages([
                    'payment_option' => 'This reservation is already fully paid.',
                ]);
            }

            if (
                $lockedReservation->payments()
                    ->where('status', 'pending')
                    ->exists()
            ) {
                throw ValidationException::withMessages([
                    'payment_proof' => 'A payment is already awaiting verification.',
                ]);
            }

            $hasConfirmedPayment = $confirmedCents > 0;

            if ($hasConfirmedPayment) {
                if ($validated['payment_option'] !== 'balance') {
                    throw ValidationException::withMessages([
                        'payment_option' => 'Only the outstanding balance can be submitted now.',
                    ]);
                }

                $paymentType = 'balance';
                $amountCents = $remainingCents;
            } else {
                if ($validated['payment_option'] === 'balance') {
                    throw ValidationException::withMessages([
                        'payment_option' => 'There is no previous confirmed payment to settle.',
                    ]);
                }

                if ($validated['payment_option'] === 'downpayment') {
                    if (!$lockedReservation->allow_partial_payment) {
                        throw ValidationException::withMessages([
                            'payment_option' => 'Partial payments are not enabled for this reservation.',
                        ]);
                    }

                    $percentage = $lockedReservation->downpayment_percentage;

                    if (!$percentage || $percentage < 1 || $percentage > 99) {
                        throw ValidationException::withMessages([
                            'payment_option' => 'The reservation has an invalid downpayment policy.',
                        ]);
                    }

                    $amountCents = (int) round(
                        $totalCents * $percentage / 100
                    );

                    $paymentType = 'downpayment';
                } else {
                    $amountCents = $totalCents;
                    $paymentType = 'full';
                }
            }

            if ($amountCents <= 0 || $amountCents > $remainingCents) {
                throw ValidationException::withMessages([
                    'payment_option' => 'The calculated payment amount is invalid.',
                ]);
            }

            $proofPath = $request->file('payment_proof')
                ->store('payment-proofs', 'local');

            $payment = $lockedReservation->payments()->create([
                'payment_type' => $paymentType,
                'amount' => number_format($amountCents / 100, 2, '.', ''),
                'payment_method' => $validated['payment_method'],
                'reference_number' => $validated['payment_reference'],
                'proof_path' => $proofPath,
                'status' => 'pending',
                'admin_remarks' => $validated['payment_remarks'] ?? null,
                'submitted_at' => now(),
            ]);

            // Keep the old reservation payment fields synchronized
            // for compatibility with existing application components.
            $lockedReservation->update([
                'payment_method' => $payment->payment_method,
                'payment_amount' => $payment->amount,
                'payment_reference' => $payment->reference_number,
                'payment_proof' => $payment->proof_path,
                'payment_status' => 'pending',
                'payment_remarks' => $payment->admin_remarks,
                'payment_submitted_at' => $payment->submitted_at,
            ]);
        });

        return back()->with(
            'success',
            'Payment proof submitted successfully. Please wait for verification.',
        );
    }
    public function viewPaymentProof(
        Reservation $reservation,
    ) {
        $user = Auth::user();

        $canView = $reservation->user_id === Auth::id()
            || (
                $user instanceof User
                && $user->hasAnyRole(['admin', 'superadmin', 'staff'])
            );

        abort_unless($canView, 403);

        $path = $reservation->payment_proof;

        abort_unless(
            is_string($path)
                && $path !== ''
                && Storage::disk('local')->exists($path),
            404,
        );

        return response()->file(
            Storage::disk('local')->path($path),
            [
                'Content-Disposition' => 'inline; filename="' . basename($path) . '"',
            ],
        );
    }
    public function viewReservationPaymentProof(
        ReservationPayment $payment,
    ) {
        $user = Auth::user();

        $reservation = $payment->reservation;

        abort_unless($reservation, 404);

        $canView = $reservation->user_id === Auth::id()
            || (
                $user instanceof User
                && $user->hasAnyRole(['admin', 'superadmin', 'staff'])
            );

        abort_unless($canView, 403);

        $path = $payment->proof_path;

        abort_unless(
            is_string($path)
                && $path !== ''
                && Storage::disk('local')->exists($path),
            404,
        );

        return response()->file(
            Storage::disk('local')->path($path),
            [
                'Content-Disposition' => 'inline; filename="' . basename($path) . '"',
            ],
        );
    }

    public function updatePaymentStatus(
        Request $request,
        ReservationPayment $payment,
    ): RedirectResponse {
        $user = Auth::user();

        abort_unless(
            $user instanceof User &&
            $user->hasAnyRole(['admin', 'superadmin', 'staff']),
            403,
        );

        $validated = $request->validate([
            'payment_status' => [
                'required',
                'in:confirmed,rejected',
            ],
            'payment_remarks' => [
                'nullable',
                'string',
            ],
        ]);

        DB::transaction(function () use ($payment, $validated, $user) {
            $reservation = Reservation::whereKey($payment->reservation_id)
                ->lockForUpdate()
                ->firstOrFail();

            $lockedPayment = $reservation->payments()
                ->whereKey($payment->id)
                ->lockForUpdate()
                ->firstOrFail();
            if (
                $validated['payment_status'] === 'confirmed' &&
                in_array($reservation->status, ['rejected', 'cancelled'], true)
                ) {
                throw ValidationException::withMessages([
                    'payment_status' =>
                        'Payments cannot be confirmed for rejected or cancelled reservations.',
                ]);
            }

            if ($lockedPayment->status !== 'pending') {
                throw ValidationException::withMessages([
                    'payment_status' => 'Only pending payments can be verified.',
                ]);
            }

            if ($validated['payment_status'] === 'confirmed') {
                $proofPath = $lockedPayment->proof_path;
                $amountCents = (int) round(
                    (float) $lockedPayment->amount * 100
                );

                $totalCents = (int) round(
                    (float) $reservation->total_amount * 100
                );

                $alreadyConfirmedCents = (int) round(
                    (float) $reservation->payments()
                        ->where('status', 'confirmed')
                        ->sum('amount') * 100
                );

                if (
                    !is_string($proofPath) ||
                    $proofPath === '' ||
                    !Storage::disk('local')->exists($proofPath) ||
                    $amountCents <= 0 ||
                    ($alreadyConfirmedCents + $amountCents) > $totalCents
                ) {
                    throw ValidationException::withMessages([
                        'payment_status' =>
                            'This payment cannot be confirmed. Check its proof and amount.',
                    ]);
                }
            }

            $lockedPayment->update([
                'status' => $validated['payment_status'],
                'reviewed_by' => $user->id,
                'admin_remarks' => $validated['payment_remarks']
                    ?? $lockedPayment->admin_remarks,
                'reviewed_at' => now(),
            ]);

            // Recalculate the reservation's payment summary.
            $confirmedCents = (int) round(
                (float) $reservation->payments()
                    ->where('status', 'confirmed')
                    ->sum('amount') * 100
            );

            $totalCents = (int) round(
                (float) $reservation->total_amount * 100
            );

            $hasPendingPayment = $reservation->payments()
                ->where('status', 'pending')
                ->exists();

            if ($confirmedCents >= $totalCents) {
                $summaryStatus = 'confirmed';
            } elseif ($hasPendingPayment) {
                $summaryStatus = 'pending';
            } elseif ($confirmedCents > 0) {
                $summaryStatus = 'partially_paid';
            } else {
                $summaryStatus = 'unpaid';
            }

            // Keep the old reservation fields synchronized for compatibility.
            $reservationUpdates = [
                'payment_status' => $summaryStatus,
                'payment_remarks' => $lockedPayment->admin_remarks,
            ];


            $reservation->update($reservationUpdates);
        });

        return back()->with(
            'success',
            'Payment status updated successfully.',
        );
    }

    public function updateStatus(
        Request $request,
        Reservation $reservation,
    ): RedirectResponse {
        $user = Auth::user();

        abort_unless(
            $user instanceof User &&
            $user->hasAnyRole(['admin', 'superadmin', 'staff']),
            403,
        );

        $validated = $request->validate([
            'status' => [
                'required',
                'in:pending,approved,rejected,cancelled,completed',
            ],
        ]);

        /*
        * A reservation can be approved once its required
        * payment amount has been confirmed.
        */
        if ($validated['status'] === 'approved') {
            $totalCents = (int) round(
                (float) $reservation->total_amount * 100
            );

            $confirmedAmount = $reservation->payments()
                ->where('status', 'confirmed')
                ->sum('amount');

            $confirmedCents = (int) round(
                (float) $confirmedAmount * 100
            );

            // Default to full payment for reservations without
            // an enabled partial-payment policy.
            $requiredCents = $totalCents;

            if ($reservation->allow_partial_payment) {
                $percentage = $reservation->downpayment_percentage;

                if (!$percentage || $percentage < 1 || $percentage > 99) {
                    throw ValidationException::withMessages([
                        'status' => 'This reservation has an invalid downpayment policy.',
                    ]);
                }

                $requiredCents = (int) round(
                    $totalCents * $percentage / 100
                );
            }

            if ($confirmedCents < $requiredCents) {
                throw ValidationException::withMessages([
                    'status' => 'This reservation cannot be approved until its required payment has been confirmed.',
                ]);
            }
        }
        if ($validated['status'] === 'approved') {
            $venue = $reservation->venue;

            if (
                $reservation->guest_count < $venue->minimum_capacity_pax ||
                $reservation->guest_count > $venue->maximum_capacity_pax
            ) {
                throw ValidationException::withMessages([
                    'status' =>
                        'This reservation cannot be approved because the guest count is outside the venue capacity range of ' .
                        $venue->minimum_capacity_pax .
                        '-' .
                        $venue->maximum_capacity_pax .
                        ' pax.',
                ]);
            }
        }
        if ($validated['status'] === 'approved') {
            $hasConflict = Reservation::query()
                ->where('id', '!=', $reservation->id)
                ->where('venue_id', $reservation->venue_id)
                ->whereDate('event_date', $reservation->event_date)
                ->whereIn('status', ['pending', 'approved'])
                ->where('start_time', '<', $reservation->end_time)
                ->where('end_time', '>', $reservation->start_time)
                ->exists();

            if ($hasConflict) {
                throw ValidationException::withMessages([
                    'status' =>
                        'This reservation cannot be approved because the venue already has another reservation during this time.',
                ]);
            }

            $hasBlock = VenueBlock::query()
                ->where('venue_id', $reservation->venue_id)
                ->whereDate('block_date', $reservation->event_date)
                ->exists();

            if ($hasBlock) {
                throw ValidationException::withMessages([
                    'status' =>
                        'This reservation cannot be approved because the venue is blocked on this date.',
                ]);
            }
        }
        DB::transaction(function () use ($reservation, $validated, $user) {
            $lockedReservation = Reservation::whereKey($reservation->id)
                ->lockForUpdate()
                ->firstOrFail();
            // Update the reservation status.
            $lockedReservation->update([
                'status' => $validated['status'],
            ]);

            // Reject all pending payment proofs if the reservation
            // is rejected or cancelled.
            if (in_array($validated['status'], ['rejected', 'cancelled'], true)) {
                $lockedReservation->payments()
                    ->where('status', 'pending')
                    ->update([
                        'status' => 'rejected',
                        'reviewed_by' => $user->id,
                        'admin_remarks' => 'Automatically rejected because the reservation was ' .
                            $validated['status'] . '.',
                        'reviewed_at' => now(),
                    ]);
            }
        });

        return back()->with('success', 'Reservation status updated.');

    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'venue_id' => ['required', 'exists:venues,id'],
            'event_package_id' => [
                'nullable',
                'exists:event_packages,id',
            ],
            'event_type' => ['required', 'string', 'max:255'],
            'guest_count' => ['required', 'integer', 'min:1'],
            'event_date' => ['required', 'date'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i', 'after:start_time'],
            'special_requests' => ['nullable', 'string'],
            'payment_method' => ['required', 'string', 'max:255'],

            'selected_addons' => [
                'nullable',
                'array',
            ],

            'selected_addons.*.name' => [
                'required',
                'string',
            ],

            'selected_addons.*.price' => [
                'required',
                'numeric',
                'min:0',
            ],

            'venue_extension_hours' => [
            'nullable',
            'integer',
            'min:0',
            'max:12',
            ],
        ]);

        DB::transaction(function () use ($validated) {
            $venue = Venue::whereKey($validated['venue_id'])
                ->lockForUpdate()
                ->firstOrFail();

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
                ->where('start_time', '<', $validated['end_time'])
                ->where('end_time', '>', $validated['start_time'])
                ->exists();

            if ($hasConflict) {
                throw ValidationException::withMessages([
                    'event_date' => 'The selected venue is already reserved during this time.',
                ]);
            }
            $hasBlock = $venue->blocks()
                ->whereDate('block_date', $validated['event_date'])
                ->exists();

            if ($hasBlock) {
                throw ValidationException::withMessages([
                    'event_date' => 'This venue is blocked on the selected date.',
                ]);
            }

            $package = null;

            if (! empty($validated['event_package_id'])) {
                $package = EventPackage::query()
                    ->whereKey($validated['event_package_id'])
                    ->where('available', true)
                    ->with('venues')
                    ->firstOrFail();
            }

            if ($package) {
                $packageVenue = $package->venues
                    ->firstWhere('id', $venue->id);

                if (! $packageVenue) {
                    throw ValidationException::withMessages([
                        'venue_id' =>
                            'The selected venue is not included in this event package.',
                    ]);
                }
            }

            if ($package) {
                $start = \Carbon\Carbon::createFromFormat(
                    'H:i',
                    $validated['start_time']
                );

                $end = \Carbon\Carbon::createFromFormat(
                    'H:i',
                    $validated['end_time']
                );

                $durationHours = $start->diffInMinutes($end) / 60;

                $allowedHours =
                    $package->included_duration_hours +
                    (int) ($validated['venue_extension_hours'] ?? 0);

                if ($durationHours > $allowedHours) {
                    throw ValidationException::withMessages([
                        'end_time' =>
                            'The selected time exceeds the package duration. ' .
                            'This package includes ' .
                            $package->included_duration_hours .
                            ' hours, plus any approved venue extension.',
                    ]);
                }
            }

            $packageAmount = $package
            ? (float) $package->price
            : 0;

            /*
             * Calculate the actual reservation duration
             * from the customer's selected start and end time.
             */
            $start = \Carbon\Carbon::createFromFormat(
                'H:i',
                $validated['start_time']
            );

            $end = \Carbon\Carbon::createFromFormat(
                'H:i',
                $validated['end_time']
            );

            $durationHours = $start->diffInMinutes($end) / 60;

            /*
             * Normal venue booking:
             *
             * The venue's minimum booking hours represent
             * the number of hours already included in the base rate.
             *
             * Example:
             * Base rate = ₱15,000
             * Minimum booking = 4 hours
             * Extension rate = ₱2,500/hour
             *
             * 4 hours = ₱15,000
             * 5 hours = ₱17,500
             * 6 hours = ₱20,000
             */
            $minimumBookingHours = (int) $venue->minimum_booking_hours;

            if (! $package && $durationHours < $minimumBookingHours) {
                throw ValidationException::withMessages([
                    'end_time' =>
                        'This venue requires a minimum reservation duration of ' .
                        $minimumBookingHours .
                        ' hours.',
                ]);
            }

            /*
             * For normal venue reservations, the system automatically
             * determines the extension hours.
             *
             * Customers do NOT enter these hours themselves.
             */
            $automaticVenueExtensionHours = ! $package
                ? max(0, $durationHours - $minimumBookingHours)
                : 0;

            $automaticVenueExtensionRate = ! $package
                ? (float) $venue->extension_rate_per_hour
                : 0;

            $automaticVenueExtensionAmount =
                $automaticVenueExtensionHours *
                $automaticVenueExtensionRate;

            /*
             * Normal venue rental:
             *
             * Base rate + automatically calculated extension.
             *
             * Event packages continue using the package pricing
             * logic below.
             */
            $venueRental = $package
                ? 0
                : (float) $venue->rate +
                  $automaticVenueExtensionAmount;

            /*
             * Existing event-package extension logic.
             *
             * This is intentionally kept separate from the
             * automatic normal-venue extension calculation.
             */
            $venueExtensionHours = $package
                ? (int) ($validated['venue_extension_hours'] ?? 0)
                : (int) $automaticVenueExtensionHours;

            $venueExtensionAmount = $package
                ? 0
                : $automaticVenueExtensionAmount;

            if ($package && $venueExtensionHours > 0) {
                $packageVenue = $package->venues
                    ->firstWhere('id', $venue->id);

                if (! $packageVenue) {
                    throw ValidationException::withMessages([
                        'venue_id' =>
                            'The selected venue is not included in this package.',
                    ]);
                }

                $extensionRate = (float) (
                    $packageVenue->pivot->extension_rate_per_hour ?? 0
                );

                if ($extensionRate <= 0) {
                    throw ValidationException::withMessages([
                        'venue_extension_hours' =>
                            'Venue extension is not available for this package.',
                    ]);
                }

                $venueExtensionAmount =
                    $extensionRate * $venueExtensionHours;
            }

                $addonAmount = 0;
                $selectedAddons = [];

                if ($package && ! empty($validated['selected_addons'])) {
                    $availableAddons = collect($package->addons ?? []);

                    foreach ($validated['selected_addons'] as $selectedAddon) {
                        $matchingAddon = $availableAddons->firstWhere(
                            'name',
                            $selectedAddon['name']
                        );

                        if (! $matchingAddon) {
                            throw ValidationException::withMessages([
                                'selected_addons' =>
                                    'One or more selected add-ons are not available for this package.',
                            ]);
                        }

                        $addonPrice = (float) $matchingAddon['price'];

                        $selectedAddons[] = [
                            'name' => $matchingAddon['name'],
                            'price' => $addonPrice,
                        ];

                        $addonAmount += $addonPrice;
                    }
                }

                $subtotal =
                    $packageAmount +
                    $venueRental +
                    ($package ? $venueExtensionAmount : 0) +
                    $addonAmount;

                $serviceFee = round($subtotal * 0.05, 2);

                $totalAmount = $subtotal + $serviceFee;

                Reservation::create([
                    'user_id' => Auth::id(),
                    'venue_id' => $venue->id,
                    'event_package_id' => $package?->id,

                    'event_type' => $validated['event_type'],
                    'guest_count' => $validated['guest_count'],
                    'event_date' => $validated['event_date'],
                    'start_time' => $validated['start_time'],
                    'end_time' => $validated['end_time'],
                    'special_requests' => $validated['special_requests'] ?? null,

                    'payment_method' => $validated['payment_method'],

                    'venue_rental' => $venueRental,
                    'package_amount' => $packageAmount,
                    'addon_amount' => $addonAmount,

                    'venue_extension_hours' => $venueExtensionHours,
                    'venue_extension_amount' => $venueExtensionAmount,

                    'selected_addons' => $selectedAddons ?: null,

                    'service_fee' => $serviceFee,
                    'total_amount' => $totalAmount,
                    'allow_partial_payment' => $venue->allow_partial_payment,
                    'downpayment_percentage' => $venue->allow_partial_payment
                        ? $venue->downpayment_percentage
                        : null,

                    'status' => 'pending',
                    'payment_status' => 'unpaid',
                ]);

        });


        return redirect()
            ->route('payments')
            ->with('success', 'Reservation submitted successfully. Please submit your payment proof.');


    }
    public function calendar(): Response
    {
        $venues = Venue::query()
            ->where('available', true)
            ->select([
                'id',
                'name',
            ])
            ->get();

        $reservations = Reservation::query()
            ->whereIn('status', ['pending', 'approved'])
            ->select([
                'venue_id',
                'event_date',
                'start_time',
                'end_time',
                'status',
                'event_type',
            ])
            ->get()
            ->map(function ($reservation) {
                return [
                    'venueId' => (string) $reservation->venue_id,
                    'date' => $reservation->event_date->format('Y-m-d'),
                    'startTime' => \Carbon\Carbon::parse($reservation->start_time)->format('H:i'),
                    'endTime' => \Carbon\Carbon::parse($reservation->end_time)->format('H:i'),
                    'status' => $reservation->status === 'approved'
                        ? 'Booked'
                        : 'Pending',
                    'eventType' => $reservation->event_type,
                ];
            });

        $blocks = VenueBlock::query()
            ->select([
                'venue_id',
                'block_date',
            ])
            ->get()
            ->map(function ($block) {
                return [
                    'venueId' => (string) $block->venue_id,
                    'date' => $block->block_date->format('Y-m-d'),
                    'reason' => $block->reason,
                ];
            });

        return Inertia::render('userCalendar', [
            'venues' => $venues,
            'reservations' => $reservations,
            'blocks' => $blocks,
        ]);
    }
}
