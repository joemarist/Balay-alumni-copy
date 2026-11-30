import { Form, Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    ClipboardList,
    Leaf,
    ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { login } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

export default function AdminStaffLogin() {
    const [activeRole, setActiveRole] = useState<'admin' | 'staff'>('admin');
    const isAdmin = activeRole === 'admin';

    return (
        <>
            <Head
                title={
                    isAdmin ? 'Admin Portal Log in' : 'Staff Portal Log in'
                }
            />

            <div className="flex min-h-svh items-center justify-center bg-[#fcf8f5] p-3 text-[#27191b] sm:p-4">
                <div className="mx-auto w-full max-w-5xl overflow-hidden rounded-[24px] border border-[#eadfd9] bg-white shadow-[0_24px_60px_rgba(77,33,45,0.14)]">
                    <div className="relative grid lg:h-[520px] lg:grid-cols-2">
                        {/* SHIFTABLE ASIDE PANEL: Left on Admin, slides Right on Staff */}
                        <aside
                            className={`relative hidden h-full overflow-hidden p-7 text-white transition-transform duration-500 ease-in-out lg:flex lg:flex-col lg:justify-between ${
                                isAdmin
                                    ? 'z-10 lg:translate-x-0'
                                    : 'z-10 lg:translate-x-full'
                            }`}
                        >
                            {/* Cross-fading background gradients */}
                            <div
                                className={`
                                    absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(255,255,255,0.18),transparent_30%),linear-gradient(140deg,#2d171d_0%,#4b1d29_48%,#7d1933_100%)] transition-opacity duration-500
                                    ${isAdmin ? 'opacity-100' : 'opacity-0'}
                                `}
                            />
                            <div
                                className={`
                                    absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.16),transparent_32%),linear-gradient(140deg,#16241e_0%,#1f3b2e_50%,#2d5a43_100%)] transition-opacity duration-500
                                    ${isAdmin ? 'opacity-0' : 'opacity-100'}
                                `}
                            />

                            {/* Static Brand Emblem (Not a redundant button) */}
                            <div className="relative z-10">
                                <div className="inline-flex items-center gap-3 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 backdrop-blur-sm">
                                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-white">
                                        <Leaf size={16} />
                                    </span>
                                    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-white/85">
                                        Balay Alumni
                                    </span>
                                </div>
                            </div>

                            <div className="relative z-10 space-y-3">
                                <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-white">
                                    {isAdmin ? (
                                        <>
                                            <ShieldCheck size={13} />
                                            Administrative Control
                                        </>
                                    ) : (
                                        <>
                                            <ClipboardList size={13} />
                                            Operations & Café Queue
                                        </>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <h2 className="min-h-[76px] max-w-sm font-serif text-3xl leading-tight text-white">
                                        {isAdmin
                                            ? 'System management & booking oversight.'
                                            : 'Daily event schedules & café operations.'}
                                    </h2>
                                    <p className="min-h-[48px] max-w-sm text-xs leading-6 text-white/75 sm:text-sm">
                                        {isAdmin
                                            ? 'Verify payments, approve venue reservations, and manage staff accounts.'
                                            : 'Manage the live café order queue, check assigned events, and assist guests.'}
                                    </p>
                                </div>
                            </div>

                            <div className="relative z-10 grid gap-1.5 rounded-2xl border border-white/10 bg-white/5 p-3.5 text-xs text-white/80 backdrop-blur-sm">
                                <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-white">
                                    {isAdmin
                                        ? 'Admin Portal Capabilities'
                                        : 'Staff Portal Capabilities'}
                                </div>
                                <div className="truncate">
                                    {isAdmin
                                        ? '• Venue, Package & Café Menu management'
                                        : '• Live Balay Café order preparation queue'}
                                </div>
                                <div className="truncate">
                                    {isAdmin
                                        ? '• Reservation approval & payment verification'
                                        : '• Assigned event schedules & checklists'}
                                </div>
                                <div className="truncate">
                                    {isAdmin
                                        ? '• Users, Staff & Activity Log auditing'
                                        : '• Real-time status updates & notifications'}
                                </div>
                            </div>
                        </aside>

                        {/* SHIFTABLE FORM PANEL: Right on Admin, slides Left on Staff */}
                        <main
                            className={`flex h-full flex-col justify-center bg-[#fcf8f5] p-5 transition-transform duration-500 ease-in-out sm:p-6 lg:px-8 lg:py-6 ${
                                isAdmin
                                    ? 'lg:translate-x-0'
                                    : 'lg:-translate-x-full'
                            }`}
                        >
                            <div className="mx-auto w-full max-w-md">
                                {/* Single Back Navigation Link */}
                                <div className="mb-3 flex items-center justify-end">
                                    <Link
                                        href={login()}
                                        className="inline-flex items-center gap-1.5 rounded-full border border-[#eadfd9] bg-white px-3 py-1 text-xs font-semibold text-[#7d1933] shadow-2xs transition hover:bg-[#fff6f5]"
                                    >
                                        ← Back to Customer Login
                                    </Link>
                                </div>

                                {/* Single Role Shifter Toggle (Click to shift Admin <-> Staff) */}
                                <div className="mb-4 flex items-center justify-between rounded-2xl border border-[#e6d1d4] bg-white p-1.5 shadow-2xs">
                                    <button
                                        type="button"
                                        onClick={() => setActiveRole('admin')}
                                        className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors duration-300 ${
                                            isAdmin
                                                ? 'bg-[#7d1933] text-white shadow-sm'
                                                : 'text-[#765f63] hover:text-[#32191e]'
                                        }`}
                                    >
                                        <ShieldCheck size={14} />
                                        Admin Login
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setActiveRole('staff')}
                                        className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors duration-300 ${
                                            !isAdmin
                                                ? 'bg-[#254d38] text-white shadow-sm'
                                                : 'text-[#765f63] hover:text-[#32191e]'
                                        }`}
                                    >
                                        <ClipboardList size={14} />
                                        Staff Login
                                    </button>
                                </div>

                                {/* Dynamic Heading with Fixed Height */}
                                <div className="space-y-1 text-center lg:text-left">
                                    <h1 className="font-serif text-2xl text-[#32191e] sm:text-3xl">
                                        {isAdmin
                                            ? 'Admin Sign In'
                                            : 'Staff Sign In'}
                                    </h1>
                                    <p className="min-h-[40px] text-xs leading-5 text-[#765f63] sm:text-sm">
                                        {isAdmin
                                            ? 'Enter your administrator credentials to access system management.'
                                            : 'Enter your staff credentials to access café orders and events.'}
                                    </p>
                                </div>

                                {/* Login Form */}
                                <div className="mt-3">
                                    <Form
                                        {...store.form()}
                                        resetOnSuccess={['password']}
                                        className="flex flex-col gap-3.5"
                                    >
                                        {({ processing, errors }) => (
                                            <div className="grid gap-3.5">
                                                <div className="grid gap-1.5">
                                                    <Label
                                                        htmlFor="email"
                                                        className="text-xs font-medium text-[#4b2f34] sm:text-sm"
                                                    >
                                                        {isAdmin
                                                            ? 'Admin email address'
                                                            : 'Staff email address'}
                                                    </Label>
                                                    <Input
                                                        id="email"
                                                        type="email"
                                                        name="email"
                                                        required
                                                        autoFocus
                                                        tabIndex={1}
                                                        autoComplete="email"
                                                        placeholder={
                                                            isAdmin
                                                                ? 'admin@balayalumni.ph'
                                                                : 'staff@balayalumni.ph'
                                                        }
                                                        className="h-10 rounded-xl border-[#eadfd9] bg-white px-3.5 text-sm text-[#27191b] shadow-2xs transition focus-visible:border-[#7d1933] focus-visible:ring-[#7d1933]/20"
                                                    />
                                                    {errors.email && (
                                                        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                                                            {errors.email}
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="grid gap-1.5">
                                                    <div className="flex items-center">
                                                        <Label
                                                            htmlFor="password"
                                                            className="text-xs font-medium text-[#4b2f34] sm:text-sm"
                                                        >
                                                            Password
                                                        </Label>
                                                        <TextLink
                                                            href={request()}
                                                            className="ml-auto text-xs font-medium text-[#7d1933]"
                                                            tabIndex={5}
                                                        >
                                                            Forgot password?
                                                        </TextLink>
                                                    </div>
                                                    <PasswordInput
                                                        id="password"
                                                        name="password"
                                                        required
                                                        tabIndex={2}
                                                        autoComplete="current-password"
                                                        placeholder="Password"
                                                        className="h-10 rounded-xl border-[#eadfd9] bg-white px-3.5 text-sm text-[#27191b] shadow-2xs transition focus-visible:border-[#7d1933] focus-visible:ring-[#7d1933]/20"
                                                    />
                                                    <InputError
                                                        message={
                                                            errors.password
                                                        }
                                                    />
                                                </div>

                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="flex items-center space-x-2.5">
                                                        <Checkbox
                                                            id="remember"
                                                            name="remember"
                                                            tabIndex={3}
                                                            className="border-[#d4b8bc] data-[state=checked]:border-[#7d1933] data-[state=checked]:bg-[#7d1933]"
                                                        />
                                                        <Label
                                                            htmlFor="remember"
                                                            className="text-xs text-[#4b2f34] sm:text-sm"
                                                        >
                                                            Remember this device
                                                        </Label>
                                                    </div>
                                                </div>

                                                <Button
                                                    type="submit"
                                                    className={`h-10 w-full cursor-pointer rounded-xl text-sm font-bold text-white shadow-md transition ${
                                                        isAdmin
                                                            ? 'bg-[#7d1933] shadow-[#7d1933]/20 hover:bg-[#5e1227]'
                                                            : 'bg-[#254d38] shadow-[#254d38]/20 hover:bg-[#1c3b2b]'
                                                    }`}
                                                    tabIndex={4}
                                                    disabled={processing}
                                                >
                                                    {processing && <Spinner />}
                                                    {isAdmin
                                                        ? 'Log in as Administrator'
                                                        : 'Log in as Staff'}
                                                    {!processing && (
                                                        <ArrowRight
                                                            size={16}
                                                            className="ml-2"
                                                        />
                                                    )}
                                                </Button>
                                            </div>
                                        )}
                                    </Form>
                                </div>
                            </div>
                        </main>
                    </div>
                </div>
            </div>
        </>
    );
}
