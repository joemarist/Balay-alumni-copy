<?php

namespace App\Http\Resources;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// Field names match the GuestReservation type used by the React page
class GuestReservationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'referenceCode' => $this->reference_code,
            'accessToken' => $this->access_token,

            'guestName' => $this->guest_name,
            'guestEmail' => $this->guest_email,
            'guestPhone' => $this->guest_phone,
            'affiliation' => $this->affiliation,

            'venueId' => $this->venue_id,
            'venueName' => $this->venue->name,
            'packageId' => $this->event_package_id,
            'packageName' => $this->eventPackage?->name,

            'eventType' => $this->event_type,
            'guestCount' => $this->guest_count,
            'eventDate' => $this->event_date->format('Y-m-d'),
            'startTime' => Carbon::parse($this->start_time)->format('g:i A'),
            'endTime' => Carbon::parse($this->end_time)->format('g:i A'),
            'durationHours' => $this->duration_hours,
            'extensionHours' => $this->extension_hours,
            'selectedAddons' => $this->selected_addons ?? [],

            'paymentMethod' => $this->payment_method,
            'specialRequests' => $this->special_requests ?? '',
            'venuePrepared' => $this->venue_prepared_at !== null,
            'totalAmount' => $this->total_amount,
            'status' => $this->status,
            'allowPartialPayment' => (bool) $this->allow_partial_payment,
            'downpaymentPercentage' => $this->downpayment_percentage,

            'payments' => $this->payments->map(fn ($payment) => [
                'id' => $payment->id,
                'paymentType' => $payment->payment_type,
                'paymentMethod' => $payment->payment_method,
                'referenceNumber' => $payment->reference_number,
                'amount' => $payment->amount,
                'proofFileName' => $payment->proof_path ? basename($payment->proof_path) : '',
                'remarks' => $payment->remarks ?? '',
                'adminRemarks' => $payment->admin_remarks ?? '',
                'status' => $payment->status,
                'createdAt' => ($payment->submitted_at ?? $payment->created_at)->toIso8601String(),
            ])->values()->all(),

            'createdAt' => $this->created_at->toIso8601String(),
        ];
    }
}
