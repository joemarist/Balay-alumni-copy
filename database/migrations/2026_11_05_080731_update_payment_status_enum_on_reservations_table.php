
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement("
            ALTER TABLE reservations
            MODIFY payment_status
            ENUM('unpaid', 'pending', 'partially_paid', 'confirmed', 'rejected')
            NOT NULL DEFAULT 'unpaid'
        ");
    }

    public function down(): void
    {
        DB::statement("
            UPDATE reservations
            SET payment_status = 'pending'
            WHERE payment_status = 'partially_paid'
        ");

        DB::statement("
            ALTER TABLE reservations
            MODIFY payment_status
            ENUM('unpaid', 'pending', 'confirmed', 'rejected')
            NOT NULL DEFAULT 'unpaid'
        ");
    }
};
