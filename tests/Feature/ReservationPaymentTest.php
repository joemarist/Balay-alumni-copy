<?php

use App\Models\Reservation;
use App\Models\ReservationPayment;
use App\Models\User;
use App\Models\Venue;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    $this->user = User::factory()->create();

    $this->venue = Venue::create([
        'name' => 'Test Venue',
        'description' => 'Venue for payment feature tests.',
        'category' => 'Function Hall',
        'minimum_capacity_pax' => 1,
        'maximum_capacity_pax' => 200,
        'rate' => 100000,
        'rate_duration' => 'per event',
        'inclusions' => [],
        'available' => true,
        'allow_partial_payment' => true,
        'downpayment_percentage' => 30,
    ]);

    $this->reservation = Reservation::create([
        'user_id' => $this->user->id,
        'venue_id' => $this->venue->id,
        'event_type' => 'Test Event',
        'guest_count' => 50,
        'event_date' => now()->addMonth()->toDateString(),
        'start_time' => '09:00:00',
        'end_time' => '17:00:00',
        'payment_method' => 'GCash',
        'venue_rental' => 100000,
        'service_fee' => 0,
        'total_amount' => 100000,
        'allow_partial_payment' => true,
        'downpayment_percentage' => 30,
        'status' => 'pending',
    ]);
});

test('customer can submit a calculated downpayment', function () {
    Storage::fake('local');

    $response = $this->actingAs($this->user)->post(
        route('reservations.payment-proof', $this->reservation),
        [
            'payment_option' => 'downpayment',
            'payment_method' => 'GCash',
            'payment_reference' => 'TEST-DOWNPAYMENT-001',
            'payment_proof' => UploadedFile::fake()->image('proof.jpg'),
        ],
    );

    $response->assertSessionHasNoErrors();

    $payment = ReservationPayment::where(
        'reservation_id',
        $this->reservation->id,
    )->firstOrFail();

    expect($payment->payment_type)->toBe('downpayment')
        ->and((float) $payment->amount)->toBe(30000.0)
        ->and($payment->status)->toBe('pending');

    Storage::disk('local')->assertExists($payment->proof_path);

    $this->assertDatabaseHas('reservations', [
        'id' => $this->reservation->id,
        'payment_status' => 'pending',
        'payment_amount' => '30000.00',
    ]);
});

test('customer can submit a full payment', function () {
    Storage::fake('local');

    $response = $this->actingAs($this->user)->post(
        route('reservations.payment-proof', $this->reservation),
        [
            'payment_option' => 'full',
            'payment_method' => 'GCash',
            'payment_reference' => 'TEST-FULL-001',
            'payment_proof' => UploadedFile::fake()->image('full-payment.jpg'),
        ],
    );

    $response->assertSessionHasNoErrors();

    $payment = ReservationPayment::where(
        'reservation_id',
        $this->reservation->id,
    )->firstOrFail();

    expect($payment->payment_type)->toBe('full')
        ->and((float) $payment->amount)->toBe(100000.0)
        ->and($payment->status)->toBe('pending');

    Storage::disk('local')->assertExists($payment->proof_path);

    $this->assertDatabaseHas('reservations', [
        'id' => $this->reservation->id,
        'payment_status' => 'pending',
        'payment_amount' => '100000.00',
    ]);
});

test('customer can submit the remaining balance after a confirmed downpayment', function () {
    Storage::fake('local');

    $downpaymentProof = UploadedFile::fake()->image('downpayment.jpg');

    $downpaymentPath = $downpaymentProof->store('payment-proofs', 'local');

    ReservationPayment::create([
        'reservation_id' => $this->reservation->id,
        'payment_type' => 'downpayment',
        'amount' => 30000,
        'payment_method' => 'GCash',
        'reference_number' => 'TEST-DOWNPAYMENT-001',
        'proof_path' => $downpaymentPath,
        'status' => 'confirmed',
        'submitted_at' => now(),
        'reviewed_at' => now(),
    ]);

    $response = $this->actingAs($this->user)->post(
        route('reservations.payment-proof', $this->reservation),
        [
            'payment_option' => 'balance',
            'payment_method' => 'GCash',
            'payment_reference' => 'TEST-BALANCE-001',
            'payment_proof' => UploadedFile::fake()->image('balance.jpg'),
        ],
    );

    $response->assertSessionHasNoErrors();

    $payment = ReservationPayment::where('reservation_id', $this->reservation->id)
        ->where('payment_type', 'balance')
        ->firstOrFail();

    expect((float) $payment->amount)->toBe(70000.0)
        ->and($payment->status)->toBe('pending');

    Storage::disk('local')->assertExists($payment->proof_path);

    $this->assertDatabaseHas('reservations', [
        'id' => $this->reservation->id,
        'payment_status' => 'pending',
        'payment_amount' => '70000.00',
    ]);
});

