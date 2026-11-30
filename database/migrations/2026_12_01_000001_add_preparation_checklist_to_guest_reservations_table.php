<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('guest_reservations', function (Blueprint $table) {
            $table->json('preparation_checklist')->nullable()->after('staff_notes');
            $table->timestamp('venue_prepared_at')->nullable()->after('preparation_checklist');
        });
    }

    public function down(): void
    {
        Schema::table('guest_reservations', function (Blueprint $table) {
            $table->dropColumn(['preparation_checklist', 'venue_prepared_at']);
        });
    }
};
