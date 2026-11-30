import { Form, Head, Link } from '@inertiajs/react';
import { ArrowRight, ShieldCheck, UserCheck } from 'lucide-react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { startNextGuestSession } from '@/lib/guest-store';
import adminStaffRoutes from '@/routes/admin-staff';
import guestRoutes from '@/routes/guest';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
};

export default function Login({ status, canResetPassword }: Props) {
    return (
        <>
            <Head title="Log in" />

            <div className="space-y-2.5">
                <Form
                    {...store.form()}
                    resetOnSuccess={['password']}
                    className="flex flex-col gap-2.5"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2.5">
                                <div className="grid gap-1">
                                    <Label
                                        htmlFor="email"
                                        className="text-xs font-medium text-[#4b2f34]"
                                    >
                                        Email address
                                    </Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        name="email"
                                        required
                                        autoFocus
                                        tabIndex={1}
                                        autoComplete="email"
                                        placeholder="email@example.com"
                                        className="h-9.5 rounded-xl border-[#eadfd9] bg-white px-3.5 text-sm text-[#27191b] shadow-2xs transition-all duration-200 focus-visible:border-[#7d1933] focus-visible:ring-[#7d1933]/20"
                                    />
                                    {errors.email && (
                                        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800 animate-in fade-in duration-200">
                                            {errors.email}
                                        </div>
                                    )}
                                </div>

                                <div className="grid gap-1">
                                    <div className="flex items-center">
                                        <Label
                                            htmlFor="password"
                                            className="text-xs font-medium text-[#4b2f34]"
                                        >
                                            Password
                                        </Label>
                                        {canResetPassword && (
                                            <TextLink
                                                href={request()}
                                                className="ml-auto text-xs font-medium text-[#7d1933] transition hover:text-[#5e1227]"
                                                tabIndex={5}
                                            >
                                                Forgot password?
                                            </TextLink>
                                        )}
                                    </div>
                                    <PasswordInput
                                        id="password"
                                        name="password"
                                        required
                                        tabIndex={2}
                                        autoComplete="current-password"
                                        placeholder="Password"
                                        className="h-9.5 rounded-xl border-[#eadfd9] bg-white px-3.5 text-sm text-[#27191b] shadow-2xs transition-all duration-200 focus-visible:border-[#7d1933] focus-visible:ring-[#7d1933]/20"
                                    />
                                    <InputError message={errors.password} />
                                </div>

                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center space-x-2">
                                        <Checkbox
                                            id="remember"
                                            name="remember"
                                            tabIndex={3}
                                            className="border-[#d4b8bc] data-[state=checked]:border-[#7d1933] data-[state=checked]:bg-[#7d1933]"
                                        />
                                        <Label
                                            htmlFor="remember"
                                            className="text-xs text-[#4b2f34]"
                                        >
                                            Remember me
                                        </Label>
                                    </div>
                                </div>

                                <Button
                                    type="submit"
                                    className="group h-9.5 w-full cursor-pointer rounded-xl bg-[#7d1933] text-sm font-bold text-white shadow-md shadow-[#7d1933]/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#5e1227] active:scale-[0.98]"
                                    tabIndex={4}
                                    disabled={processing}
                                    data-test="login-button"
                                >
                                    {processing && <Spinner />}
                                    Log in
                                    {!processing && (
                                        <ArrowRight
                                            size={16}
                                            className="ml-2 transition-transform duration-200 group-hover:translate-x-1"
                                        />
                                    )}
                                </Button>
                            </div>
                        </>
                    )}
                </Form>

                {/* Guest Access Section (Separate Container) */}
                <div className="space-y-1.5 rounded-2xl border border-[#e6d1d4] bg-white p-2.5 shadow-2xs transition-all duration-300 hover:border-[#d4aeb4]">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#7d1933]">
                            Visiting without an account?
                        </span>
                        <span className="rounded-full bg-[#F7E3E0] px-2 py-0.5 text-[10px] font-semibold text-[#7d1933]">
                            No password needed
                        </span>
                    </div>

                    <Link
                        href={guestRoutes.portal()}
                        onClick={() => startNextGuestSession()}
                        data-test="guest-login-button"
                        className="group flex h-9 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#7d1933] bg-[#fff6f5] px-4 text-xs font-bold text-[#7d1933] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#7d1933] hover:text-white hover:shadow-md active:scale-[0.98]"
                    >
                        <UserCheck size={14} />
                        Login as Guest
                        <ArrowRight
                            size={13}
                            className="transition-transform duration-200 group-hover:translate-x-1"
                        />
                    </Link>
                </div>

                {/* Admin & Staff Portal Section (Separate Container) */}
                <div className="rounded-2xl border border-[#eadfd9] bg-[#fffaf9] p-1.5">
                    <Link
                        href={adminStaffRoutes.login()}
                        data-test="admin-staff-login-button"
                        className="group flex h-8.5 w-full items-center justify-center gap-2 rounded-xl border border-[#eadfd9] bg-white px-4 text-xs font-semibold text-[#4b2f34] shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#7d1933] hover:text-[#7d1933] active:scale-[0.98]"
                    >
                        <ShieldCheck size={14} className="text-[#7d1933]" />
                        Login as Admin / Staff
                        <ArrowRight
                            size={13}
                            className="transition-transform duration-200 group-hover:translate-x-1"
                        />
                    </Link>
                </div>
            </div>

            {status && (
                <div className="mt-3 rounded-xl border border-[#d7f0dd] bg-[#edf9ef] px-3 py-2 text-center text-xs font-medium text-[#235b38]">
                    {status}
                </div>
            )}
        </>
    );
}

Login.layout = {
    title: 'Log in to your account',
    description: 'Enter your email and password below to log in',
};
