import { Link, usePage } from '@inertiajs/react';
import {
    Activity,
    ArrowRight,
    BarChart3,
    Bell,
    Building2,
    Calendar,
    CalendarCheck,
    CalendarDays,
    ClipboardList,
    Coffee,
    CreditCard,
    Gift,
    Home,
    LayoutDashboard,
    LogIn,
    Package,
    Sparkles,
    UserPlus,
    Users,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import {
    cafe,
    dashboard,
    home,
    login,
    notifications,
    packages,
    payments,
    register,
    reports,
    reservations,
    scheduling,
    users,
    venues,
} from '@/routes';
import adminRoutes from '@/routes/admin';
import guestRoutes from '@/routes/guest';
import staffRoutes from '@/routes/staff';
import type { NavItem } from '@/types';

// Full menu for Admin / Superadmin
const adminNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        href: adminRoutes.dashboard(),
        icon: LayoutDashboard,
    },
    {
        title: 'Users & Staff',
        href: users(),
        icon: Users,
    },
    {
        title: 'Venues',
        href: adminRoutes.venues(),
        icon: Building2,
    },
    {
        title: 'Reservations',
        href: '/admin/reservations',
        icon: CalendarCheck,
    },
    {
        title: 'Scheduling',
        href: adminRoutes.scheduling(),
        icon: CalendarDays,
    },
    {
        title: 'Assigned Events',
        href: '/assigned-events',
        icon: ClipboardList,
    },
    {
        title: 'Cafe & Orders',
        href: adminRoutes.cafe(),
        icon: Coffee,
    },
    {
        title: 'Event Packages',
        href: adminRoutes.packages(),
        icon: Package,
    },
    {
        title: 'Payments',
        href: payments(),
        icon: CreditCard,
    },
    {
        title: 'Reports',
        href: reports(),
        icon: BarChart3,
    },
    {
        title: 'Notifications',
        href: notifications(),
        icon: Bell,
    },
    {
        title: 'Activity Logs',
        href: '/activity-logs',
        icon: Activity,
    },
];

// Dedicated menu for Staff
const staffNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        href: staffRoutes.dashboard(),
        icon: LayoutDashboard,
    },
    {
        title: 'Cafe Queue',
        href: '/staff-cafe',
        icon: Coffee,
    },
    {
        title: 'Assigned Events',
        href: '/assigned-events',
        icon: ClipboardList,
    },
    {
        title: 'Notifications',
        href: notifications(),
        icon: Bell,
    },
];

// Dedicated menu for Customer / Regular User
const customerNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        href: '/user-dashboard',
        icon: Home,
    },
    {
        title: 'Venues',
        href: venues(),
        icon: Building2,
    },
    {
        title: 'Calendar',
        href: scheduling(),
        icon: Calendar,
    },
    {
        title: 'Event Packages',
        href: packages(),
        icon: Gift,
    },
    {
        title: 'Café',
        href: cafe(),
        icon: Coffee,
    },
    {
        title: 'Payments',
        href: payments(),
        icon: CreditCard,
    },
    {
        title: 'Notifications',
        href: notifications(),
        icon: Bell,
    },
];



// Dedicated menu for Guest QR Customer Portal (per project specification)
const guestNavItems: NavItem[] = [
    {
        title: 'Guest Portal',
        href: guestRoutes.portal(),
        icon: Home,
    },
    {
        title: 'Venue Reservations',
        href: guestRoutes.reservations(),
        icon: Building2,
    },
    {
        title: 'Café Ordering',
        href: guestRoutes.cafe(),
        icon: Coffee,
    },
];

export function AppSidebar() {
    const page = usePage();
    const { auth } = page.props;
    const userRoles = auth?.user?.roles ?? [];

    const isGuest = page.url.startsWith('/guest') || !auth?.user;
    const isAdmin =
        !isGuest &&
        ['admin', 'superadmin'].some((role) => userRoles.includes(role));
    const isStaff = !isGuest && userRoles.includes('staff');

    // Determine which nav to show based on role priority
    const navItems = isGuest
        ? guestNavItems
        : isAdmin
          ? adminNavItems
          : isStaff
            ? staffNavItems
            : customerNavItems;

    const logoHref = isGuest
        ? guestRoutes.portal().url
        : typeof dashboard() === 'string'
          ? dashboard()
          : (dashboard() as { url: string }).url;

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={logoHref}>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={navItems} />
            </SidebarContent>

            {isGuest && (
                <SidebarFooter className="p-3 group-data-[collapsible=icon]:hidden">
                    <div className="rounded-xl border border-[#e6d2d5] bg-[#fff8f6] p-3.5 text-[#3A1A1F] shadow-xs">
                        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#7d1933]">
                            <Sparkles className="size-3.5" />
                            <span>Guest Session</span>
                        </div>
                        <p className="mt-1.5 text-xs leading-5 text-[#765f63]">
                            Sign in or create an alumni account to upload payment receipts and track permanent bookings.
                        </p>
                        <div className="mt-3 flex flex-col gap-2">
                            <Link
                                href={login()}
                                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#6B1E28] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#5A1821]"
                            >
                                <LogIn className="size-3.5" />
                                Member Sign In
                            </Link>
                            <div className="grid grid-cols-2 gap-1.5">
                                <Link
                                    href={register()}
                                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#d8bec2] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#6B1E28] transition hover:bg-[#fcf8f5]"
                                >
                                    <UserPlus className="size-3" />
                                    Register
                                </Link>
                                <Link
                                    href={home()}
                                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-neutral-600 transition hover:bg-neutral-50"
                                >
                                    Welcome
                                    <ArrowRight className="size-3" />
                                </Link>
                            </div>
                        </div>
                    </div>
                </SidebarFooter>
            )}
        </Sidebar>
    );
}
