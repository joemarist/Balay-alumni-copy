<?php

namespace App\Http\Controllers;

use App\Models\EventPackage;
use App\Models\User;
use App\Models\Venue;
use App\Support\AdminAudit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Throwable;
use Inertia\Inertia;
use Inertia\Response;

class VenueController extends Controller
{
    private function authorizeAdmin(): void
    {
        $user = Auth::user();

        abort_unless(
            $user instanceof User &&
            $user->hasAnyRole(['admin', 'superadmin']),
            403,
        );
    }

    private function imageUrl(Venue $venue): ?string
    {
        $image = $venue->image;

        if (! $image) {
            return null;
        }

        // Preserve seeded/legacy images that already live in the public folder.
        if (
            str_starts_with($image, '/') ||
            str_starts_with($image, 'http://') ||
            str_starts_with($image, 'https://')
        ) {
            return $image;
        }

        // Uploaded files are served through our own route. This avoids broken
        // APP_URL, URL-prefix, and public/storage symlink configurations.
        return Storage::disk('public')->exists($image)
            ? route('venues.image', ['venue' => $venue->getKey()], false)
            : null;
    }

    /**
     * Stream a venue's uploaded photo directly from Laravel's public disk.
     */
    public function image(Venue $venue)
    {
        $image = $venue->image;

        // Only serve uploaded storage paths here; legacy public URLs are served directly.
        abort_if(
            ! $image ||
            str_starts_with($image, '/') ||
            str_starts_with($image, 'http://') ||
            str_starts_with($image, 'https://') ||
            ! Storage::disk('public')->exists($image),
            404,
        );

        return Storage::disk('public')->response($image);
    }

    public function welcome(): Response
    {
        $venues = Venue::query()
            ->where('available', true)
            ->orderBy('name')
            ->get()
            ->map(function (Venue $venue) {
                $venue->image = $this->imageUrl($venue);

                return $venue;
            });

        // Backend event package functionality.
        $packages = EventPackage::query()
            ->where('available', true)
            ->with('venues')
            ->orderByDesc('popular')
            ->orderBy('price')
            ->get();

        return Inertia::render('welcome', [
            'venues' => $venues,
            'packages' => $packages,
        ]);
    }

    public function index(): Response
    {
        $venues = Venue::orderBy('name')
            ->get()
            ->map(function (Venue $venue) {
                $venue->image = $this->imageUrl($venue);

                return $venue;
            });

        return Inertia::render('UserVenues', [
            'venues' => $venues,
        ]);
    }

    public function adminIndex(): Response
    {
        $this->authorizeAdmin();

        $venues = Venue::orderBy('name')
            ->get()
            ->map(function (Venue $venue) {
                $venue->image = $this->imageUrl($venue);

                return $venue;
            });

        return Inertia::render('AdminVenues', [
            'venues' => $venues,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorizeAdmin();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string'],
            'category' => [
                'required',
                'in:Function Hall,Conference,Whole Venue',
            ],
            'minimum_capacity_pax' => ['required', 'integer', 'min:1'],
            'maximum_capacity_pax' => [
                'required',
                'integer',
                'min:1',
                'gte:minimum_capacity_pax',
            ],
            'rate' => ['required', 'numeric', 'min:0'],
            'rate_duration' => ['required', 'string', 'max:255'],

            // Backend booking and extension pricing.
            'minimum_booking_hours' => [
                'required',
                'integer',
                'min:1',
            ],
            'extension_rate_per_hour' => [
                'required',
                'numeric',
                'min:0',
            ],

            'inclusions' => ['required', 'array', 'min:1'],
            'inclusions.*' => ['string', 'max:255'],
            'note' => ['nullable', 'string'],
            'image' => [
                'nullable',
                'image',
                'mimes:jpeg,png,jpg,gif,webp',
                'max:5120',
            ],
            'available' => ['sometimes', 'boolean'],

            // Test1 partial payment settings.
            'allow_partial_payment' => ['required', 'boolean'],
            'downpayment_percentage' => [
                'exclude_if:allow_partial_payment,false',
                'required',
                'integer',
                'between:1,99',
            ],
        ]);

        $validated['allow_partial_payment'] =
            $request->boolean('allow_partial_payment');

        if (! $validated['allow_partial_payment']) {
            $validated['downpayment_percentage'] = null;
        }

        // The browser marks an upload as expected so a PHP upload-limit or
        // temporary-directory failure cannot silently create a venue without its photo.
        if (
            $request->boolean('image_upload_expected') &&
            (! $request->hasFile('image') || ! $request->file('image')->isValid())
        ) {
            throw ValidationException::withMessages([
                'image' => 'The selected photo did not reach the server. Check PHP upload_max_filesize, post_max_size, and the PHP temporary upload folder, then try again.',
            ]);
        }

        $storedImage = null;

        if ($request->hasFile('image')) {
            $storedImage = $request->file('image')->store('venues', 'public');

            if (! $storedImage || ! Storage::disk('public')->exists($storedImage)) {
                throw ValidationException::withMessages([
                    'image' => 'The venue photo could not be saved. Please try again.',
                ]);
            }

            $validated['image'] = $storedImage;
        }

        try {
            $venue = Venue::create($validated);
        } catch (Throwable $exception) {
            if ($storedImage) {
                Storage::disk('public')->delete($storedImage);
            }

            throw $exception;
        }

        AdminAudit::record($request, 'Venues', 'Created venue', $venue, [], [
            'name' => $venue->name,
            'category' => $venue->category,
            'rate' => $venue->rate,
            'available' => $venue->available,
        ], 'created');

        return back()->with('success', 'Venue added successfully.');
    }

