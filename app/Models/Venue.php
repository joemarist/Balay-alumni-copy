<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Venue extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'description',
        'category',
        'minimum_capacity_pax',
        'maximum_capacity_pax',
        'rate',
        'minimum_booking_hours',
        'extension_rate_per_hour',
        'rate_duration',
        'inclusions',
        'note',
        'image',
        'available',
        'allow_partial_payment',
        'downpayment_percentage',
    ];

    protected function casts(): array
    {
        return [
            'minimum_capacity_pax' => 'integer',
            'maximum_capacity_pax' => 'integer',
            'rate' => 'decimal:2',
            'minimum_booking_hours' => 'integer',
            'extension_rate_per_hour' => 'decimal:2',
            'inclusions' => 'array',
            'available' => 'boolean',
            'allow_partial_payment' => 'boolean',
            'downpayment_percentage' => 'integer',
        ];
    }

    // Old member reservations, kept so other pages do not break
    public function reservations()
    {
        return $this->hasMany(Reservation::class);
    }

    public function guestReservations(): HasMany
    {
        return $this->hasMany(GuestReservation::class);
    }

    public function eventPackages()
    {
        return $this->belongsToMany(EventPackage::class)
            ->withPivot('extension_rate_per_hour')
            ->withTimestamps();
    }

    public function blocks(): HasMany
    {
        return $this->hasMany(VenueBlock::class);
    }
}
