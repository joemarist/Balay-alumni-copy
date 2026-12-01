<?php

namespace App\Support;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

class AdminAudit
{
    /**
     * Record a meaningful action performed by an administrator.
     * Staff and guest activity is intentionally excluded from this admin audit trail.
     */
    public static function record(
        Request $request,
        string $page,
        string $action,
        ?Model $subject = null,
        array $old = [],
        array $attributes = [],
        string $event = 'updated',
        array $details = [],
    ): void {
        $user = $request->user();

        if (! $user || ! $user->hasAnyRole(['admin', 'superadmin'])) {
            return;
        }

        $subjectLabel = match (true) {
            $subject instanceof \App\Models\Venue => $subject->name,
            $subject instanceof \App\Models\EventPackage => $subject->name,
            $subject instanceof \App\Models\GuestReservation => 'Reservation ' . $subject->reference_code,
            $subject instanceof \App\Models\GuestReservationPayment => 'Payment #' . $subject->getKey(),
            $subject instanceof \App\Models\VenueBlock => 'Blocked date ' . $subject->block_date?->format('Y-m-d'),
            $subject !== null => class_basename($subject) . ' #' . $subject->getKey(),
            default => $action,
        };

        $logger = activity('admin-audit')
            ->causedBy($user)
            ->withProperties([
                'page' => $page,
                'action' => $action,
                'subject_label' => $subjectLabel,
                'old' => $old,
                'attributes' => $attributes,
                'details' => $details,
            ])
            ->event($event);

        if ($subject) {
            $logger->performedOn($subject);
        }

        $logger->log($action);
    }
}
