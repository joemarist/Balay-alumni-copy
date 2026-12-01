<?php
//web.php
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AdminUserManagementController;
use App\Http\Controllers\ActivityLogController;
use App\Http\Controllers\VenueController;
use App\Http\Controllers\ReservationController;
use App\Http\Controllers\AdminDashboardController;
use App\Http\Controllers\MenuItemController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\EventPackageController;
use App\Http\Controllers\SchedulingController;
use App\Http\Controllers\GuestCafeController;
use App\Http\Controllers\GuestReservationController;
use App\Http\Controllers\AdminGuestReservationController;
use App\Http\Controllers\StaffAssignedEventsController;
use App\Http\Controllers\GuestPaymentController;
use App\Http\Controllers\AdminGuestPaymentController;


/*
|--------------------------------------------------------------------------
| Public Routes
|--------------------------------------------------------------------------
*/

Route::get('/', [VenueController::class, 'welcome'])->name('home');

// Public image endpoint for uploaded venue photos (does not depend on storage:link).
Route::get('/venue-images/{venue}', [VenueController::class, 'image'])->name('venues.image');

// GUEST PORTAL & GUEST LOGIN (Frontend UI Routes per Guest QR Customer Portal Spec)
Route::inertia('/guest-login', 'auth/GuestLogin')->name('guest.login');
Route::inertia('/admin-staff-login', 'auth/AdminStaffLogin')->name('admin-staff.login');
Route::inertia('/guest', 'GuestPortal');
//controller
Route::inertia('/guest/portal', 'GuestPortal')->name('guest.portal');
Route::get('/guest/reservations', [GuestReservationController::class, 'index'])
    ->name('guest.reservations');
//guest reservation
Route::post('/guest/reservations', [GuestReservationController::class, 'store'])
    ->middleware('throttle:10,1')
    ->name('guest.reservations.store');
//lookup
Route::get('/guest/reservations/lookup', [GuestReservationController::class, 'lookup'])
    ->middleware('throttle:30,1')
    ->name('guest.reservations.lookup');
//payment
Route::post('/guest/reservations/payments', [GuestPaymentController::class, 'store'])
    ->middleware('throttle:10,1')
    ->name('guest.reservations.payments.store');


// GUEST CAFE (public: guests order without an account)
Route::get('/guest/cafe', [GuestCafeController::class, 'index'])->name('guest.cafe');
Route::post('/guest/cafe/orders', [GuestCafeController::class, 'store'])
    ->middleware('throttle:10,1')
    ->name('guest.cafe.orders.store');

Route::get(
    '/email/verify-account/{id}/{hash}',
    \App\Http\Controllers\EmailVerificationController::class
)
    ->middleware(['signed', 'throttle:6,1'])
    ->name('verification.verify.public');

Route::get('/event-packages/login', function () {
    session()->put('url.intended', route('packages'));

    return redirect()->route('login');
})->name('packages.login');


/*
|--------------------------------------------------------------------------
| Authenticated Routes
|--------------------------------------------------------------------------
*/

