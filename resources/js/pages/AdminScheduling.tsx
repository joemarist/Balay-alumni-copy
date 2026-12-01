import { Head, router, usePage } from '@inertiajs/react';
import React, { useMemo, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { BlockDatesModal } from '@/components/scheduling/BlockDatesModal';
import { DayReservationsModal } from '@/components/scheduling/DayReservationsModal';
import { DesktopMonthGrid } from '@/components/scheduling/DesktopMonthGrid';
import { DesktopWeekGrid } from '@/components/scheduling/DesktopWeekGrid';
import { IconBan, IconLeft, IconMenu } from '@/components/scheduling/icons';
import { MobileAgenda } from '@/components/scheduling/MobileAgenda';
import { MobileMonthGrid } from '@/components/scheduling/MobileMonthGrid';
import { QuickAddModal } from '@/components/scheduling/QuickAddModal';
import { ReservationDetailModal } from '@/components/scheduling/ReservationDetailModal';
import { SchedulingContext } from '@/components/scheduling/SchedulingContext';
import type { DayDetails, QuickAddData, SchedulingContextValue } from '@/components/scheduling/SchedulingContext';
import { SchedulingToolbar } from '@/components/scheduling/SchedulingToolbar';
import { ToastStack } from '@/components/scheduling/ToastStack';
import { VenueSidebar } from '@/components/scheduling/VenueSidebar';
import { cn, formatDateStr, getWeekStart, groupByDate, mapBlock, mapReservation } from '@/components/scheduling/utils';
import type { FilterType, PageProps, ToastMessage, ToastType, ViewMode } from '@/components/scheduling/types';


export default function AdminScheduling() {
    const {
        venues: backendVenues,
        packages: backendPackages,
        reservations: backendReservations,
        blocks: backendBlocks,
    } = usePage<PageProps>().props;


    // Data always comes from the server props, there is no local copy to keep in sync
    const venues = useMemo(() => backendVenues ?? [], [backendVenues]);
    const packages = useMemo(() => backendPackages ?? [], [backendPackages]);
    const reservations = useMemo(() => (backendReservations ?? []).map(mapReservation), [backendReservations]);
    const blocks = useMemo(() => (backendBlocks ?? []).map(mapBlock), [backendBlocks]);
    const reservationsByDate = useMemo(() => groupByDate(reservations), [reservations]);
    const blocksByDate = useMemo(() => groupByDate(blocks), [blocks]);


    // View state
    const [currentDate, setCurrentDate] = useState(new Date());
    const [viewMode, setViewMode] = useState<ViewMode>('week');
    const [searchQuery, setSearchQuery] = useState('');
    const [activeFilter, setActiveFilter] = useState<FilterType>('All');
    const [selectedMobileDate, setSelectedMobileDate] = useState(formatDateStr(new Date()));
    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
    const [toasts, setToasts] = useState<ToastMessage[]>([]);


    // Modal state
    const [selectedResId, setSelectedResId] = useState<number | null>(null);
    const [selectedDayDetails, setSelectedDayDetails] = useState<DayDetails | null>(null);
    const [quickAddData, setQuickAddData] = useState<QuickAddData | null>(null);
    const [showBlockModal, setShowBlockModal] = useState(false);

    const selectedRes = reservations.find(r => r.id === selectedResId) ?? null;

    const visibleVenues = useMemo(
        () => venues.filter(v => v.name.toLowerCase().includes(searchQuery.toLowerCase())),
        [venues, searchQuery]
    );

    const weekDates = useMemo(() => {
        const start = getWeekStart(currentDate);

        return Array.from({ length: 7 }, (_, i) => {
            const d = new Date(start);
            d.setDate(start.getDate() + i);

            return d;
        });
    }, [currentDate]);

    const periodLabel = viewMode === 'week'
        ? `${weekDates[0].toLocaleDateString('default', { month: 'short', day: 'numeric' })} - ${weekDates[6].toLocaleDateString('default', { month: 'short', day: 'numeric' })}`
        : currentDate.toLocaleDateString('default', { month: 'long', year: 'numeric' });


    // Helpers

    const showToast = (message: string, type: ToastType = 'success') => {
        const id = Date.now() + Math.random();
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
    };

    const handleJumpToday = () => {
        const today = new Date();
        setCurrentDate(today);
        setSelectedMobileDate(formatDateStr(today));
    };

    const shiftPeriod = (direction: 1 | -1) => {
        const d = new Date(currentDate);

        if (viewMode === 'week') {
            d.setDate(d.getDate() + 7 * direction);
            setSelectedMobileDate(formatDateStr(getWeekStart(d)));
        } else {
            d.setDate(1);
            d.setMonth(d.getMonth() + direction);
        }

        setCurrentDate(d);
    };


    // Server actions

    const toggleVenue = (id: number) => {
        router.patch(`/venues/${id}/availability`, { audit_page: 'Scheduling' }, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => showToast('Venue availability updated successfully.'),
            onError: () => showToast('Failed to update venue availability. Please try again.', 'error'),
        });
    };

    const unblockVenueDate = (venueId: number, dateStr: string) => {
        const block = blocks.find(b => b.venueId === venueId && b.date === dateStr);

        if (!block) {
            return;
        }

        router.delete(`/admin-scheduling/blocks/${block.id}`, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => showToast('Venue date unblocked successfully.'),
            onError: () => showToast('Unable to unblock this venue date.', 'error'),
        });
    };


    const contextValue: SchedulingContextValue = {
        venues,
        visibleVenues,
        packages,
        reservations,
        blocks,
        reservationsByDate,
        blocksByDate,
        viewMode,
        setViewMode,
        activeFilter,
        setActiveFilter,
        searchQuery,
        setSearchQuery,
        weekDates,
        currentDate,
        setCurrentDate,
        periodLabel,
        selectedMobileDate,
        setSelectedMobileDate,
        handleJumpToday,
        shiftPeriod,
        showToast,
        toggleVenue,
        unblockVenueDate,
        setSelectedResId,
        setSelectedDayDetails,
        setQuickAddData,
        setShowBlockModal,
    };

    return (
        <SchedulingContext.Provider value={contextValue}>
            <Head title="Scheduling" />
            <style>{`.hide-scrollbar::-webkit-scrollbar { display: none; } .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }`}</style>

            <ToastStack toasts={toasts} />

            <div className="flex flex-col h-screen overflow-hidden bg-gray-50 dark:bg-[#0B1120] text-gray-900 dark:text-slate-200 font-sans selection:bg-[#7D1933] selection:text-white min-w-0 w-full">
                <header className="bg-white dark:bg-[#0F172A] border-b border-gray-200 dark:border-slate-800 p-4 md:px-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 flex-shrink-0 min-w-0 w-full">
                    <div className="min-w-0 flex-1 w-full mb-1 sm:mb-0">
                        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white tracking-tight truncate w-full">Scheduling & Availability</h1>
                        <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5 truncate w-full">Manage venue capacity and event conflicts</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto flex-shrink-0">
                        <button onClick={() => setShowBlockModal(true)} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 min-h-[44px] bg-rose-700 hover:bg-rose-600 text-white rounded-lg text-sm font-bold transition-all shadow-sm min-w-0">
                            <IconBan className="w-4 h-4 flex-shrink-0" /> <span className="truncate">Bulk Block</span>
                        </button>
                    </div>
                </header>

                <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-w-0 w-full">
                    <div className="lg:hidden bg-white dark:bg-[#0F172A] border-b border-gray-200 dark:border-slate-800 p-4 flex flex-col gap-4 flex-shrink-0 z-10 w-full min-w-0">
                        <button onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)} className="w-full flex items-center justify-between p-3.5 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl text-sm font-bold text-gray-900 dark:text-slate-200 min-h-[44px] min-w-0">
                            <div className="flex items-center gap-2 min-w-0">
                                <IconMenu className="w-4 h-4 text-gray-500 flex-shrink-0" />
                                <span className="truncate">Venues ({venues.length})</span>
                            </div>
                            <IconLeft className={cn('w-4 h-4 transition-transform text-gray-400 flex-shrink-0', mobileSidebarOpen ? '-rotate-90' : 'rotate-180')} />
                        </button>
                        {mobileSidebarOpen && (
                            <div className="max-h-[50vh] overflow-hidden rounded-xl border border-gray-200 dark:border-slate-800 flex flex-col min-w-0">
                                <VenueSidebar />
                            </div>
                        )}
                    </div>

                    <aside className="hidden lg:flex w-64 bg-white dark:bg-[#0F172A] border-r border-gray-200 dark:border-slate-800 flex-col flex-shrink-0 h-full z-20 overflow-hidden min-w-0">
                        <VenueSidebar />
                    </aside>

                    <main className="flex-1 flex flex-col overflow-hidden min-w-0 w-full">
                        <SchedulingToolbar />

                        <div className="flex-1 overflow-hidden p-4 lg:p-6 bg-gray-50 dark:bg-[#0B1120] flex flex-col min-w-0">
                            <div className="hidden lg:flex flex-col h-full w-full overflow-hidden min-w-0">
                                {viewMode === 'week' ? <DesktopWeekGrid /> : <DesktopMonthGrid />}
                            </div>
                            <div className="flex lg:hidden flex-col h-full w-full overflow-hidden min-w-0">
                                {viewMode === 'week' ? <MobileAgenda /> : <MobileMonthGrid />}
                            </div>
                        </div>
                    </main>
                </div>

                {selectedRes && <ReservationDetailModal res={selectedRes} onClose={() => setSelectedResId(null)} />}
                {selectedDayDetails && <DayReservationsModal dateStr={selectedDayDetails.dateStr} venueId={selectedDayDetails.venueId} onClose={() => setSelectedDayDetails(null)} />}
                {quickAddData && <QuickAddModal data={quickAddData} onClose={() => setQuickAddData(null)} />}
                {showBlockModal && <BlockDatesModal onClose={() => setShowBlockModal(false)} />}
            </div>
        </SchedulingContext.Provider>
    );
}


AdminScheduling.layout = (page: React.ReactNode) => (
    <AppLayout
        breadcrumbs={[
            {
                title: 'Scheduling',
                href: '/admin-scheduling',
            },
        ]}
    >
        {page}
    </AppLayout>
);
