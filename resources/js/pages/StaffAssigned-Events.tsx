import { Head, router } from '@inertiajs/react';
import {
    AlertCircle,
    CalendarDays,
    Check,
    CheckCircle2,
    Clock,
    MapPin,
    Phone,
    Search,
    Users,
} from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';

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

const STAGES: Array<'All' | PrepStage> = ['All', 'Not Started', 'In Progress', 'Ready'];

export default function AssignedEvents({ events }: Props) {
    const [activeTab, setActiveTab] = useState<'All' | PrepStage>('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [updatingItem, setUpdatingItem] = useState<string | null>(null);

    const stats = useMemo(() => ({
        total: events.length,
        inProgress: events.filter((event) => event.prepStatus === 'In Progress').length,
        ready: events.filter((event) => event.prepStatus === 'Ready').length,
        notStarted: events.filter((event) => event.prepStatus === 'Not Started').length,
    }), [events]);

    const filteredEvents = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        return events.filter((event) => {
            const matchesStage = activeTab === 'All' || event.prepStatus === activeTab;
            const matchesSearch = !query || [
                event.bookingId,
                event.eventType,
                event.venue,
                event.customer,
                event.email,
            ].some((value) => value.toLowerCase().includes(query));

            return matchesStage && matchesSearch;
        });
    }, [events, activeTab, searchQuery]);

    function toggleChecklistItem(event: AssignedEvent, item: ChecklistItem) {
        const key = `${event.id}:${item.id}`;
        setUpdatingItem(key);

        router.patch(`/assigned-events/${event.id}/checklist`, {
            item_id: item.id,
            done: !item.done,
        }, {
            preserveScroll: true,
            onFinish: () => setUpdatingItem(null),
        });
    }

    return (
        <>
            <Head title="Assigned Events" />

            <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="font-serif text-2xl font-bold text-[#3A1A1F] dark:text-neutral-100">
                            Assigned Events
                        </h1>
                        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                            Shared event preparation workspace for all staff and administrators.
                        </p>
                    </div>
                    <div className="rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
                        Shared checklist · changes are saved for everyone
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <StatCard icon={<CalendarDays className="size-5" />} label="Approved Events" value={stats.total} />
                    <StatCard icon={<Clock className="size-5" />} label="In Preparation" value={stats.inProgress} />
                    <StatCard icon={<CheckCircle2 className="size-5" />} label="Venue Prepared" value={stats.ready} />
                    <StatCard icon={<AlertCircle className="size-5" />} label="Not Started" value={stats.notStarted} />
                </div>

                <div className="flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
                        <input
                            type="search"
                            value={searchQuery}
                            onChange={(event) => setSearchQuery(event.target.value)}
                            placeholder="Search by booking, event, venue, or guest..."
                            className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#6B1E28] dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
                        />
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {STAGES.map((stage) => (
                            <button
                                key={stage}
                                type="button"
                                onClick={() => setActiveTab(stage)}
                                className={`rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${activeTab === stage ? 'bg-[#6B1E28] text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300'}`}
                            >
                                {stage}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="space-y-4">
                    {filteredEvents.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center dark:border-neutral-700 dark:bg-neutral-900">
                            <CalendarDays className="mx-auto size-8 text-neutral-400" />
                            <p className="mt-3 text-sm font-semibold text-neutral-700 dark:text-neutral-200">
                                {events.length === 0 ? 'No approved events yet' : 'No matching events'}
                            </p>
                            <p className="mt-1 text-xs text-neutral-500">
                                Approved guest bookings will appear here automatically.
                            </p>
                        </div>
                    ) : filteredEvents.map((event) => {
                        const completedCount = event.checklist.filter((item) => item.done).length;
                        const progress = event.checklist.length
                            ? Math.round((completedCount / event.checklist.length) * 100)
                            : 0;

                        return (
                            <article key={event.id} className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5 dark:border-neutral-800 dark:bg-neutral-900">
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                    <div className="min-w-0">
                                        <p className="font-mono text-xs font-bold text-[#6B1E28] dark:text-[#F7E3E0]">
                                            {event.bookingId}
                                        </p>
                                        <h2 className="mt-1 text-lg font-bold text-neutral-900 dark:text-neutral-100">
                                            {event.eventType}
                                        </h2>
                                        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
                                            {event.customer}
                                        </p>
                                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
                                            <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{event.venue}</span>
                                            <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" />{event.date} · {event.startTime}–{event.endTime}</span>
                                            <span className="inline-flex items-center gap-1"><Users className="size-3.5" />{event.guests} guests</span>
                                            <span className="inline-flex items-center gap-1"><Phone className="size-3.5" />{event.phone}</span>
                                        </div>
                                    </div>
                                    <span className={`w-fit rounded-full px-3 py-1.5 text-xs font-bold ${event.venuePrepared ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'}`}>
                                        {event.venuePrepared ? 'Venue Prepared' : event.prepStatus}
                                    </span>
                                </div>

                                <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
                                    <section className="rounded-xl border border-neutral-100 bg-neutral-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-800/40">
                                        <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                                            Client & Special Requests
                                        </h3>
                                        <p className="mt-3 whitespace-pre-line rounded-lg border border-amber-200/80 bg-amber-50/70 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300">
                                            {event.organizerNotes || 'No special requests were submitted by the client.'}
                                        </p>
                                        <p className="mt-2 text-xs text-neutral-500">
                                            {event.customer} · {event.email}
                                        </p>
                                    </section>

                                    <section className="rounded-xl border border-neutral-100 bg-neutral-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-800/40">
                                        <div className="mb-3 flex items-center justify-between gap-2">
                                            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                                                Staff Preparation Checklist · Venue Inclusions
                                            </h3>
                                            <span className="shrink-0 text-[11px] font-semibold text-neutral-500">
                                                {completedCount}/{event.checklist.length}
                                            </span>
                                        </div>
                                        <div className="space-y-2">
                                            {event.checklist.map((item) => {
                                                const key = `${event.id}:${item.id}`;

                                                return (
                                                    <label key={item.id} className="flex cursor-pointer items-start gap-2.5 rounded-lg p-1.5 text-xs hover:bg-neutral-100/70 dark:hover:bg-neutral-800/70">
                                                        <input
                                                            type="checkbox"
                                                            checked={item.done}
                                                            disabled={updatingItem === key}
                                                            onChange={() => toggleChecklistItem(event, item)}
                                                            className="mt-0.5 size-4 rounded border-neutral-300 text-[#6B1E28] focus:ring-[#6B1E28] dark:border-neutral-700 dark:bg-neutral-800"
                                                        />
                                                        <span className={item.done ? 'text-neutral-400 line-through' : 'font-medium text-neutral-800 dark:text-neutral-200'}>
                                                            {item.text}
                                                        </span>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                        <div className="mt-3 h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700">
                                            <div className="h-full rounded-full bg-[#6B1E28] transition-all" style={{ width: `${progress}%` }} />
                                        </div>
                                        <p className="mt-2 text-right text-[11px] text-neutral-500">{progress}% complete</p>
                                    </section>
                                </div>

                                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-3 dark:border-neutral-800">
                                    <span className="text-xs text-neutral-500">Visible to all staff and administrators · refresh to see other users’ latest changes</span>
                                    {event.venuePrepared ? (
                                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                                            <Check className="size-4" />Venue Prepared
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                                            <Clock className="size-4" />Preparation in progress
                                        </span>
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

function StatCard({ icon, label, value }: { icon: ReactNode; label: string; value: number }) {
    return (
        <div className="flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F7E3E0] text-[#6B1E28] dark:bg-[#6B1E28]/20 dark:text-[#F7E3E0]">
                {icon}
            </div>
            <div>
                <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{label}</p>
                <p className="text-xl font-bold text-neutral-900 dark:text-neutral-100">{value}</p>
            </div>
        </div>
    );
}

AssignedEvents.layout = {
    breadcrumbs: [{ title: 'Assigned Events', href: '/assigned-events' }],
};
