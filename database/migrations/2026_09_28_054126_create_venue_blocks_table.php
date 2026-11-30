<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('venue_blocks', function (Blueprint $table) {
            $table->id();

            $table->foreignId('venue_id')
                ->constrained('venues')
                ->cascadeOnDelete();

            $table->date('block_date');

            $table->string('reason')->nullable();

            $table->timestamps();

            $table->unique(['venue_id', 'block_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('venue_blocks');
    }
};