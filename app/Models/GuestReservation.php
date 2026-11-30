<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class GuestReservation extends Model
{
    protected $fillable = [
        'reference_code',
        'access_token',
        'guest_name',
        'guest_email',
        'guest_phone',
        'affiliation',
        'venue_id',
        'event_package_id',
        'event_type',
        'guest_count',
        'event_date',
        'start_time',
        'end_time',
        'duration_hours',
        'extension_hours',
        'selected_addons',
        'payment_method',
        'special_requests',
        'staff_notes',
        'preparation_checklist',
        'venue_prepared_at',
        'total_amount',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'event_date' => 'date',
            'selected_addons' => 'array',
            'preparation_checklist' => 'array',
            'venue_prepared_at' => 'datetime',
            'duration_hours' => 'float',
            'extension_hours' => 'float',
            'total_amount' => 'float',
        ];
    }


    public function venue(): BelongsTo
    {
        return $this->belongsTo(Venue::class);
    }

    public function eventPackage(): BelongsTo
    {
        return $this->belongsTo(EventPackage::class);
    }


    public static function generateReferenceCode(): string
    {
        do {
            $code = 'RSV-' . strtoupper(Str::random(8));
        } while (static::where('reference_code', $code)->exists());

        return $code;
    }

    public static function generateAccessToken(): string
    {
        do {
            $token = 'gst_res_' . Str::random(32);
        } while (static::where('access_token', $token)->exists());

        return $token;
    }
}
