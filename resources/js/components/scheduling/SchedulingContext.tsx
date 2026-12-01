import { createContext, useContext } from 'react';
import type { Block, FilterType, GuestPackage, Reservation, ToastType, Venue, ViewMode } from './types';


export interface DayDetails {
    dateStr: string;
    venueId?: number;
}

export interface QuickAddData {
    venueId: number | null;
    date: string;
}

export interface SchedulingContextValue {
    // Data
    venues: Venue[];
    visibleVenues: Venue[];
    packages: GuestPackage[];
    reservations: Reservation[];
    blocks: Block[];
    reservationsByDate: Map<string, Reservation[]>;
    blocksByDate: Map<string, Block[]>;

    // View state
    viewMode: ViewMode;
    setViewMode: (mode: ViewMode) => void;
    activeFilter: FilterType;
    setActiveFilter: (filter: FilterType) => void;
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    weekDates: Date[];
    currentDate: Date;
    setCurrentDate: (date: Date) => void;
    periodLabel: string;
    selectedMobileDate: string;
    setSelectedMobileDate: (dateStr: string) => void;
    handleJumpToday: () => void;
    shiftPeriod: (direction: 1 | -1) => void;

    // Actions
    showToast: (message: string, type?: ToastType) => void;
    toggleVenue: (id: number) => void;
    unblockVenueDate: (venueId: number, dateStr: string) => void;

    // Modal openers
    setSelectedResId: (id: number | null) => void;
    setSelectedDayDetails: (details: DayDetails | null) => void;
    setQuickAddData: (data: QuickAddData | null) => void;
    setShowBlockModal: (show: boolean) => void;
}


export const SchedulingContext = createContext<SchedulingContextValue | null>(null);

export function useScheduling() {
    const context = useContext(SchedulingContext);

    if (!context) {
        throw new Error('useScheduling must be used inside SchedulingContext.Provider');
    }

    return context;
}
