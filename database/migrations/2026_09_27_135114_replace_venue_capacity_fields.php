<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;


return new class extends Migration
{
    public function up(): void
    {
        /*
         * Step 1: Read and validate the existing capacity data
         * BEFORE changing the table structure.
         */
        $venues = DB::table('venues')
            ->select('id', 'capacity_pax')
            ->get();

        $capacityData = [];

        foreach ($venues as $venue) {
            $maximum = (int) $venue->capacity_pax;

            if ($maximum < 1) {
                throw new \RuntimeException(
                    "Venue ID {$venue->id} has an invalid capacity_pax value."
                );
            }

            $capacityData[$venue->id] = [
                'minimum_capacity_pax' => 1,
                'maximum_capacity_pax' => $maximum,
            ];
        }

        /*
         * Step 2: Add the replacement columns.
         */
        Schema::table('venues', function (Blueprint $table) {
            $table->unsignedInteger('minimum_capacity_pax')
                ->nullable()
                ->after('capacity_pax');

            $table->unsignedInteger('maximum_capacity_pax')
                ->nullable()
                ->after('minimum_capacity_pax');
        });

        /*
         * Step 3: Transfer the validated values.
         */
        foreach ($capacityData as $venueId => $capacity) {
            DB::table('venues')
                ->where('id', $venueId)
                ->update($capacity);
        }

        /*
         * Step 4: Remove the old columns only after transferring the data.
         */
        Schema::table('venues', function (Blueprint $table) {
            $table->dropColumn(['capacity_pax', 'capacity_label']);
        });
    }

    public function down(): void
    {
        Schema::table('venues', function (Blueprint $table) {
            $table->unsignedInteger('capacity_pax')->nullable();
            $table->string('capacity_label')->nullable();
        });

        DB::table('venues')->update([
            'capacity_pax' => DB::raw('maximum_capacity_pax'),
            'capacity_label' => DB::raw(
                "CONCAT(minimum_capacity_pax, '-', maximum_capacity_pax, ' pax')"
            ),
        ]);

        Schema::table('venues', function (Blueprint $table) {
            $table->dropColumn([
                'minimum_capacity_pax',
                'maximum_capacity_pax',
            ]);
        });
    }
};