    public function update(Request $request, Venue $venue): RedirectResponse
    {
        $this->authorizeAdmin();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string'],
            'category' => [
                'required',
                'in:Function Hall,Conference,Whole Venue',
            ],
            'minimum_capacity_pax' => ['required', 'integer', 'min:1'],
            'maximum_capacity_pax' => [
                'required',
                'integer',
                'min:1',
                'gte:minimum_capacity_pax',
            ],
            'rate' => ['required', 'numeric', 'min:0'],
            'rate_duration' => ['required', 'string', 'max:255'],

            // Backend booking and extension pricing.
            'minimum_booking_hours' => [
                'required',
                'integer',
                'min:1',
            ],
            'extension_rate_per_hour' => [
                'required',
                'numeric',
                'min:0',
            ],

            'inclusions' => ['required', 'array', 'min:1'],
            'inclusions.*' => ['string', 'max:255'],
            'note' => ['nullable', 'string'],
            'image' => [
                'nullable',
                'image',
                'mimes:jpeg,png,jpg,gif,webp',
                'max:5120',
            ],
            'available' => ['sometimes', 'boolean'],

            // Test1 partial payment settings.
            'allow_partial_payment' => ['required', 'boolean'],
            'downpayment_percentage' => [
                'exclude_if:allow_partial_payment,false',
                'required',
                'integer',
                'between:1,99',
            ],
        ]);

        $validated['allow_partial_payment'] =
            $request->boolean('allow_partial_payment');

        if (! $validated['allow_partial_payment']) {
            $validated['downpayment_percentage'] = null;
        }

        // Do not silently keep the old image when the browser selected a replacement
        // but PHP failed to receive it (for example, because of upload limits).
        if (
            $request->boolean('image_upload_expected') &&
            (! $request->hasFile('image') || ! $request->file('image')->isValid())
        ) {
            throw ValidationException::withMessages([
                'image' => 'The selected photo did not reach the server. Check PHP upload_max_filesize, post_max_size, and the PHP temporary upload folder, then try again. Your current photo was kept.',
            ]);
        }

        $auditFields = [
            'name', 'description', 'category', 'minimum_capacity_pax',
            'maximum_capacity_pax', 'rate', 'rate_duration',
            'minimum_booking_hours', 'extension_rate_per_hour',
            'inclusions', 'note', 'available', 'allow_partial_payment',
            'downpayment_percentage',
        ];
        $oldValues = $venue->only($auditFields);

        // Upload the replacement first so a failed upload never removes the current photo.
        $newImagePath = null;
        $oldImagePath = $venue->image;

        if ($request->hasFile('image')) {
            $newImagePath = $request->file('image')->store('venues', 'public');

            if (! $newImagePath || ! Storage::disk('public')->exists($newImagePath)) {
                throw ValidationException::withMessages([
                    'image' => 'The new venue photo could not be saved. Your current photo was kept.',
                ]);
            }

            $validated['image'] = $newImagePath;
        } else {
            // No replacement was uploaded; preserve the existing database path.
            unset($validated['image']);
        }

        try {
            $venue->update($validated);
        } catch (Throwable $exception) {
            if ($newImagePath) {
                Storage::disk('public')->delete($newImagePath);
            }

            throw $exception;
        }

        $venue->refresh();
        $newValues = $venue->only($auditFields);
        $oldChanges = [];
        $newChanges = [];
        foreach ($auditFields as $field) {
            if (($oldValues[$field] ?? null) != ($newValues[$field] ?? null)) {
                $oldChanges[$field] = $oldValues[$field] ?? null;
                $newChanges[$field] = $newValues[$field] ?? null;
            }
        }
        if ($newChanges !== [] || $newImagePath !== null) {
            AdminAudit::record(
                $request,
                'Venues',
                'Updated venue',
                $venue,
                $oldChanges,
                $newChanges,
                details: ['image_replaced' => $newImagePath !== null],
            );
        }

        // Delete the previous uploaded file only after the record points to the new one.
        if (
            $newImagePath &&
            $oldImagePath &&
            ! str_starts_with($oldImagePath, '/') &&
            ! str_starts_with($oldImagePath, 'http://') &&
            ! str_starts_with($oldImagePath, 'https://')
        ) {
            Storage::disk('public')->delete($oldImagePath);
        }

        return back()->with('success', 'Venue updated successfully.');
    }

    public function destroy(Request $request, Venue $venue): RedirectResponse
    {
        $this->authorizeAdmin();

        $imagePath = $venue->image;
        AdminAudit::record($request, 'Venues', 'Deleted venue', $venue, ['name' => $venue->name, 'available' => $venue->available], [], 'deleted');
        $venue->delete();

        // Keep legacy files in public/images intact; remove only uploaded storage files.
        if (
            $imagePath &&
            ! str_starts_with($imagePath, '/') &&
            ! str_starts_with($imagePath, 'http://') &&
            ! str_starts_with($imagePath, 'https://')
        ) {
            Storage::disk('public')->delete($imagePath);
        }

        return back()->with('success', 'Venue deleted successfully.');
    }

    public function toggleAvailability(Request $request, Venue $venue): RedirectResponse
    {
        $this->authorizeAdmin();

        $previous = (bool) $venue->available;
        $venue->update(['available' => ! $previous]);
        $auditPage = $request->input('audit_page') === 'Scheduling' ? 'Scheduling' : 'Venues';
        AdminAudit::record($request, $auditPage, 'Changed venue availability', $venue, ['available' => $previous], ['available' => (bool) $venue->available]);

        return back()->with('success', 'Venue availability updated.');
    }
}
