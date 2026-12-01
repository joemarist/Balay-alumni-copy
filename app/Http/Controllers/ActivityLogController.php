<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Venue;
use App\Models\EventPackage;
use App\Models\GuestReservation;
use App\Models\GuestReservationPayment;
use App\Models\VenueBlock;
use Illuminate\Http\Request;
use Carbon\Carbon;
use Inertia\Inertia;
use Spatie\Activitylog\Models\Activity;

class ActivityLogController extends Controller
{
    private function baseQuery(Request $request)
    {
        $request->validate([
            'search' => ['nullable', 'string', 'max:150'],
            'event' => ['nullable', 'in:created,updated,deleted,other'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
        ]);

        $query = Activity::query()
            ->where('log_name', 'admin-audit')
            ->with(['causer', 'subject']);

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($builder) use ($search) {
                $builder->where('description', 'like', "%{$search}%")
                    ->orWhere('event', 'like', "%{$search}%")
                    ->orWhereHasMorph('causer', [User::class], function ($causerQuery) use ($search) {
                        $causerQuery->where('name', 'like', "%{$search}%");
                    })
                    ->orWhereHasMorph('subject', [EventPackage::class], function ($subjectQuery) use ($search) {
                        $subjectQuery->where('name', 'like', "%{$search}%");
                    });
            });
        }

        if ($event = $request->query('event')) {
            if ($event === 'other') {
                $query->whereNotIn('event', ['created', 'updated', 'deleted']);
            } else {
                $query->where('event', $event);
            }
        }

        if ($from = $request->query('from')) {
            $query->where('created_at', '>=', Carbon::parse($from, 'Asia/Manila')->startOfDay()->utc());
        }

        if ($to = $request->query('to')) {
            $query->where('created_at', '<=', Carbon::parse($to, 'Asia/Manila')->endOfDay()->utc());
        }

