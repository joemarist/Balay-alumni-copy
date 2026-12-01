<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class GuestReservation extends Model
{
    // Token looks like gst-res-K7M2P, letters that look like numbers are left out on purpose
    private const TOKEN_PREFIX = 'gst-res-';
    private const TOKEN_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    private const TOKEN_LENGTH = 5;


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
        'checklist_items',
        'payment_method',
        'special_requests',
        'completed_inclusions',
        'staff_notes',
        'total_amount',
        'allow_partial_payment',
        'downpayment_percentage',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'event_date' => 'date',
            'selected_addons' => 'array',
            'checklist_items' => 'array',
            'completed_inclusions' => 'array',
            'duration_hours' => 'float',
            'extension_hours' => 'float',
            'total_amount' => 'float',
            'allow_partial_payment' => 'boolean',
            'downpayment_percentage' => 'integer',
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

    public function payments(): HasMany
    {
        return $this->hasMany(GuestReservationPayment::class);
    }


    public function venueReady(): bool
    {
        $items = $this->checklist_items;

        if (! is_array($items)) {
            // Backward compatibility for older bookings without a checklist snapshot.
            $inclusions = $this->venue?->inclusions ?? [];
            if (is_string($inclusions)) {
                $inclusions = json_decode($inclusions, true) ?? [];
            }

            $items = collect(is_array($inclusions) ? $inclusions : [])
                ->map(fn ($text, $index) => ['key' => 'venue:' . $index, 'text' => $text])
                ->all();
        }

        if ($items === []) {
            return false;
        }

        $completed = $this->completed_inclusions ?? [];

        foreach ($items as $item) {
            if (
                ! in_array(data_get($item, 'key'), $completed, true)
                && ! in_array(data_get($item, 'text'), $completed, true)
            ) {
                return false;
            }
        }

        return true;
    }

    // Total price in cents
    public function totalCents(): int
    {
        return (int) round($this->total_amount * 100);
    }

    // Sum of confirmed payments in cents
    public function confirmedCents(): int
    {
        $confirmed = (float) $this->payments()
            ->where('status', GuestReservationPayment::STATUS_CONFIRMED)
            ->sum('amount');

        return (int) round($confirmed * 100);
    }

    // Downpayment only counts when the venue allows it with a sensible percentage
    public function hasValidPartialPolicy(): bool
    {
        $percentage = $this->downpayment_percentage;

        return $this->allow_partial_payment
            && $percentage !== null
            && $percentage >= 1
            && $percentage <= 99;
    }

    // Amount that must be confirmed before the reservation can be approved
    public function requiredCents(): int
    {
        if ($this->hasValidPartialPolicy()) {
            return (int) round($this->totalCents() * $this->downpayment_percentage / 100);
        }

        return $this->totalCents();
    }


    public static function generateReferenceCode(): string
    {
        do {
            $code = 'RSV-' . strtoupper(Str::random(8));
        } while (static::where('reference_code', $code)->exists());

        return $code;
    }

    // Prefix plus 5 random characters, picked with a secure random generator
    public static function generateAccessToken(): string
    {
        $alphabet = self::TOKEN_ALPHABET;
        $lastIndex = strlen($alphabet) - 1;

        do {
            $suffix = '';

            for ($i = 0; $i < self::TOKEN_LENGTH; $i++) {
                $suffix .= $alphabet[random_int(0, $lastIndex)];
            }

            $token = self::TOKEN_PREFIX . $suffix;
        } while (static::where('access_token', $token)->exists());

        return $token;
    }

    // Letters after the prefix are stored in capitals, so a lowercase entry still matches
    public static function normalizeAccessToken(string $input): string
    {
        $input = trim($input);

        if (stripos($input, self::TOKEN_PREFIX) === 0) {
            return self::TOKEN_PREFIX . strtoupper(substr($input, strlen(self::TOKEN_PREFIX)));
        }

        return $input;
    }
}
