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

        $logger = activity('admin-audit')
            ->causedBy($user)
            ->withProperties([
                'page' => $page,
                'action' => $action,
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
