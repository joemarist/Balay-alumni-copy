import { Link, usePage } from '@inertiajs/react';
import {
    Bell,
    ChevronDown,
    Home,
    LogIn,
    Sparkles,
    UserCheck,
    UserPlus,
} from 'lucide-react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { UserMenuContent } from '@/components/user-menu-content';
import { useInitials } from '@/hooks/use-initials';
import { useGuestSession } from '@/lib/guest-store';
import { home, login, register } from '@/routes';
import guestRoutes from '@/routes/guest';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';


const notificationCount = 3;

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const page = usePage();
    const { auth } = page.props;
    const getInitials = useInitials();
    const { session, clearGuestSession } = useGuestSession();

    const isGuest = page.url.startsWith('/guest') || !auth?.user;
    const displayName = isGuest
        ? session.name || 'Guest Visitor'
        : auth.user?.name ?? 'User';
    const displayRole = isGuest
        ? session.affiliation || 'Guest Session'
        : auth.user?.roles?.includes('superadmin')
          ? 'Super Admin'
          : auth.user?.roles?.includes('admin')
            ? 'Admin'
            : auth.user?.roles?.includes('staff')
              ? 'Staff'
              : 'Customer';

    return (
        <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-sidebar-border/50 px-6 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 md:px-4">
            <div className="flex items-center gap-2">
                <SidebarTrigger className="-ml-1" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>

            <div className="flex items-center gap-3">
                {isGuest ? (
                    <span className="hidden items-center gap-1.5 rounded-full border border-[#e6d2d5] bg-[#fff6f4] px-3 py-1 text-xs font-semibold text-[#7d1933] sm:inline-flex">
                        <Sparkles className="size-3.5" />
                        Guest Mode
                    </span>
                ) : (
                    /* Notifications */
                    <Button
                        variant="ghost"
                        size="icon"
                        className="relative h-9 w-9 cursor-pointer"
                    >
                        <Bell className="!size-5 opacity-80" />
                        {notificationCount > 0 && (
                            <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-medium text-white">
                                {notificationCount}
                            </span>
                        )}
                    </Button>
                )}

                {/* User / Guest menu */}
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            className="h-10 cursor-pointer gap-2 rounded-full pl-1 pr-2"
                        >
                            <Avatar className="size-8 overflow-hidden rounded-full">
                                {!isGuest && (
                                    <AvatarImage
                                        src={auth.user?.avatar}
                                        alt={displayName}
                                    />
                                )}
                                <AvatarFallback className="rounded-lg bg-[#F7E3E0] font-semibold text-[#6B1E28] dark:bg-neutral-700 dark:text-white">
                                    {getInitials(displayName)}
                                </AvatarFallback>
                            </Avatar>
                            <span className="hidden flex-col items-start leading-tight sm:flex">
                                <span className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                                    {displayName}
                                </span>
                                <span className="text-xs text-neutral-500">
                                    {displayRole}
                                </span>
                            </span>
                            <ChevronDown className="hidden size-4 text-neutral-400 sm:block" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-60" align="end">
                        {!isGuest && auth.user ? (
                            <UserMenuContent user={auth.user} />
                        ) : (
                            <>
                                <DropdownMenuLabel className="font-normal">
                                    <div className="flex flex-col space-y-1">
                                        <p className="text-sm font-semibold text-[#3A1A1F]">
                                            {displayName}
                                        </p>
                                        <p className="text-xs text-neutral-500">
                                            {session.email || 'Temporary Guest Access'}
                                        </p>
                                    </div>
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem asChild>
                                    <Link
                                        href={guestRoutes.login()}
                                        className="flex w-full cursor-pointer items-center"
                                    >
                                        <UserCheck className="mr-2 size-4 text-[#6B1E28]" />
                                        Edit Guest Profile
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                    <Link
                                        href={login()}
                                        className="flex w-full cursor-pointer items-center"
                                    >
                                        <LogIn className="mr-2 size-4 text-[#6B1E28]" />
                                        Sign In as Member
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                    <Link
                                        href={register()}
                                        className="flex w-full cursor-pointer items-center"
                                    >
                                        <UserPlus className="mr-2 size-4 text-[#6B1E28]" />
                                        Create Alumni Account
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem asChild>
                                    <Link
                                        href={home()}
                                        onClick={() => clearGuestSession()}
                                        className="flex w-full cursor-pointer items-center text-neutral-600"
                                    >
                                        <Home className="mr-2 size-4" />
                                        Exit Guest Portal
                                    </Link>
                                </DropdownMenuItem>
                            </>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </header>
    );
}