Route::middleware(['auth', 'verified'])->group(function () {

    // DASHBOARD REDIRECT

    Route::get('/dashboard', function () {
        $user = auth()->user();

        if ($user->hasAnyRole(['admin', 'superadmin'])) {
            return redirect()->route('admin.dashboard');
        } elseif ($user->hasRole('staff')) {
            return redirect()->route('staff.dashboard');
        }

        return redirect()->route('user.dashboard');
    })->name('dashboard');

    Route::inertia('user-dashboard', 'UserDashboard')
        ->name('user.dashboard');


    // USER MANAGEMENT

    Route::get('users-staff', [AdminUserManagementController::class, 'index'])
        ->name('users');

    Route::post('users-staff', [AdminUserManagementController::class, 'store'])
        ->name('users.store');

    Route::put('users-staff/{user}', [AdminUserManagementController::class, 'update'])
        ->name('users.update');

    Route::delete('users-staff/{user}', [AdminUserManagementController::class, 'destroy'])
        ->name('users.destroy');


    // VENUES

    Route::get('venues', [VenueController::class, 'index'])
        ->name('venues');

    Route::post('venues', [VenueController::class, 'store'])
        ->name('venues.store');

    Route::put('venues/{venue}', [VenueController::class, 'update'])
        ->name('venues.update');

    Route::delete('venues/{venue}', [VenueController::class, 'destroy'])
        ->name('venues.destroy');

    Route::patch(
        'venues/{venue}/availability',
        [VenueController::class, 'toggleAvailability']
    )->name('venues.availability');


    // RESERVATIONS

    Route::get('reservations', [ReservationController::class, 'index'])
        ->name('reservations');

    Route::post('reservations', [ReservationController::class, 'store'])
        ->name('reservations.store');

        // admin
        Route::get('admin/reservations', [AdminGuestReservationController::class, 'index'])
        ->name('admin.reservations');

    Route::get('admin/reservations/export', [AdminGuestReservationController::class, 'export'])
        ->name('admin.reservations.export');

    Route::patch(
        'admin/reservations/{guestReservation}/status',
        [AdminGuestReservationController::class, 'updateStatus']
    )->name('admin.reservations.status');

    Route::patch(
        'admin/reservations/{guestReservation}/notes',
        [AdminGuestReservationController::class, 'updateNotes']
    )->name('admin.reservations.notes');

        Route::get(
        'admin/reservations/payments/{payment}/proof',
        [AdminGuestPaymentController::class, 'proof']
    )->name('admin.reservations.payments.proof');

    Route::patch(
        'admin/reservations/payments/{payment}/status',
        [AdminGuestPaymentController::class, 'updateStatus']
    )->name('admin.reservations.payments.status');

    Route::post(
        'admin/reservations/{guestReservation}/payments',
        [AdminGuestPaymentController::class, 'store']
    )->name('admin.reservations.payments.store');


    // SCHEDULING

    Route::get('userCalendar', [ReservationController::class, 'calendar'])
        ->name('scheduling');

    Route::get('/admin-scheduling', [SchedulingController::class, 'index'])
        ->name('admin.scheduling');

    Route::post('/admin-scheduling/blocks', [SchedulingController::class, 'block'])
        ->name('admin.scheduling.blocks.store');

    Route::delete(
        '/admin-scheduling/blocks/{venueBlock}',
        [SchedulingController::class, 'unblock']
    )->name('admin.scheduling.blocks.destroy');

    Route::post(
        '/admin-scheduling/quick-add',
        [SchedulingController::class, 'quickAdd']
    )->name('admin.scheduling.quick-add');

    Route::put(
        '/admin-scheduling/reservations/{reservation}',
        [SchedulingController::class, 'update']
    )->name('admin.scheduling.reservations.update');

    Route::delete(
        '/admin-scheduling/reservations/{reservation}',
        [SchedulingController::class, 'destroy']
    )->name('admin.scheduling.reservations.destroy');


    // CAFE

    Route::get('cafe-orders', [MenuItemController::class, 'customerIndex'])
        ->name('cafe');

    Route::post('cafe/orders', [OrderController::class, 'store'])
        ->name('cafe.orders.store');

    Route::patch('cafe/orders/{order}/status', [OrderController::class, 'updateStatus'])
        ->name('cafe.orders.status');


    // EVENT PACKAGES

    Route::get('event-packages', [EventPackageController::class, 'index'])
        ->name('packages');


    // PAYMENTS

    Route::get('payments', [ReservationController::class, 'payments'])
        ->name('payments');

    Route::post(
        'reservations/{reservation}/payment-proof',
        [ReservationController::class, 'submitPaymentProof']
    )->name('reservations.payment-proof');

    Route::get(
        'reservations/{reservation}/payment-proof',
        [ReservationController::class, 'viewPaymentProof']
    )->name('reservations.payment-proof.view');

    Route::get(
        'reservation-payments/{payment}/proof',
        [ReservationController::class, 'viewReservationPaymentProof']
    )->name('reservation-payments.proof');

    Route::patch(
        'admin/reservation-payments/{payment}/status',
        [ReservationController::class, 'updatePaymentStatus']
    )->name('admin.reservation-payments.status');


    // REPORTS AND NOTIFICATIONS

    Route::inertia('reports', 'reports')
        ->name('reports');

    Route::inertia('notifications', 'notifications')
        ->name('notifications');


    // ADMIN DASHBOARD

    Route::get('admin-dashboard', [AdminDashboardController::class, 'index'])
        ->name('admin.dashboard');


    // ADMIN VENUES

    Route::get('admin-venues', [VenueController::class, 'adminIndex'])
        ->name('admin.venues');


    // ADMIN CAFE

    Route::get('admin-cafe', [MenuItemController::class, 'index'])
        ->name('admin.cafe');

    Route::post('admin-cafe', [MenuItemController::class, 'store'])
        ->name('admin.cafe.store');

    Route::put('admin-cafe/{menuItem}', [MenuItemController::class, 'update'])
        ->name('admin.cafe.update');

    Route::delete('admin-cafe/{menuItem}', [MenuItemController::class, 'destroy'])
        ->name('admin.cafe.destroy');

    Route::patch(
        'admin-cafe/{menuItem}/availability',
        [MenuItemController::class, 'toggleAvailability']
    )->name('admin.cafe.availability');


    // ADMIN EVENT PACKAGES

    Route::get('admin-packages', [EventPackageController::class, 'adminIndex'])
        ->name('admin.packages');

    Route::post('admin-packages', [EventPackageController::class, 'store'])
        ->name('admin.packages.store');

    Route::put(
        'admin-packages/{eventPackage}',
        [EventPackageController::class, 'update']
    )->name('admin.packages.update');

    Route::delete(
        'admin-packages/{eventPackage}',
        [EventPackageController::class, 'destroy']
    )->name('admin.packages.destroy');

    Route::patch(
        'admin-packages/{eventPackage}/availability',
        [EventPackageController::class, 'toggleAvailability']
    )->name('admin.packages.availability');


    // ACTIVITY LOGS

    Route::get('activity-logs', [ActivityLogController::class, 'index'])
        ->name('admin.activity-logs');


    // STAFF ROUTES

    Route::inertia('staff-dashboard', 'StaffDashboard')
        ->name('staff.dashboard');

    Route::get('assigned-events', [StaffAssignedEventsController::class, 'index'])
        ->name('events');

    Route::patch('assigned-events/{guestReservation}/checklist', [StaffAssignedEventsController::class, 'updateChecklist'])
        ->name('events.checklist');

    Route::get('staff-cafe', [OrderController::class, 'staffIndex'])
        ->name('staff.cafe');
});


require __DIR__ . '/settings.php';
