<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreGuestPaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'access_token' => ['required', 'string', 'max:100'],
            'payment_option' => ['required', Rule::in(['full', 'downpayment', 'balance'])],

            // Cash at Venue is recorded by staff, so guests only upload for online methods
            'payment_method' => ['required', Rule::in(['GCash', 'Bank Transfer'])],
            'reference_number' => ['required', 'string', 'max:100'],
            'remarks' => ['nullable', 'string', 'max:500'],
            'proof' => ['required', 'file', 'mimes:jpg,jpeg,png,webp,pdf', 'max:10240'],
        ];
    }
}
