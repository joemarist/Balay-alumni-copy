<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('guest_reservations', function (Blueprint $table) {
            $table->id();
            $table->string('reference_code')->unique();
            $table->string('access_token')->unique();


            // Guest contact details
            $table->string('guest_name');
            $table->string('guest_email');
            $table->string('guest_phone', 30);
            $table->string('affiliation')->nullable();


            // What the guest booked
            $table->foreignId('venue_id')->constrained()->restrictOnDelete();
            $table->foreignId('event_package_id')->nullable()->constrained()->nullOnDelete();
            $table->string('event_type');
            $table->unsignedInteger('guest_count');
            $table->date('event_date');
            $table->time('start_time');
            $table->time('end_time');
            $table->decimal('duration_hours', 5, 2);
            $table->decimal('extension_hours', 5, 2)->default(0);
            $table->json('selected_addons')->nullable();


            // Payment and status
            $table->string('payment_method');
            $table->text('special_requests')->nullable();
            $table->decimal('total_amount', 12, 2);
            $table->string('status')->default('Pending');
            $table->timestamps();

            $table->index(['venue_id', 'event_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('guest_reservations');
    }
};
