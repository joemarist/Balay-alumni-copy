<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

// Same rules as the guest booking, plus an optional payment recorded by the admin
class AdminQuickAddReservationRequest extends StoreGuestReservationRequest
{
    private const ADMIN_PAYMENT_METHODS = ['Cash', 'GCash', 'Bank Transfer'];


    public function authorize(): bool
    {
        return (bool) $this->user()?->hasAnyRole(['admin', 'superadmin']);
    }

    public function rules(): array
    {
        return [
            ...parent::rules(),

            'pay_amount' => ['nullable', 'numeric', 'gt:0'],
            'pay_method' => ['nullable', 'required_with:pay_amount', Rule::in(self::ADMIN_PAYMENT_METHODS)],
            'pay_reference' => ['nullable', 'string', 'max:100'],
            'pay_remarks' => ['nullable', 'string', 'max:500'],
        ];
    }
}
