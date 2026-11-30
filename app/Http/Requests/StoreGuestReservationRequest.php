<?php

namespace App\Http\Requests;

use Carbon\Carbon;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreGuestReservationRequest extends FormRequest
{
    private const EVENT_TYPES = [
        'Reunion / Alumni Event',
        'Wedding',
        'Birthday Party',
        'Corporate Event',
        'Conference / Seminar',
        'Other',
    ];

    private const PAYMENT_METHODS = ['GCash', 'Bank Transfer', 'Cash at Venue'];


    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'guest_name' => ['required', 'string', 'max:120'],
            'guest_email' => ['required', 'email', 'max:160'],
            'guest_phone' => ['required', 'string', 'regex:/^09\d{9}$/'],
            'affiliation' => ['nullable', 'string', 'max:120'],

            'venue_id' => ['required', 'integer', 'exists:venues,id'],
            'event_package_id' => ['nullable', 'integer', 'exists:event_packages,id'],
            'event_type' => ['required', Rule::in(self::EVENT_TYPES)],
            'guest_count' => ['required', 'integer', 'min:1'],

            'event_date' => ['required', 'date', 'after_or_equal:today'],
            'start_time' => ['required', Rule::in($this->timeSlots())],
            'end_time' => ['required', Rule::in($this->timeSlots())],

            'selected_addon_names' => ['nullable', 'array'],
            'selected_addon_names.*' => ['string', 'max:120'],
            'extension_hours' => ['nullable', 'integer', 'min:0', 'max:12'],

            'payment_method' => ['required', Rule::in(self::PAYMENT_METHODS)],
            'special_requests' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return [
            'guest_phone.regex' => 'Number must start with 09 and have 11 digits, like 09171234567.',
        ];
    }


    // Same slots as the dropdown: 8:00 AM to 10:00 PM
    private function timeSlots(): array
    {
        return collect(range(8, 22))
            ->map(fn (int $hour) => Carbon::createFromTime($hour)->format('g:i A'))
            ->all();
    }
}
