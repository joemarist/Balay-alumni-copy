<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('guest_reservation_payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('guest_reservation_id')->constrained()->cascadeOnDelete();


            // What the guest submitted
            $table->string('payment_type');
            $table->string('payment_method');
            $table->string('reference_number');
            $table->decimal('amount', 12, 2);
            $table->string('proof_path')->nullable();
            $table->text('remarks')->nullable();
            $table->timestamp('submitted_at')->nullable();


            // Staff decision on the payment
            $table->string('status')->default('Pending');
            $table->text('admin_remarks')->nullable();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();

            $table->timestamps();

            $table->index(['guest_reservation_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('guest_reservation_payments');
    }
};
