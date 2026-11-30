import { Link, usePage } from '@inertiajs/react';
import { Leaf, Sparkles, UserCheck } from 'lucide-react';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const page = usePage();
    const currentPath = page.url.split('?')[0];
    const isGuestLogin = currentPath === '/guest-login';

    return (
        <div className="flex min-h-svh items-center justify-center bg-[#fcf8f5] p-3 text-[#27191b] sm:p-4">
            <div className="mx-auto w-full max-w-5xl overflow-hidden rounded-[24px] border border-[#eadfd9] bg-white shadow-[0_24px_60px_rgba(77,33,45,0.12)] animate-in fade-in zoom-in-95 duration-300">
                <div className="relative grid lg:h-[540px] lg:grid-cols-2">
                    {/* ASIDE PANEL: Smoothly shifts sides and cross-fades between Member Login and Guest Login */}
                    <aside
                        className={`relative hidden h-full overflow-hidden p-7 text-white transition-transform duration-500 ease-in-out lg:flex lg:flex-col lg:justify-between ${
                            isGuestLogin
                                ? 'z-10 lg:translate-x-full'
                                : 'z-10 lg:translate-x-0'
                        }`}
                    >
                        {/* Cross-fading background gradients */}
                        <div
                            className={`absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(255,255,255,0.18),transparent_30%),linear-gradient(140deg,#2d171d_0%,#4b1d29_48%,#7d1933_100%)] transition-opacity duration-500 ${
                                isGuestLogin ? 'opacity-0' : 'opacity-100'
                            }`}
                        />
                        <div
                            className={`absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.2),transparent_32%),linear-gradient(140deg,#3a1b24_0%,#632033_48%,#8f2944_100%)] transition-opacity duration-500 ${
                                isGuestLogin ? 'opacity-100' : 'opacity-0'
                            }`}
                        />

                        <div className="relative z-10">
                            <div className="inline-flex items-center gap-3 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 backdrop-blur-sm">
                                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-[#f7d8d8]">
                                    <Leaf size={16} />
                                </span>
                                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80">
                                    Balay Alumni
                                </span>
                            </div>
                        </div>

                        <div className="relative z-10 my-4 space-y-3">
                            <div className="inline-flex items-center gap-2 rounded-full border border-[#f7d8d8]/30 bg-[#f7d8d8]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.25em] text-[#f8dfe1]">
                                {isGuestLogin ? (
                                    <>
                                        <UserCheck size={12} />
                                        Guest QR Portal
                                    </>
                                ) : (
                                    <>
                                        <Sparkles size={12} />
                                        Venue & café
                                    </>
                                )}
                            </div>
                            <div className="space-y-2">
                                <h2 className="min-h-[76px] max-w-xs font-serif text-3xl leading-tight text-white">
                                    {isGuestLogin
                                        ? 'Instant access without an account.'
                                        : 'A place for meaningful gatherings.'}
                                </h2>
                                <p className="min-h-[48px] max-w-sm text-xs leading-6 text-white/75 sm:text-sm">
                                    {isGuestLogin
                                        ? 'Reserve event venues, order from Balay Café, and track your status with a secure guest token.'
                                        : 'Celebrate milestones, reconnect with your community, and enjoy spaces that feel like home.'}
                                </p>
                            </div>
                        </div>

                        <div className="relative z-10 grid gap-1.5 rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
                            <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#f8dfe1]">
                                {isGuestLogin
                                    ? 'Guest Portal Services'
                                    : 'Why alumni choose us'}
                            </div>
                            <div className="grid gap-1 text-xs text-white/75">
                                <div className="truncate">
                                    {isGuestLogin
                                        ? '• Venue reservations & event packages'
                                        : '• Venue planning support'}
                                </div>
                                <div className="truncate">
                                    {isGuestLogin
                                        ? '• Balay Café ordering & live tracking'
                                        : '• Warm café experience'}
                                </div>
                                <div className="truncate">
                                    {isGuestLogin
                                        ? '• Secure token lookup & payment proof'
                                        : '• Community-first atmosphere'}
                                </div>
                            </div>
                        </div>
                    </aside>

                    {/* FORM PANEL: Smoothly shifts sides between Member Login and Guest Login */}
                    <main
                        className={`flex h-full flex-col justify-center bg-[#fcf8f5] p-4 transition-transform duration-500 ease-in-out sm:p-5 lg:px-8 lg:py-5 ${
                            isGuestLogin
                                ? 'lg:-translate-x-full'
                                : 'lg:translate-x-0'
                        }`}
                    >
                        <div
                            key={currentPath}
                            className="mx-auto w-full max-w-md animate-in fade-in slide-in-from-bottom-2 duration-400"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="space-y-0.5 text-left">
                                    <h1 className="font-serif text-2xl text-[#32191e] sm:text-3xl">
                                        {title}
                                    </h1>
                                    <p className="text-xs leading-5 text-[#765f63]">
                                        {description}
                                    </p>
                                </div>
                                <Link
                                    href={home()}
                                    className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-[#eadfd9] bg-white px-3 py-1 text-xs font-semibold text-[#7d1933] shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#fff6f5] active:scale-95"
                                >
                                    ← Back home
                                </Link>
                            </div>

                            <div className="mt-3.5">{children}</div>
                        </div>
                    </main>
                </div>
            </div>
        </div>
    );
}