test('customer cannot submit another payment while a previous payment is pending', function () {
    Storage::fake('local');

    ReservationPayment::create([
        'reservation_id' => $this->reservation->id,
        'payment_type' => 'downpayment',
        'amount' => 30000,
        'payment_method' => 'GCash',
        'reference_number' => 'TEST-PENDING-001',
        'status' => 'pending',
        'submitted_at' => now(),
    ]);

    $response = $this->actingAs($this->user)->post(
        route('reservations.payment-proof', $this->reservation),
        [
            'payment_option' => 'full',
            'payment_method' => 'GCash',
            'payment_reference' => 'TEST-DUPLICATE-001',
            'payment_proof' => UploadedFile::fake()->image('duplicate.jpg'),
        ],
    );

    $response->assertSessionHasErrors();

    expect(
        ReservationPayment::where('reservation_id', $this->reservation->id)->count()
    )->toBe(1);
});

test('customer cannot submit a downpayment when partial payments are disabled', function () {
    Storage::fake('local');

    $this->venue->update([
        'allow_partial_payment' => false,
        'downpayment_percentage' => null,
    ]);

    $this->reservation->update([
        'allow_partial_payment' => false,
        'downpayment_percentage' => null,
    ]);

    $response = $this->actingAs($this->user)->post(
        route('reservations.payment-proof', $this->reservation),
        [
            'payment_option' => 'downpayment',
            'payment_method' => 'GCash',
            'payment_reference' => 'TEST-DISABLED-DOWNPAYMENT',
            'payment_proof' => UploadedFile::fake()->image('proof.jpg'),
        ],
    );

    $response->assertSessionHasErrors();

    expect(
        ReservationPayment::where('reservation_id', $this->reservation->id)->count()
    )->toBe(0);
});

test('admin can confirm a pending reservation payment', function () {
    Artisan::call('db:seed', [
        '--class' => 'RolesAndPermissionsSeeder',
    ]);

    Storage::fake('local');

    $admin = User::factory()->create();
    $admin->assignRole('admin');

    $proof = UploadedFile::fake()->image('payment-proof.jpg');
    $proofPath = $proof->store('payment-proofs', 'local');

    $payment = ReservationPayment::create([
        'reservation_id' => $this->reservation->id,
        'payment_type' => 'downpayment',
        'amount' => 30000,
        'payment_method' => 'GCash',
        'reference_number' => 'TEST-ADMIN-CONFIRM-001',
        'proof_path' => $proofPath,
        'status' => 'pending',
        'submitted_at' => now(),
    ]);

    $response = $this->actingAs($admin)->patch(
        route('admin.reservation-payments.status', $payment),
        [
            'payment_status' => 'confirmed',
            'admin_remarks' => 'Payment verified.',
        ],
    );

    $response->assertSessionHasNoErrors();

    $payment->refresh();
    $this->reservation->refresh();

    expect($payment->status)->toBe('confirmed')
        ->and($payment->reviewed_by)->toBe($admin->id)
        ->and($payment->reviewed_at)->not->toBeNull()
        ->and($this->reservation->payment_status)->toBe('partially_paid');
});

