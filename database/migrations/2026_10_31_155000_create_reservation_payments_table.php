<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reservation_payments', function (Blueprint $table) {
            $table->id();

            $table->foreignId('reservation_id')
                ->constrained()
                ->cascadeOnDelete();

            $table->foreignId('reviewed_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->string('payment_type', 30);
            $table->decimal('amount', 10, 2);
            $table->string('payment_method');
            $table->string('reference_number')->nullable();
            $table->string('proof_path')->nullable();
            $table->string('status', 20)->default('pending');
            $table->text('admin_remarks')->nullable();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('reviewed_at')->nullable();

            $table->timestamps();

            $table->index(['reservation_id', 'status']);
        });

        // Preserve historical reservation payment submissions.
        $legacyPayments = DB::table('reservations')
            ->whereNotNull('payment_amount')
            ->orderBy('id')
            ->get();

        foreach ($legacyPayments as $reservation) {
            DB::table('reservation_payments')->insert([
                'reservation_id' => $reservation->id,
                'reviewed_by' => null,
                'payment_type' => 'legacy',
                'amount' => $reservation->payment_amount,
                'payment_method' => $reservation->payment_method,
                'reference_number' => $reservation->payment_reference,
                'proof_path' => $reservation->payment_proof,
                'status' => $reservation->payment_status,
                'admin_remarks' => $reservation->payment_remarks,
                'submitted_at' => $reservation->payment_submitted_at,
                'reviewed_at' => null,
                'created_at' => $reservation->created_at,
                'updated_at' => $reservation->updated_at,
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('reservation_payments');
    }
};