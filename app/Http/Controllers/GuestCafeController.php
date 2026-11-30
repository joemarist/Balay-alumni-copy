<?php

namespace App\Http\Controllers;

use App\Models\MenuItem;
use App\Models\Order;
use App\Models\OrderItem;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class GuestCafeController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('GuestCafe', [
            'menu' => MenuItem::where('available', true)
                ->get(['id', 'name', 'price']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'phone' => ['required', 'string', 'regex:/^[0-9+\-\s()]{7,20}$/'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.menu_item_id' => ['required', 'integer', 'exists:menu_items,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:50'],
        ]);

        $order = DB::transaction(function () use ($validated) {
            $orderTotal = 0;

            $order = Order::create([
                'user_id' => null,
                'guest_name' => $validated['name'],
                'guest_phone' => $validated['phone'],
                'status' => 'pending',
                'payment_status' => 'unpaid',
                'payment_method' => null,
                'payment_proof' => null,
                'pickup_time' => null,
                'total_amount' => 0,
            ]);

            foreach ($validated['items'] as $item) {
                $menuItem = MenuItem::findOrFail($item['menu_item_id']);

                if (! $menuItem->available) {
                    throw ValidationException::withMessages([
                        'items' => "{$menuItem->name} is currently unavailable.",
                    ]);
                }

                $unitPrice = (float) $menuItem->price;
                $quantity = (int) $item['quantity'];
                $subtotal = $unitPrice * $quantity;

                OrderItem::create([
                    'order_id' => $order->id,
                    'menu_item_id' => $menuItem->id,
                    'quantity' => $quantity,
                    'unit_price' => $unitPrice,
                    'subtotal' => $subtotal,
                ]);

                $orderTotal += $subtotal;
            }

            $order->update(['total_amount' => $orderTotal]);

            return $order;
        });

        return redirect()
            ->back()
            ->with('success', "Order #{$order->id} submitted. Please wait for cashier confirmation.");
    }
}