test('admin can reject a pending reservation payment', function () {
    Artisan::call('db:seed', [
        '--class' => 'RolesAndPermissionsSeeder',
    ]);

    Storage::fake('local');

    $admin = User::factory()->create();
    $admin->assignRole('admin');

    $proof = UploadedFile::fake()->image('payment-proof.jpg');
    $proofPath = $proof->store('payment-proofs', 'local');

    $payment = ReservationPayment::create([
        'reservation_id' => $this->reservation->id,
        'payment_type' => 'downpayment',
        'amount' => 30000,
        'payment_method' => 'GCash',
        'reference_number' => 'TEST-ADMIN-REJECT-001',
        'proof_path' => $proofPath,
        'status' => 'pending',
        'submitted_at' => now(),
    ]);

    $response = $this->actingAs($admin)->patch(
        route('admin.reservation-payments.status', $payment),
        [
            'payment_status' => 'rejected',
            'admin_remarks' => 'Payment proof is invalid.',
        ],
    );

    $response->assertSessionHasNoErrors();

    $payment->refresh();
    $this->reservation->refresh();

    expect($payment->status)->toBe('rejected')
        ->and($payment->reviewed_by)->toBe($admin->id)
        ->and($payment->reviewed_at)->not->toBeNull()
        ->and($this->reservation->payment_status)->toBe('unpaid');
});

test('admin cannot confirm a payment that exceeds the reservation total', function () {
    Artisan::call('db:seed', [
        '--class' => 'RolesAndPermissionsSeeder',
    ]);

    Storage::fake('local');

    $admin = User::factory()->create();
    $admin->assignRole('admin');

    $proof = UploadedFile::fake()->image('payment-proof.jpg');
    $proofPath = $proof->store('payment-proofs', 'local');

    $payment = ReservationPayment::create([
        'reservation_id' => $this->reservation->id,
        'payment_type' => 'full',
        'amount' => 110000,
        'payment_method' => 'GCash',
        'reference_number' => 'TEST-OVERPAYMENT-001',
        'proof_path' => $proofPath,
        'status' => 'pending',
        'submitted_at' => now(),
    ]);

    $response = $this->actingAs($admin)->patch(
        route('admin.reservation-payments.status', $payment),
        [
            'payment_status' => 'confirmed',
            'admin_remarks' => 'Testing overpayment prevention.',
        ],
    );

    $response->assertSessionHasErrors();

    $payment->refresh();

    expect($payment->status)->toBe('pending')
        ->and($payment->reviewed_by)->toBeNull()
        ->and($payment->reviewed_at)->toBeNull();
});

test('admin can approve a reservation after the required downpayment is confirmed', function () {
    Artisan::call('db:seed', [
        '--class' => 'RolesAndPermissionsSeeder',
    ]);

    $admin = User::factory()->create();
    $admin->assignRole('admin');

    ReservationPayment::create([
        'reservation_id' => $this->reservation->id,
        'payment_type' => 'downpayment',
        'amount' => 30000,
        'payment_method' => 'GCash',
        'reference_number' => 'TEST-APPROVAL-DOWNPAYMENT',
        'status' => 'confirmed',
        'submitted_at' => now(),
        'reviewed_by' => $admin->id,
        'reviewed_at' => now(),
    ]);

    $response = $this->actingAs($admin)->patch(
        route('admin.reservations.status', $this->reservation),
        [
            'status' => 'approved',
        ],
    );

    $response->assertSessionHasNoErrors();

    expect($this->reservation->fresh()->status)->toBe('approved');
});

test('admin cannot approve a reservation without full payment when partial payments are disabled', function () {
    Artisan::call('db:seed', [
        '--class' => 'RolesAndPermissionsSeeder',
    ]);

    $admin = User::factory()->create();
    $admin->assignRole('admin');

    $this->venue->update([
        'allow_partial_payment' => false,
        'downpayment_percentage' => null,
    ]);

    $this->reservation->update([
        'allow_partial_payment' => false,
        'downpayment_percentage' => null,
    ]);

    ReservationPayment::create([
        'reservation_id' => $this->reservation->id,
        'payment_type' => 'downpayment',
        'amount' => 30000,
        'payment_method' => 'GCash',
        'reference_number' => 'TEST-FULL-REQUIRED-001',
        'status' => 'confirmed',
        'submitted_at' => now(),
        'reviewed_by' => $admin->id,
        'reviewed_at' => now(),
    ]);

    $response = $this->actingAs($admin)->patch(
        route('admin.reservations.status', $this->reservation),
        [
            'status' => 'approved',
        ],
    );

    $response->assertSessionHasErrors();

    expect($this->reservation->fresh()->status)->toBe('pending');
});

