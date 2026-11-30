import { Form, Head, Link } from '@inertiajs/react';
import { ArrowRight, Leaf, UserCheck } from 'lucide-react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { home, login } from '@/routes';
import guestRoutes from '@/routes/guest';
import { store } from '@/routes/register';

type Props = {
    passwordRules: string;
};

export default function Register({ passwordRules }: Props) {
    return (
        <>
            <Head title="Register" />

            <div className="space-y-3.5">
                <Form
                    {...store.form()}
                    resetOnSuccess={['password', 'password_confirmation']}
                    disableWhileProcessing
                    className="flex flex-col gap-3.5"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-3.5">
                                <div className="grid gap-1.5">
                                    <Label htmlFor="name" className="text-xs font-medium text-[#4b2f34] sm:text-sm">
                                        Full name
                                    </Label>
                                    <Input
                                        id="name"
                                        type="text"
                                        required
                                        autoFocus
                                        tabIndex={1}
                                        autoComplete="name"
                                        name="name"
                                        placeholder="Full name"
                                        className="h-10 rounded-xl border-[#eadfd9] bg-white px-3.5 text-sm text-[#27191b] shadow-2xs transition focus-visible:border-[#7d1933] focus-visible:ring-[#7d1933]/20"
                                    />
                                    <InputError message={errors.name} />
                                </div>

                                <div className="grid gap-1.5">
                                    <Label htmlFor="email" className="text-xs font-medium text-[#4b2f34] sm:text-sm">
                                        Email address
                                    </Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        required
                                        tabIndex={2}
                                        autoComplete="email"
                                        name="email"
                                        placeholder="email@example.com"
                                        className="h-10 rounded-xl border-[#eadfd9] bg-white px-3.5 text-sm text-[#27191b] shadow-2xs transition focus-visible:border-[#7d1933] focus-visible:ring-[#7d1933]/20"
                                    />
                                    <InputError message={errors.email} />
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div className="grid gap-1.5">
                                        <Label htmlFor="password" className="text-xs font-medium text-[#4b2f34] sm:text-sm">
                                            Password
                                        </Label>
                                        <PasswordInput
                                            id="password"
                                            required
                                            tabIndex={3}
                                            autoComplete="new-password"
                                            name="password"
                                            placeholder="Password"
                                            passwordrules={passwordRules}
                                            className="h-10 rounded-xl border-[#eadfd9] bg-white px-3.5 text-sm text-[#27191b] shadow-2xs transition focus-visible:border-[#7d1933] focus-visible:ring-[#7d1933]/20"
                                        />
                                        <InputError message={errors.password} />
                                    </div>

                                    <div className="grid gap-1.5">
                                        <Label htmlFor="password_confirmation" className="text-xs font-medium text-[#4b2f34] sm:text-sm">
                                            Confirm password
                                        </Label>
                                        <PasswordInput
                                            id="password_confirmation"
                                            required
                                            tabIndex={4}
                                            autoComplete="new-password"
                                            name="password_confirmation"
                                            placeholder="Confirm password"
                                            passwordrules={passwordRules}
                                            className="h-10 rounded-xl border-[#eadfd9] bg-white px-3.5 text-sm text-[#27191b] shadow-2xs transition focus-visible:border-[#7d1933] focus-visible:ring-[#7d1933]/20"
                                        />
                                        <InputError message={errors.password_confirmation} />
                                    </div>
                                </div>

                                <Button
                                    type="submit"
                                    className="mt-1 h-10 w-full rounded-xl bg-[#7d1933] text-sm font-bold text-white shadow-md shadow-[#7d1933]/20 transition hover:bg-[#5e1227]"
                                    tabIndex={5}
                                    data-test="register-user-button"
                                >
                                    {processing && <Spinner />}
                                    Create account
                                    {!processing && <ArrowRight size={16} className="ml-2" />}
                                </Button>
                            </div>

                            <div className="flex flex-col gap-2 rounded-2xl border border-[#eadfd9] bg-[#fffaf9] p-3 text-center text-xs text-[#765f63] sm:flex-row sm:items-center sm:justify-between sm:text-left">
                                <span>
                                    Already have an account?{' '}
                                    <TextLink href={login()} tabIndex={6} className="font-semibold text-[#7d1933]">
                                        Log in
                                    </TextLink>
                                </span>
                                <Link
                                    href={guestRoutes.login()}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#7d1933] bg-[#fff6f5] px-3 py-1.5 text-xs font-bold text-[#7d1933] transition hover:bg-[#7d1933] hover:text-white"
                                >
                                    <UserCheck size={14} />
                                    Continue as Guest
                                </Link>
                            </div>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}

Register.layout = {
    title: 'Create an account',
    description: 'Enter your details below to create your account',
};
