<?php

namespace App\Http\Controllers;

use App\Models\EventPackage;
use App\Models\User;
use App\Models\Venue;
use App\Support\AdminAudit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class EventPackageController extends Controller
{
    private function auditSnapshot(EventPackage $package): array
    {
        $package->loadMissing('venues');

        return [
            'name' => $package->name,
            'type' => $package->type,
            'description' => $package->description,
            'price' => $package->price,
            'included_duration_hours' => $package->included_duration_hours,
            'features' => $package->features ?? [],
            'addons' => $package->addons ?? [],
            'popular' => (bool) $package->popular,
            'available' => (bool) $package->available,
            'venues' => $package->venues
                ->map(fn (Venue $venue) => [
                    'name' => $venue->name,
                    'extension_rate_per_hour' => $venue->pivot->extension_rate_per_hour,
                ])
                ->sortBy('name')
                ->values()
                ->all(),
        ];
    }

    private function authorizeAdmin(): void
    {
        $user = Auth::user();

        abort_unless(
            $user instanceof User &&
            $user->hasAnyRole(['admin', 'superadmin']),
            403,
        );
    }

    public function index(): Response
    {
        $packages = EventPackage::query()
            ->where('available', true)
            ->with('venues')
            ->orderByDesc('popular')
            ->orderBy('price')
            ->get();

        return Inertia::render('event-packages', [
            'packages' => $packages,
        ]);
    }

    public function adminIndex(): Response
    {
        $this->authorizeAdmin();

        return Inertia::render('AdminPackages', [
            'packages' => EventPackage::with('venues')
                ->orderBy('type')
                ->orderBy('price')
                ->get(),

            'venues' => Venue::query()
                ->where('available', true)
                ->orderBy('name')
                ->get(),
        ]);
    }

    public function store(Request $request): RedirectResponse
{
    $this->authorizeAdmin();

    $validated = $request->validate([
        'name' => ['required', 'string', 'max:255'],

        'type' => [
            'required',
            'in:Basic,Standard,Premium',
        ],

        'description' => [
            'nullable',
            'string',
        ],

        'price' => [
        'required',
        'numeric',
        'min:1',
        ],

        'included_duration_hours' => [
            'required',
            'integer',
            'min:1',
        ],

        'features' => [
            'nullable',
            'array',
        ],

        'features.*' => [
            'string',
            'max:255',
        ],

        'addons' => [
            'nullable',
            'array',
        ],

        'addons.*.name' => [
            'required',
            'string',
            'max:255',
        ],

        'addons.*.price' => [
            'required',
            'numeric',
            'min:0',
        ],

        'venue_ids' => [
            'required',
            'array',
            'min:1',
        ],

        'venue_ids.*' => [
            'integer',
            'exists:venues,id',
        ],

        'venue_extension_rates' => [
            'nullable',
            'array',
        ],

        'venue_extension_rates.*' => [
            'numeric',
            'min:1',
        ],

        'popular' => [
            'sometimes',
            'boolean',
        ],

        'available' => [
            'sometimes',
            'boolean',
        ],
    ]);

    $package = EventPackage::create([
        'name' => $validated['name'],
        'type' => $validated['type'],
        'description' => $validated['description'] ?? null,
        'price' => $validated['price'],
        'included_duration_hours' =>
            $validated['included_duration_hours'],
        'features' => $validated['features'] ?? [],
        'addons' => $validated['addons'] ?? [],
        'popular' => $validated['popular'] ?? false,
        'available' => $validated['available'] ?? true,
    ]);

    $venueSync = [];

    foreach ($validated['venue_ids'] as $venueId) {
        $venueSync[$venueId] = [
            'extension_rate_per_hour' =>
                $validated['venue_extension_rates'][$venueId] ?? 0,
        ];
    }

    $package->venues()->sync($venueSync);

    AdminAudit::record(
        $request,
        'Event Packages',
        'Event package created',
        $package,
        [],
        $this->auditSnapshot($package),
        'created',
    );

    return back()->with(
        'success',
        'Event package added successfully.',
    );
}

public function update(
    Request $request,
    EventPackage $eventPackage,
): RedirectResponse {
    $this->authorizeAdmin();

    $validated = $request->validate([
        'name' => ['required', 'string', 'max:255'],

        'type' => [
            'required',
            'in:Basic,Standard,Premium',
        ],

        'description' => [
            'nullable',
            'string',
        ],

        'price' => [
        'required',
        'numeric',
        'min:1',
        ],

        'included_duration_hours' => [
            'required',
            'integer',
            'min:1',
        ],

        'features' => [
            'nullable',
            'array',
        ],

        'features.*' => [
            'string',
            'max:255',
        ],

        'addons' => [
            'nullable',
            'array',
        ],

        'addons.*.name' => [
            'required',
            'string',
            'max:255',
        ],

        'addons.*.price' => [
            'required',
            'numeric',
            'min:0',
        ],

        'venue_ids' => [
            'required',
            'array',
            'min:1',
        ],

        'venue_ids.*' => [
            'integer',
            'exists:venues,id',
        ],

        'venue_extension_rates' => [
            'nullable',
            'array',
        ],

        'venue_extension_rates.*' => [
            'numeric',
            'min:1',
        ],

        'popular' => [
            'sometimes',
            'boolean',
        ],

        'available' => [
            'sometimes',
            'boolean',
        ],
    ]);

    $oldSnapshot = $this->auditSnapshot($eventPackage);

    $eventPackage->update([
        'name' => $validated['name'],
        'type' => $validated['type'],
        'description' => $validated['description'] ?? null,
        'price' => $validated['price'],
        'included_duration_hours' =>
            $validated['included_duration_hours'],
        'features' => $validated['features'] ?? [],
        'addons' => $validated['addons'] ?? [],
        'popular' => $validated['popular'] ?? false,
        'available' => $validated['available'] ?? true,
    ]);

    $venueSync = [];

    foreach ($validated['venue_ids'] as $venueId) {
        $venueSync[$venueId] = [
            'extension_rate_per_hour' =>
                $validated['venue_extension_rates'][$venueId] ?? 0,
        ];
    }

    $eventPackage->venues()->sync($venueSync);

    AdminAudit::record(
        $request,
        'Event Packages',
        'Event package updated',
        $eventPackage,
        $oldSnapshot,
        $this->auditSnapshot($eventPackage),
        'updated',
    );

    return back()->with(
        'success',
        'Event package updated successfully.',
    );
}

public function destroy(
    Request $request,
    EventPackage $eventPackage,
): RedirectResponse {
    $this->authorizeAdmin();

    AdminAudit::record(
        $request,
        'Event Packages',
        'Event package deleted',
        $eventPackage,
        $this->auditSnapshot($eventPackage),
        [],
        'deleted',
    );

    $eventPackage->delete();

    return back()->with(
        'success',
        'Event package deleted successfully.',
    );
}

public function toggleAvailability(
    Request $request,
    EventPackage $eventPackage,
): RedirectResponse {
    $this->authorizeAdmin();

    $oldAvailability = (bool) $eventPackage->available;
    $eventPackage->update([
        'available' => ! $eventPackage->available,
    ]);

    AdminAudit::record(
        $request,
        'Event Packages',
        $eventPackage->available ? 'Event package made available' : 'Event package made unavailable',
        $eventPackage,
        ['available' => $oldAvailability],
        ['available' => (bool) $eventPackage->available],
        'updated',
    );

    return back()->with(
        'success',
        'Package availability updated.',
    );
}
}
