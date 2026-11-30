import { Head, Link, router } from '@inertiajs/react';
import { ArrowRight, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    type GuestAffiliation,
    useGuestSession,
} from '@/lib/guest-store';
import { login } from '@/routes';
import guestRoutes from '@/routes/guest';

const affiliations: GuestAffiliation[] = [
    'Walk-in / Campus Visitor',
    'UP Alumni (Guest)',
    'Event Organizer',
    'Corporate / Partner',
];

export default function GuestLogin() {
    const { session, updateSession } = useGuestSession();

    const [name, setName] = useState(
        session.isConfigured ? session.name : '',
    );
    const [contact, setContact] = useState(
        session.phone || session.email || '',
    );
    const [affiliation, setAffiliation] = useState<GuestAffiliation>(
        session.affiliation || 'Walk-in / Campus Visitor',
    );

    function handleEnterAsGuest(e: React.FormEvent) {
        e.preventDefault();
        const isEmail = contact.includes('@');

        updateSession({
            name: name.trim() || 'Guest',
            email: isEmail ? contact.trim() : session.email,
            phone: !isEmail ? contact.trim() : session.phone,
            affiliation,
            purpose: 'Explore & Reserve Venues',
            isConfigured: true,
            startedAt: new Date().toISOString(),
        });

        router.visit(guestRoutes.portal().url);
    }

    return (
        <>
            <Head title="Continue as Guest" />

            <div className="space-y-3.5">
                <form onSubmit={handleEnterAsGuest} className="space-y-3.5">
                    {/* Guest Name */}
                    <div className="grid gap-1.5">
                        <Label
                            htmlFor="guest-name"
                            className="text-xs font-medium text-[#4b2f34] sm:text-sm"
                        >
                            Your Name{' '}
                            <span className="text-xs font-normal text-[#8c6e73]">
                                (optional)
                            </span>
                        </Label>
                        <Input
                            id="guest-name"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Maria Santos"
                            className="h-10 rounded-xl border-[#eadfd9] bg-white px-3.5 text-sm text-[#27191b] shadow-2xs transition-all duration-200 focus-visible:border-[#7d1933] focus-visible:ring-[#7d1933]/20"
                        />
                    </div>

                    {/* Contact + Affiliation */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="guest-contact"
                                className="text-xs font-medium text-[#4b2f34] sm:text-sm"
                            >
                                Mobile or Email{' '}
                                <span className="text-xs font-normal text-[#8c6e73]">
                                    (optional)
                                </span>
                            </Label>
                            <Input
                                id="guest-contact"
                                type="text"
                                value={contact}
                                onChange={(e) => setContact(e.target.value)}
                                placeholder="0917 123 4567"
                                className="h-10 rounded-xl border-[#eadfd9] bg-white px-3.5 text-sm text-[#27191b] shadow-2xs transition-all duration-200 focus-visible:border-[#7d1933] focus-visible:ring-[#7d1933]/20"
                            />
                        </div>

                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="guest-affiliation"
                                className="text-xs font-medium text-[#4b2f34] sm:text-sm"
                            >
                                Visitor Type
                            </Label>
                            <select
                                id="guest-affiliation"
                                value={affiliation}
                                onChange={(e) =>
                                    setAffiliation(
                                        e.target.value as GuestAffiliation,
                                    )
                                }
                                className="h-10 rounded-xl border border-[#eadfd9] bg-white px-3 text-sm text-[#27191b] shadow-2xs transition-all duration-200 focus:border-[#7d1933] focus:outline-none"
                            >
                                {affiliations.map((item) => (
                                    <option key={item} value={item}>
                                        {item}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <Button
                        type="submit"
                        className="group mt-1 h-10 w-full cursor-pointer rounded-xl bg-[#7d1933] text-sm font-bold text-white shadow-md shadow-[#7d1933]/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#5e1227] active:scale-[0.98]"
                    >
                        <UserCheck size={16} className="mr-2" />
                        Continue as Guest
                        <ArrowRight
                            size={16}
                            className="ml-2 transition-transform duration-200 group-hover:translate-x-1"
                        />
                    </Button>
                </form>

                {/* Member Login Footer */}
                <div className="rounded-2xl border border-[#eadfd9] bg-[#fffaf9] p-3 text-center text-xs text-[#765f63] transition-colors duration-200 hover:border-[#d4aeb4] sm:text-sm">
                    Have a member account?{' '}
                    <Link
                        href={login()}
                        className="font-semibold text-[#7d1933] underline-offset-4 transition hover:text-[#5e1227] hover:underline"
                    >
                        Sign in
                    </Link>
                </div>
            </div>
        </>
    );
}

GuestLogin.layout = {
    title: 'Continue as Guest',
    description:
        'Explore Balay Alumni venues, order from Balay Café, or submit a venue reservation request without creating an account.',
};
