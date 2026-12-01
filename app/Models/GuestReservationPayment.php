<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GuestReservationPayment extends Model
{
    public const STATUS_PENDING = 'Pending';
    public const STATUS_CONFIRMED = 'Confirmed';
    public const STATUS_REJECTED = 'Rejected';


    protected $fillable = [
        'guest_reservation_id',
        'payment_type',
        'payment_method',
        'reference_number',
        'amount',
        'proof_path',
        'remarks',
        'submitted_at',
        'status',
        'admin_remarks',
        'reviewed_by',
        'reviewed_at',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'float',
            'submitted_at' => 'datetime',
            'reviewed_at' => 'datetime',
        ];
    }


    public function reservation(): BelongsTo
    {
        return $this->belongsTo(GuestReservation::class, 'guest_reservation_id');
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }
}
