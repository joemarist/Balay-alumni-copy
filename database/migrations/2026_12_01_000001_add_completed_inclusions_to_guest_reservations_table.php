<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('guest_reservations', function (Blueprint $table) {
            $table->json('completed_inclusions')->nullable()->after('special_requests');
        });
    }

    public function down(): void
    {
        Schema::table('guest_reservations', function (Blueprint $table) {
            $table->dropColumn('completed_inclusions');
        });
    }
};
