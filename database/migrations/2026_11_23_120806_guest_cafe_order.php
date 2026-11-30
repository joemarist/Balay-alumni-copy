<?php
//
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
    $table->foreignId('user_id')->nullable()->change();

    if (!Schema::hasColumn('orders', 'guest_name')) {
        $table->string('guest_name')->nullable()->after('user_id');
    }

    if (!Schema::hasColumn('orders', 'guest_phone')) {
        $table->string('guest_phone', 30)->nullable()->after('guest_name');
    }
});
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn(['guest_name', 'guest_phone']);
        });
    }
};