test('admin cannot approve a reservation when confirmed downpayment is below the required percentage', function () {
    Artisan::call('db:seed', [
        '--class' => 'RolesAndPermissionsSeeder',
    ]);

    $admin = User::factory()->create();
    $admin->assignRole('admin');

    // Required downpayment is 30% of ₱100,000 = ₱30,000.
    // This payment is only ₱20,000.
    ReservationPayment::create([
        'reservation_id' => $this->reservation->id,
        'payment_type' => 'downpayment',
        'amount' => 20000,
        'payment_method' => 'GCash',
        'reference_number' => 'TEST-INSUFFICIENT-DP-001',
        'status' => 'confirmed',
        'submitted_at' => now(),
        'reviewed_by' => $admin->id,
        'reviewed_at' => now(),
    ]);

    $response = $this->actingAs($admin)->patch(
        route('admin.reservations.status', $this->reservation),
        [
            'status' => 'approved',
        ],
    );

    $response->assertSessionHasErrors();

    expect($this->reservation->fresh()->status)->toBe('pending');
});

test('customer cannot submit a balance without a confirmed previous payment', function () {
    Storage::fake('local');

    $response = $this->actingAs($this->user)->post(
        route('reservations.payment-proof', $this->reservation),
        [
            'payment_option' => 'balance',
            'payment_method' => 'GCash',
            'reference_number' => 'TEST-BALANCE-WITHOUT-DP-001',
            'payment_proof' => UploadedFile::fake()->image('proof.jpg'),
        ],
    );

    $response->assertSessionHasErrors();

    expect($this->reservation->payments()->count())->toBe(0);
});

test('admin cannot review a reservation payment that has already been processed', function () {
    Artisan::call('db:seed', [
        '--class' => 'RolesAndPermissionsSeeder',
    ]);

    $admin = User::factory()->create();
    $admin->assignRole('admin');

    $payment = ReservationPayment::create([
        'reservation_id' => $this->reservation->id,
        'payment_type' => 'downpayment',
        'amount' => 30000,
        'payment_method' => 'GCash',
        'reference_number' => 'TEST-DOUBLE-REVIEW-001',
        'status' => 'confirmed',
        'submitted_at' => now(),
        'reviewed_by' => $admin->id,
        'reviewed_at' => now(),
    ]);

    $response = $this->actingAs($admin)->patch(
        route('admin.reservation-payments.status', $payment),
        [
            'payment_status' => 'rejected',
        ],
    );

    $response->assertSessionHasErrors();

    expect($payment->fresh()->status)->toBe('confirmed');
});

test('customer cannot review a reservation payment', function () {
    $payment = ReservationPayment::create([
        'reservation_id' => $this->reservation->id,
        'payment_type' => 'downpayment',
        'amount' => 30000,
        'payment_method' => 'GCash',
        'reference_number' => 'TEST-UNAUTHORIZED-001',
        'status' => 'pending',
        'submitted_at' => now(),
    ]);

    $response = $this->actingAs($this->user)->patch(
        route('admin.reservation-payments.status', $payment),
        [
            'payment_status' => 'confirmed',
        ],
    );

    $response->assertForbidden();

    expect($payment->fresh()->status)->toBe('pending');
});

test('admin cannot confirm a payment when its proof file is missing', function () {
    Artisan::call('db:seed', [
        '--class' => 'RolesAndPermissionsSeeder',
    ]);

    Storage::fake('local');

    $admin = User::factory()->create();
    $admin->assignRole('admin');

    $payment = ReservationPayment::create([
        'reservation_id' => $this->reservation->id,
        'payment_type' => 'downpayment',
        'amount' => 30000,
        'payment_method' => 'GCash',
        'reference_number' => 'TEST-MISSING-PROOF-001',
        'proof_path' => 'payment-proofs/missing-proof.jpg',
        'status' => 'pending',
        'submitted_at' => now(),
    ]);

    $response = $this->actingAs($admin)->patch(
        route('admin.reservation-payments.status', $payment),
        [
            'payment_status' => 'confirmed',
        ],
    );

    $response->assertSessionHasErrors();

    expect($payment->fresh()->status)->toBe('pending')
        ->and($payment->fresh()->reviewed_by)->toBeNull();
});