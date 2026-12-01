<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('guest_reservations', function (Blueprint $table) {
            $table->json('checklist_items')->nullable()->after('selected_addons');
        });
    }

    public function down(): void
    {
        Schema::table('guest_reservations', function (Blueprint $table) {
            $table->dropColumn('checklist_items');
        });
    }
};
