<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('guest_reservations', function (Blueprint $table) {
            $table->boolean('allow_partial_payment')->default(false)->after('total_amount');
            $table->unsignedTinyInteger('downpayment_percentage')->nullable()->after('allow_partial_payment');
        });


        // Copy the venue's current payment policy to bookings that already exist
        DB::statement('
            UPDATE guest_reservations gr
            JOIN venues v ON v.id = gr.venue_id
            SET gr.allow_partial_payment = v.allow_partial_payment,
                gr.downpayment_percentage = v.downpayment_percentage
        ');
    }

    public function down(): void
    {
        Schema::table('guest_reservations', function (Blueprint $table) {
            $table->dropColumn(['allow_partial_payment', 'downpayment_percentage']);
        });
    }
};
