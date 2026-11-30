import { Head, router } from '@inertiajs/react';
import {
    AlertCircle,
    Calendar,
    CalendarDays,
    Check,
    CheckCircle2,
    Clock,
    MapPin,
    Phone,
    Search,
    Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';

type PrepStage = 'Not Started' | 'In Progress' | 'Ready';

type ChecklistItem = {
    id: string;
    text: string;
    done: boolean;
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
    prepStatus: PrepStage;
    organizerNotes: string;
    checklist: ChecklistItem[];
    venuePrepared: boolean;
};

type Props = {
    events: AssignedEvent[];
};

const STAGES: PrepStage[] = ['Not Started', 'In Progress', 'Ready'];

export default function AssignedEvents({ events }: Props) {
    const [activeTab, setActiveTab] = useState<'All' | PrepStage>('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [updatingItem, setUpdatingItem] = useState<string | null>(null);
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    const stats = useMemo(() => ({
        total: events.length,
        inProgress: events.filter((event) => event.prepStatus === 'In Progress').length,
        ready: events.filter((event) => event.prepStatus === 'Ready').length,
        notStarted: events.filter((event) => event.prepStatus === 'Not Started').length,
    }), [events]);

    const filteredEvents = useMemo(() => events.filter((event) => {
        const matchesTab = activeTab === 'All' || event.prepStatus === activeTab;
        const query = searchQuery.toLowerCase();
        const matchesQuery = !query
            || event.eventType.toLowerCase().includes(query)
            || event.venue.toLowerCase().includes(query)
            || event.customer.toLowerCase().includes(query)
            || event.bookingId.toLowerCase().includes(query);

        return matchesTab && matchesQuery;
    }), [events, activeTab, searchQuery]);

    function toggleChecklistItem(event: AssignedEvent, item: ChecklistItem) {
        setUpdatingItem(`${event.id}:${item.id}`);

        router.patch(
            `/assigned-events/${event.id}/checklist`,
            { item_id: item.id, done: !item.done },
            {
                preserveScroll: true,
                onSuccess: () => setToastMessage('Preparation checklist updated.'),
                onError: () => setToastMessage('Could not update this item. Please refresh and try again.'),
                onFinish: () => setUpdatingItem(null),
            },
        );
    }

    function stageBadge(stage: PrepStage) {
        switch (stage) {
            case 'Ready':
                return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300';
            case 'In Progress':
                return 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300';
            default:
                return 'border-neutral-200 bg-neutral-100 text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-400';
        }
    }

    return (
        <>
            <Head title="Assigned Events (Staff)" />
            <div className="flex flex-1 flex-col gap-6 bg-white p-4 sm:p-6 dark:bg-neutral-950">
                {toastMessage && (
                    <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#6B1E28] px-4 py-3 text-sm font-medium text-white shadow-xl">
                        {toastMessage}
                        <button type="button" onClick={() => setToastMessage(null)} className="ml-3 font-bold">×</button>
                    </div>
                )}

                <div>
                    <h1 className="font-serif text-2xl font-bold tracking-tight text-[#3A1A1F] sm:text-3xl dark:text-neutral-100">
                        Assigned Events & Coordination
                    </h1>
                    <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                        Shared preparation checklist for all approved guest bookings. Changes are visible to the entire staff team.
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                    <StatCard icon={<CalendarDays className="size-5" />} label="Approved Events" value={stats.total} />
                    <StatCard icon={<Clock className="size-5" />} label="In Prep" value={stats.inProgress} />
                    <StatCard icon={<CheckCircle2 className="size-5" />} label="Venue Prepared" value={stats.ready} />
                    <StatCard icon={<AlertCircle className="size-5" />} label="Not Started" value={stats.notStarted} />
                </div>

                <div className="flex flex-col justify-between gap-3 rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center dark:border-neutral-800 dark:bg-neutral-900">
                    <div className="flex items-center gap-1.5 overflow-x-auto">
                        {(['All', 'Not Started', 'In Progress', 'Ready'] as const).map((stage) => (
                            <button key={stage} type="button" onClick={() => setActiveTab(stage)}
                                className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${activeTab === stage ? 'bg-[#6B1E28] text-white' : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'}`}>
                                {stage}
                            </button>
                        ))}
                    </div>
                    <div className="relative min-w-[200px] flex-1 sm:w-64">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
                        <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)}
                            placeholder="Search event, venue, customer..."
                            className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-2 pl-10 pr-3.5 text-xs text-neutral-800 placeholder:text-neutral-400 focus:border-[#6B1E28] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200" />
                    </div>
                </div>

                <div className="space-y-4">
                    {filteredEvents.length === 0 ? (
                        <div className="rounded-2xl border border-neutral-200/80 bg-white py-16 text-center shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                            <CalendarDays className="mx-auto mb-2 size-8 text-neutral-300 dark:text-neutral-600" />
                            <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">No approved events match this filter.</p>
                            <p className="mt-1 text-xs text-neutral-400">Approved guest bookings will appear here automatically.</p>
                        </div>
                    ) : filteredEvents.map((event) => {
                        const completedCount = event.checklist.filter((item) => item.done).length;
                        const progress = event.checklist.length ? Math.round((completedCount / event.checklist.length) * 100) : 0;

                        return (
                            <article key={event.id} className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                                <div className="flex flex-col justify-between gap-3 border-b border-neutral-100 pb-4 sm:flex-row sm:items-start dark:border-neutral-800">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-mono text-xs font-bold text-[#6B1E28] dark:text-[#F7E3E0]">{event.bookingId}</span>
                                            <h3 className="font-serif text-lg font-bold text-neutral-900 dark:text-neutral-100">{event.eventType}</h3>
                                        </div>
                                        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
                                            <span className="flex items-center gap-1"><MapPin className="size-3.5" />{event.venue}</span>
                                            <span className="flex items-center gap-1"><Calendar className="size-3.5" />{event.date} · {event.startTime} - {event.endTime}</span>
                                            <span className="flex items-center gap-1"><Users className="size-3.5" />{event.guests} pax</span>
                                            <span className="flex items-center gap-1"><Phone className="size-3.5" />{event.phone}</span>
                                        </div>
                                    </div>
                                    <span className={`w-fit rounded-full border px-3 py-1 text-xs font-semibold ${stageBadge(event.prepStatus)}`}>{event.prepStatus}</span>
                                </div>

                                <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
                                    <section className="space-y-3 rounded-xl border border-neutral-100 bg-neutral-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-800/40">
                                        <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Guest Special Requests</h4>
                                        <div className="rounded-lg border border-amber-200/80 bg-amber-50/70 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300">
                                            {event.organizerNotes || 'No additional special requests were submitted.'}
                                        </div>
                                        <p className="text-xs text-neutral-500">{event.customer} · {event.email}</p>
                                    </section>

                                    <section className="rounded-xl border border-neutral-100 bg-neutral-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-800/40">
                                        <div className="mb-3 flex items-center justify-between gap-2">
                                            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Staff Preparation Checklist</h4>
                                            <span className="text-[11px] font-semibold text-neutral-500">{completedCount} of {event.checklist.length} completed</span>
                                        </div>
                                        <div className="space-y-2">
                                            {event.checklist.map((item) => {
                                                const key = `${event.id}:${item.id}`;
                                                return (
                                                    <label key={item.id} className="flex cursor-pointer items-start gap-2.5 rounded-lg p-1.5 text-xs hover:bg-neutral-100/70 dark:hover:bg-neutral-800/70">
                                                        <input type="checkbox" checked={item.done} disabled={updatingItem === key}
                                                            onChange={() => toggleChecklistItem(event, item)}
                                                            className="mt-0.5 size-4 rounded border-neutral-300 text-[#6B1E28] focus:ring-[#6B1E28] dark:border-neutral-700 dark:bg-neutral-800" />
                                                        <span className={item.done ? 'text-neutral-400 line-through' : 'font-medium text-neutral-800 dark:text-neutral-200'}>{item.text}</span>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                        <div className="mt-3 h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700">
                                            <div className="h-full rounded-full bg-[#6B1E28] transition-all" style={{ width: `${progress}%` }} />
                                        </div>
                                    </section>
                                </div>

                                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-3 dark:border-neutral-800">
                                    <span className="text-xs text-neutral-500">Shared checklist · visible to all staff</span>
                                    {event.venuePrepared ? (
                                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400"><Check className="size-4" />Venue Prepared</span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400"><Clock className="size-4" />Preparation in progress</span>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </div>
            </div>
        </>
    );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
    return (
        <div className="flex items-center gap-3.5 rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-sm sm:p-5 dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#F7E3E0] text-[#6B1E28] dark:bg-[#6B1E28]/20 dark:text-[#F7E3E0]">{icon}</div>
            <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{label}</p>
                <p className="text-xl font-bold text-neutral-900 sm:text-2xl dark:text-neutral-100">{value}</p>
            </div>
        </div>
    );
}

AssignedEvents.layout = {
    breadcrumbs: [{ title: 'Assigned Events', href: '/assigned-events' }],
};