        return $query;
    }

    public function index(Request $request)
    {
        abort_unless($request->user()?->hasAnyRole(['admin', 'superadmin']), 403);

        $filters = $request->only(['search', 'event', 'from', 'to']);
        $perPage = (int) $request->query('per_page', 20);
        $perPage = in_array($perPage, [20, 50, 100], true) ? $perPage : 20;

        $logs = $this->baseQuery($request)
            ->latest()
            ->paginate($perPage)
            ->withQueryString();

        $logs->through(function (Activity $log) {
            $causer = $log->causer;
            $subject = $log->subject;
            $properties = $log->properties?->toArray() ?? [];

            $causerName = $causer?->name ?? 'System';
            $causerRole = $causer instanceof User
                ? $causer->getRoleNames()->first() ?? 'system'
                : 'system';

            $subjectName = match (true) {
                $subject instanceof User => $subject->name,
                $subject instanceof Venue => $subject->name,
                $subject instanceof EventPackage => $subject->name,
                $subject instanceof GuestReservation => 'Reservation ' . $subject->reference_code,
                $subject instanceof GuestReservationPayment => 'Payment #' . $subject->getKey(),
                $subject instanceof VenueBlock => 'Blocked date ' . $subject->block_date?->format('Y-m-d'),
                $subject !== null => class_basename($subject) . ' #' . $subject->getKey(),
                default => data_get($properties, 'subject_label', 'System'),
            };

            $level = match ($log->event) {
                'deleted' => 'danger',
                'created' => 'success',
                'updated' => 'warning',
                default => 'info',
            };

            $attributeChanges = $log->attribute_changes ?? [];
            $action = data_get($properties, 'action') ?? match (true) {
                $subject instanceof \App\Models\Reservation && $log->event === 'created' => 'Reservation Created',
                $subject instanceof \App\Models\Reservation && $log->event === 'updated' && data_get($attributeChanges, 'attributes.status') === 'approved' => 'Reservation Approved',
                $subject instanceof \App\Models\Reservation && $log->event === 'updated' && data_get($attributeChanges, 'attributes.status') === 'rejected' => 'Reservation Rejected',
                $subject instanceof \App\Models\Reservation && $log->event === 'updated' && data_get($attributeChanges, 'attributes.status') === 'cancelled' => 'Reservation Cancelled',
                $subject instanceof \App\Models\Reservation && $log->event === 'updated' => 'Reservation Updated',
                $subject instanceof \App\Models\Reservation && $log->event === 'deleted' => 'Reservation Deleted',
                default => ucfirst($log->event ?? $log->description),
            };

            return [
                'id' => (string) $log->id,
                'timestamp' => $log->created_at?->timezone('Asia/Manila')->format('Y-m-d h:i:s A'),
                'causer' => $causerName,
                'causerRole' => $causerRole,
                'subject' => $subjectName,
                'action' => $action,
                'description' => data_get($properties, 'page')
                    ? data_get($properties, 'page') . ' · ' . $log->description
                    : $log->description,
                'event' => $log->event ?? 'other',
                'level' => $level,
                'properties' => $log->properties?->toJson() ?? '{}',
            ];
        });

        $todayStart = now('Asia/Manila')->startOfDay()->utc();
        $todayEnd = now('Asia/Manila')->endOfDay()->utc();
        $todayCount = Activity::query()
            ->where('log_name', 'admin-audit')
            ->whereBetween('created_at', [$todayStart, $todayEnd])
            ->count();

        return Inertia::render('activity-logs', [
            'logs' => $logs,
            'filters' => [
                'search' => (string) ($filters['search'] ?? ''),
                'event' => (string) ($filters['event'] ?? ''),
                'from' => (string) ($filters['from'] ?? ''),
                'to' => (string) ($filters['to'] ?? ''),
                'per_page' => $perPage,
            ],
            'todayCount' => $todayCount,
        ]);
    }

    public function export(Request $request)
    {
        abort_unless($request->user()?->hasAnyRole(['admin', 'superadmin']), 403);

        $logs = $this->baseQuery($request)->latest()->get();

        return response()->streamDownload(function () use ($logs) {
            $output = fopen('php://output', 'w');
            fputcsv($output, ['ID', 'Timestamp (PHT)', 'Administrator', 'Role', 'Action', 'Module / Description', 'Affected Record', 'Event', 'Properties']);

            foreach ($logs as $log) {
                $causer = $log->causer;
                $subject = $log->subject;
                $properties = $log->properties?->toArray() ?? [];
                $subjectLabel = data_get($properties, 'subject_label');

                if ($subject instanceof User || $subject instanceof Venue || $subject instanceof EventPackage) {
                    $subjectLabel = $subject->name;
                } elseif ($subject instanceof GuestReservation) {
                    $subjectLabel = 'Reservation ' . $subject->reference_code;
                } elseif ($subject instanceof GuestReservationPayment) {
                    $subjectLabel = 'Payment #' . $subject->getKey();
                } elseif ($subject instanceof VenueBlock) {
                    $subjectLabel = 'Blocked date ' . $subject->block_date?->format('Y-m-d');
                } elseif ($subject !== null) {
                    $subjectLabel = class_basename($subject) . ' #' . $subject->getKey();
                }

                fputcsv($output, [
                    $log->id,
                    $log->created_at?->timezone('Asia/Manila')->format('Y-m-d h:i:s A'),
                    $causer?->name ?? 'System',
                    $causer instanceof User ? ($causer->getRoleNames()->first() ?? 'system') : 'system',
                    data_get($properties, 'action') ?? ucfirst($log->event ?? 'activity'),
                    (data_get($properties, 'page') ? data_get($properties, 'page') . ' · ' : '') . $log->description,
                    $subjectLabel ?? 'System',
                    $log->event ?? 'other',
                    json_encode($properties, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                ]);
            }

            fclose($output);
        }, 'activity-logs-' . now('Asia/Manila')->format('Y-m-d-His') . '.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }
}
