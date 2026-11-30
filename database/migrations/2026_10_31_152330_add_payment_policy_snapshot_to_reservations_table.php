<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('reservations', function (Blueprint $table) {
            $table->boolean('allow_partial_payment')
                ->default(false)
                ->after('total_amount');

            $table->unsignedTinyInteger('downpayment_percentage')
                ->nullable()
                ->after('allow_partial_payment');
        });
    }

    public function down(): void
    {
        Schema::table('reservations', function (Blueprint $table) {
            $table->dropColumn([
                'allow_partial_payment',
                'downpayment_percentage',
            ]);
        });
    }
};