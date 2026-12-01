import { Head, router, usePoll } from '@inertiajs/react';
import {
    AlertCircle,
    CalendarDays,
    Check,
    CheckCircle2,
    Clock,
    Mail,
    MapPin,
    Phone,
    Search,
    Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';

type PrepStage = 'Not Started' | 'In Progress' | 'Ready';

type ChecklistItem = {
    key: string;
    text: string;
    done: boolean;
};

type ChecklistGroup = {
    key: string;
    title: string;
    items: ChecklistItem[];
    completedCount: number;
    totalCount: number;
};

type AssignedEvent = {
    id: number;
    bookingId: string;
    eventType: string;
    venue: string;
    date: string;
    startTime: string;
    endTime: string;
    guests: number;
    customer: string;
    phone: string;
    email: string;
    specialRequests: string;
    packageName: string | null;
    checklistGroups: ChecklistGroup[];
    prepStatus: PrepStage;
    venueReady: boolean;
    completedCount: number;
    totalCount: number;
};

type Props = {
    events: AssignedEvent[];
};

const STAGES: Array<'All' | PrepStage> = [
    'All',
    'Not Started',
    'In Progress',
    'Ready',
];

export default function AssignedEvents({ events }: Props) {
    usePoll(10000);
    const [activeTab, setActiveTab] = useState<'All' | PrepStage>('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [savingId, setSavingId] = useState<number | null>(null);
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    const stats = useMemo(() => ({
        total: events.length,
        inProgress: events.filter((event) => event.prepStatus === 'In Progress').length,
        ready: events.filter((event) => event.venueReady).length,
        notStarted: events.filter((event) => event.prepStatus === 'Not Started').length,
    }), [events]);

    const filteredEvents = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        return events.filter((event) => {
            const matchesStage = activeTab === 'All' || event.prepStatus === activeTab;
            const matchesQuery = !query || [
                event.bookingId,
                event.eventType,
                event.venue,
                event.customer,
                event.phone,
                event.email,
            ].some((value) => value.toLowerCase().includes(query));

            return matchesStage && matchesQuery;
        });
    }, [events, activeTab, searchQuery]);

    function toggleChecklist(event: AssignedEvent, itemKey: string) {
        const completedInclusions = event.checklistGroups
            .flatMap((group) => group.items)
            .filter((item) => item.key === itemKey ? !item.done : item.done)
            .map((item) => item.key);

        setSavingId(event.id);
        router.patch(
            `/assigned-events/${event.id}/checklist`,
            { completedInclusions },
            {
                preserveScroll: true,
                onSuccess: () => setToastMessage('Preparation checklist saved.'),
                onError: () => window.alert('Could not save the checklist. Please try again.'),
                onFinish: () => setSavingId(null),
            },
        );
    }

    const badgeClass = (stage: PrepStage) => {
        if (stage === 'Ready') return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300';
        if (stage === 'In Progress') return 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300';
        return 'border-neutral-200 bg-neutral-100 text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300';
    };

    return (
        <>
            <Head title="Assigned Events (Staff)" />
            <div className="flex flex-1 flex-col gap-6 bg-white p-4 sm:p-6 dark:bg-neutral-950">
                {toastMessage && (
                    <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-[#6B1E28] px-4 py-3 text-sm font-medium text-white shadow-xl">
                        <Check className="size-4" />
                        {toastMessage}
                        <button type="button" className="ml-2 underline" onClick={() => setToastMessage(null)}>Dismiss</button>
                    </div>
                )}

                <header>
                    <h1 className="font-serif text-2xl font-bold tracking-tight text-[#3A1A1F] sm:text-3xl dark:text-neutral-100">
                        Assigned Events & Coordination
                    </h1>
                    <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                        Review confirmed bookings, guest requests, and venue preparation tasks.
                    </p>
                </header>

                <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                        { label: 'Assigned Events', value: stats.total, icon: CalendarDays },
                        { label: 'In Preparation', value: stats.inProgress, icon: Clock },
                        { label: 'Ready for Event', value: stats.ready, icon: CheckCircle2 },
                        { label: 'Not Started', value: stats.notStarted, icon: AlertCircle },
                    ].map(({ label, value, icon: Icon }) => (
                        <div key={label} className="flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                            <Icon className="size-5 shrink-0 text-[#6B1E28] dark:text-[#F7E3E0]" />
                            <div>
                                <p className="text-xs text-neutral-500 dark:text-neutral-400">{label}</p>
                                <p className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">{value}</p>
                            </div>
                        </div>
                    ))}
                </section>

                <section className="flex flex-col justify-between gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center dark:border-neutral-800 dark:bg-neutral-900">
                    <div className="flex gap-1.5 overflow-x-auto">
                        {STAGES.map((stage) => (
                            <button
                                key={stage}
                                type="button"
                                onClick={() => setActiveTab(stage)}
                                className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold ${activeTab === stage ? 'bg-[#6B1E28] text-white' : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'}`}
                            >
                                {stage}
                            </button>
                        ))}
                    </div>
                    <div className="relative min-w-[220px] sm:w-72">
                        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
                        <input
                            value={searchQuery}
                            onChange={(event) => setSearchQuery(event.target.value)}
                            placeholder="Search event, venue, or client..."
                            className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-2 pl-9 pr-3 text-sm dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
                        />
                    </div>
                </section>

                <section className="space-y-4">
                    {filteredEvents.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-neutral-300 py-14 text-center dark:border-neutral-700">
                            <CalendarDays className="mx-auto mb-2 size-8 text-neutral-400" />
                            <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">No assigned events found.</p>
                            <p className="mt-1 text-xs text-neutral-500">Approved reservations will appear here.</p>
                        </div>
                    ) : filteredEvents.map((event) => (
                        <article key={event.id} className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                            <div className="flex flex-col justify-between gap-3 border-b border-neutral-100 pb-4 sm:flex-row sm:items-start dark:border-neutral-800">
                                <div>
                                    <p className="font-mono text-xs font-bold text-[#6B1E28] dark:text-[#F7E3E0]">{event.bookingId}</p>
                                    <h2 className="mt-1 font-serif text-xl font-bold text-neutral-900 dark:text-neutral-100">{event.eventType}</h2>
                                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-neutral-500 dark:text-neutral-400">
                                        <span className="flex items-center gap-1"><MapPin className="size-3.5" />{event.venue}</span>
                                        {event.packageName && <span className="flex items-center gap-1"><CheckCircle2 className="size-3.5" />{event.packageName}</span>}
                                        <span className="flex items-center gap-1"><CalendarDays className="size-3.5" />{event.date} · {event.startTime} – {event.endTime}</span>
                                        <span className="flex items-center gap-1"><Users className="size-3.5" />{event.guests} guests</span>
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${badgeClass(event.prepStatus)}`}>{event.prepStatus}</span>
                                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${event.venueReady ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                                        Venue: {event.venueReady ? 'Ready' : 'Not Ready'}
                                    </span>
                                </div>
                            </div>

                            <div className="grid gap-5 pt-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                                <div className="space-y-4">
                                    <div>
                                        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-neutral-500">Client / Organizer</h3>
                                        <div className="space-y-2 rounded-xl bg-neutral-50 p-3 text-sm dark:bg-neutral-800/60">
                                            <p className="font-semibold text-neutral-900 dark:text-neutral-100">{event.customer}</p>
                                            <p className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300"><Phone className="size-3.5" />{event.phone || 'No phone provided'}</p>
                                            <p className="flex items-center gap-2 break-all text-xs text-neutral-600 dark:text-neutral-300"><Mail className="size-3.5" />{event.email || 'No email provided'}</p>
                                        </div>
                                    </div>
                                    <div>
                                        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-neutral-500">Client Special Requests</h3>
                                        <div className="min-h-20 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-sm text-neutral-700 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-neutral-200">
                                            {event.specialRequests || 'No special requests submitted.'}
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <div className="mb-2 flex items-center justify-between gap-2">
                                        <div>
                                            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">Preparation Checklist</h3>
                                            <p className="mt-0.5 text-[11px] text-neutral-400">Venue setup, package inclusions, and client-selected extras</p>
                                        </div>
                                        <span className="shrink-0 text-xs font-semibold text-neutral-500">{event.completedCount}/{event.totalCount} complete</span>
                                    </div>
                                    {event.checklistGroups.length === 0 ? (
                                        <p className="rounded-xl border border-dashed border-neutral-300 p-4 text-xs text-neutral-500 dark:border-neutral-700">No preparation items are attached to this booking.</p>
                                    ) : (
                                        <div className="space-y-2">
                                            {event.checklistGroups.map((group, index) => (
                                                <details key={group.key} open={index === 0} className="group overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800">
                                                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-neutral-50 px-3 py-3 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-100 [&::-webkit-details-marker]:hidden dark:bg-neutral-800/70 dark:text-neutral-100 dark:hover:bg-neutral-800">
                                                        <span>{group.title}</span>
                                                        <span className="flex shrink-0 items-center gap-2">
                                                            <span className={group.completedCount === group.totalCount ? 'rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-neutral-600 dark:bg-neutral-900 dark:text-neutral-300'}>
                                                                {group.completedCount}/{group.totalCount}
                                                            </span>
                                                            <span aria-hidden="true" className="text-neutral-400 transition-transform group-open:rotate-180">⌄</span>
                                                        </span>
                                                    </summary>
                                                    <div className="space-y-2 p-2">
                                                        {group.items.map((item) => (
                                                            <label key={item.key} className="flex cursor-pointer items-start gap-3 rounded-lg border border-neutral-100 p-3 text-sm hover:bg-neutral-50 dark:border-neutral-800/70 dark:hover:bg-neutral-800/60">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={item.done}
                                                                    disabled={savingId === event.id}
                                                                    onChange={() => toggleChecklist(event, item.key)}
                                                                    className="mt-0.5 size-4 accent-[#6B1E28]"
                                                                />
                                                                <span className={item.done ? 'text-neutral-400 line-through' : 'text-neutral-800 dark:text-neutral-200'}>{item.text}</span>
                                                            </label>
                                                        ))}
                                                    </div>
                                                </details>
                                            ))}
                                        </div>
                                    )}
                                    <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-neutral-50 px-3 py-2 text-xs dark:bg-neutral-800/60">
                                        <span className="text-neutral-500">Mark every item complete to finish event preparation.</span>
                                        <strong className={event.venueReady ? 'shrink-0 text-emerald-700 dark:text-emerald-300' : 'shrink-0 text-amber-700 dark:text-amber-300'}>{event.venueReady ? 'Ready' : 'Pending'}</strong>
                                    </div>
                                </div>
                            </div>
                        </article>
                    ))}
                </section>
            </div>
        </>
    );
}

AssignedEvents.layout = {
    breadcrumbs: [{ title: 'Assigned Events', href: '/assigned-events' }],
};
