import { Head, router } from '@inertiajs/react';
import { Activity, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Download, Filter, Search, ShieldCheck, UserRound, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';

type Level = 'info' | 'warning' | 'danger' | 'success';
type Log = { id: string; timestamp: string; causer: string; causerRole: string; subject: string; action: string; description: string; event: string; level: Level; properties: string };
type Props = {
    logs: { data: Log[]; current_page: number; last_page: number; per_page: number; total: number; from: number | null; to: number | null };
    filters: { search: string; event: string; from: string; to: string; per_page: number };
    todayCount: number;
};
type AuditProps = { old?: Record<string, unknown>; attributes?: Record<string, unknown>; details?: Record<string, unknown> };

const fieldClass = 'h-10 w-full rounded-lg border border-neutral-200 bg-white px-3 text-sm text-neutral-800 outline-none transition placeholder:text-neutral-400 focus:border-[#6B1E28] focus:ring-2 focus:ring-[#6B1E28]/10 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100';
const badgeClass: Record<Level, string> = {
    success: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300',
    info: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300',
    warning: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300',
    danger: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300',
};
const valueText = (value: unknown): string => {
    if (value === null || value === undefined || value === '') return '—';
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (Array.isArray(value)) return value.length ? value.map((item) => typeof item === 'object' && item !== null ? JSON.stringify(item) : String(item)).join(', ') : 'None';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
};
const parseProperties = (raw: string): AuditProps => {
    try { return JSON.parse(raw) as AuditProps; } catch { return {}; }
};

export default function ActivityLogs({ logs, filters, todayCount }: Props) {
    const [search, setSearch] = useState(filters.search);
    const [event, setEvent] = useState(filters.event);
    const [from, setFrom] = useState(filters.from);
    const [to, setTo] = useState(filters.to);
    const activeFilters = useMemo(() => [filters.search, filters.event, filters.from, filters.to].filter(Boolean).length, [filters]);
    const query = new URLSearchParams({ search: filters.search, event: filters.event, from: filters.from, to: filters.to }).toString();

    function apply(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        router.get('/activity-logs', { search, event, from, to, per_page: filters.per_page, page: 1 }, { preserveState: true, preserveScroll: true, replace: true });
    }
    function clear() {
        setSearch(''); setEvent(''); setFrom(''); setTo('');
        router.get('/activity-logs', { per_page: filters.per_page }, { preserveState: true, preserveScroll: true, replace: true });
    }
    function visit(page: number, perPage = filters.per_page) {
        router.get('/activity-logs', { search: filters.search, event: filters.event, from: filters.from, to: filters.to, per_page: perPage, page }, { preserveState: true, preserveScroll: true });
    }

    return (
        <>
            <Head title="Activity Logs" />
            <main className="flex min-w-0 flex-1 flex-col gap-5 bg-background p-4 font-sans text-foreground sm:p-6">
                <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#F7E3E0] text-[#6B1E28] dark:bg-[#6B1E28]/25 dark:text-[#F7C9C5]"><ShieldCheck className="size-5" /></div>
                        <div>
                            <h1 className="text-2xl font-semibold tracking-tight text-[#3A1A1F] dark:text-neutral-100">Activity Logs</h1>
                            <p className="mt-1 text-sm text-muted-foreground">Review administrative actions and track changes across the system.</p>
                        </div>
                    </div>
                    <a href={'/activity-logs/export?' + query} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground shadow-sm transition hover:bg-muted">
                        <Download className="size-4" /> Export CSV
                    </a>
                </header>

                <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                        <div className="flex items-center justify-between text-sm font-medium text-muted-foreground">Matching activities <Activity className="size-4 text-[#6B1E28]" /></div>
                        <p className="mt-2 text-2xl font-semibold tabular-nums">{logs.total.toLocaleString()}</p>
                        <p className="mt-1 text-xs text-muted-foreground">Across the full filtered history</p>
                    </div>
                    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                        <div className="flex items-center justify-between text-sm font-medium text-muted-foreground">Recorded today <CalendarDays className="size-4 text-[#6B1E28]" /></div>
                        <p className="mt-2 text-2xl font-semibold tabular-nums">{todayCount.toLocaleString()}</p>
                        <p className="mt-1 text-xs text-muted-foreground">All admin activity · Philippine time</p>
                    </div>
                    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                        <div className="flex items-center justify-between text-sm font-medium text-muted-foreground">Current page <Activity className="size-4 text-[#6B1E28]" /></div>
                        <p className="mt-2 text-2xl font-semibold tabular-nums">{logs.current_page} <span className="text-base font-normal text-muted-foreground">/ {Math.max(logs.last_page, 1)}</span></p>
                        <p className="mt-1 text-xs text-muted-foreground">Newest activity appears first</p>
                    </div>
                </section>

                <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                    <div className="border-b border-border px-4 py-4 sm:px-5">
                        <div className="flex items-center gap-2 text-sm font-semibold"><Filter className="size-4 text-[#6B1E28]" /> Find an activity {activeFilters > 0 && <span className="rounded-full bg-[#F7E3E0] px-2 py-0.5 text-xs text-[#6B1E28] dark:bg-[#6B1E28]/30 dark:text-[#F7C9C5]">{activeFilters} active</span>}</div>
                        <p className="mt-1 text-xs text-muted-foreground">Filters search the full audit history, not only the visible page.</p>
                    </div>
                    <form onSubmit={apply} className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(220px,1.7fr)_minmax(140px,.8fr)_minmax(145px,.8fr)_minmax(145px,.8fr)_auto] sm:p-5">
                        <label className="block"><span className="mb-1.5 block text-xs font-medium text-muted-foreground">Search administrator or description</span><span className="relative block"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Enter a name or keyword" className={fieldClass + ' pl-9'} /></span></label>
                        <label className="block"><span className="mb-1.5 block text-xs font-medium text-muted-foreground">Action type</span><select value={event} onChange={(e) => setEvent(e.target.value)} className={fieldClass}><option value="">All actions</option><option value="created">Created</option><option value="updated">Updated</option><option value="deleted">Deleted</option><option value="other">Other activity</option></select></label>
                        <label className="block"><span className="mb-1.5 block text-xs font-medium text-muted-foreground">From date</span><input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={fieldClass} /></label>
                        <label className="block"><span className="mb-1.5 block text-xs font-medium text-muted-foreground">To date</span><input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={fieldClass} /></label>
                        <div className="flex items-end gap-2"><button type="submit" className="h-10 flex-1 rounded-lg bg-[#6B1E28] px-4 text-sm font-semibold text-white transition hover:bg-[#581821]">Apply</button><button type="button" onClick={clear} title="Clear filters" className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-muted"><X className="size-4" /></button></div>
                    </form>
                </section>

                <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                    <div className="flex flex-col gap-2 border-b border-border px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                        <div><h2 className="text-sm font-semibold">Audit history</h2><p className="mt-1 text-xs text-muted-foreground">{logs.total ? 'Showing ' + logs.from + '–' + logs.to + ' of ' + logs.total.toLocaleString() + ' records' : 'No records to display'}</p></div>
                        <label className="flex items-center gap-2 text-xs text-muted-foreground">Rows per page<select value={filters.per_page} onChange={(e) => visit(1, Number(e.target.value))} className="h-9 rounded-lg border border-border bg-background px-2 text-sm text-foreground"><option value={20}>20</option><option value={50}>50</option><option value={100}>100</option></select></label>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[850px] text-left text-sm">
                            <thead className="bg-muted/60 text-xs font-semibold uppercase tracking-wide text-muted-foreground"><tr><th className="px-5 py-3">Date & time (PHT)</th><th className="px-5 py-3">Administrator</th><th className="px-5 py-3">Action</th><th className="px-5 py-3">Affected record</th><th className="px-5 py-3">Change summary</th><th className="px-5 py-3"><span className="sr-only">Details</span></th></tr></thead>
                            <tbody className="divide-y divide-border">
                                {logs.data.length === 0 ? <tr><td colSpan={6} className="px-5 py-16 text-center"><div className="mx-auto flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground"><Activity className="size-5" /></div><p className="mt-3 text-sm font-semibold">No matching activity</p><p className="mt-1 text-xs text-muted-foreground">Try another search or clear the filters.</p>{activeFilters > 0 && <button type="button" onClick={clear} className="mt-3 text-xs font-semibold text-[#6B1E28] hover:underline">Clear all filters</button>}</td></tr> : logs.data.map((log) => {
                                    const props = parseProperties(log.properties);
                                    const oldValues = props.old ?? {};
                                    const newValues = props.attributes ?? {};
                                    const keys = Array.from(new Set([...Object.keys(oldValues), ...Object.keys(newValues)]));
                                    const details = props.details ?? {};
                                    const hasDetails = keys.length > 0 || Object.keys(details).length > 0;
                                    return (
                                        <tr key={log.id} className="group align-top transition-colors hover:bg-muted/30">
                                            <td className="whitespace-nowrap px-5 py-4 text-xs text-muted-foreground"><div className="font-medium text-foreground">{log.timestamp.split(' ')[0]}</div><div className="mt-1 tabular-nums">{log.timestamp.split(' ').slice(1).join(' ')}</div></td>
                                            <td className="px-5 py-4"><div className="flex items-center gap-2.5"><span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#F7E3E0] text-[#6B1E28] dark:bg-[#6B1E28]/25 dark:text-[#F7C9C5]"><UserRound className="size-4" /></span><span className="min-w-0"><span className="block max-w-[160px] truncate font-medium">{log.causer}</span><span className="mt-0.5 block text-[11px] capitalize text-muted-foreground">{log.causerRole}</span></span></div></td>
                                            <td className="px-5 py-4"><span className={'inline-flex whitespace-nowrap rounded-md border px-2 py-1 text-xs font-medium ' + badgeClass[log.level]}>{log.action}</span><p className="mt-1.5 max-w-[190px] text-xs leading-relaxed text-muted-foreground">{log.description}</p></td>
                                            <td className="px-5 py-4 text-xs font-medium">{log.subject}</td>
                                            <td className="max-w-[260px] px-5 py-4 text-xs text-muted-foreground">{hasDetails ? <div className="space-y-1.5">{keys.slice(0, 2).map((key) => <div key={key}><span className="font-medium capitalize text-foreground">{key.replace(/_/g, ' ')}</span><p className="mt-0.5 truncate">{Object.prototype.hasOwnProperty.call(oldValues, key) && <span className="line-through">{valueText(oldValues[key])}</span>}{Object.prototype.hasOwnProperty.call(oldValues, key) && Object.prototype.hasOwnProperty.call(newValues, key) && <span className="px-1.5">→</span>}{Object.prototype.hasOwnProperty.call(newValues, key) && <span className="font-medium text-foreground">{valueText(newValues[key])}</span>}</p></div>)}{keys.length + Object.keys(details).length > 2 && <span className="text-[11px] font-medium text-[#6B1E28]">+{keys.length + Object.keys(details).length - 2} more changes</span>}</div> : <span className="italic">No field-level details captured</span>}</td>
                                            <td className="px-5 py-4 text-right"><details className="group/details inline-block text-left"><summary className="flex cursor-pointer list-none items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground [&::-webkit-details-marker]:hidden">Details <ChevronDown className="size-3.5 transition group-open/details:rotate-180" /></summary><div className="absolute right-5 z-20 mt-2 w-[min(520px,calc(100vw-3rem))] rounded-xl border border-border bg-card p-4 text-left shadow-xl"><div className="mb-3 flex items-start justify-between gap-3"><div><p className="text-sm font-semibold">{log.action}</p><p className="mt-1 text-xs text-muted-foreground">Log #{log.id} · {log.timestamp} PHT</p></div><span className={'rounded-md border px-2 py-1 text-[11px] font-medium ' + badgeClass[log.level]}>{log.event}</span></div><p className="mb-3 text-xs leading-relaxed text-muted-foreground">{log.description}</p>{keys.length > 0 && <div className="overflow-hidden rounded-lg border border-border"><div className="grid grid-cols-[minmax(90px,.7fr)_1fr_1fr] bg-muted/60 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"><span>Field</span><span>Previous</span><span>New value</span></div>{keys.map((key) => <div key={key} className="grid grid-cols-[minmax(90px,.7fr)_1fr_1fr] gap-2 border-t border-border px-3 py-2 text-xs"><span className="break-words font-medium capitalize">{key.replace(/_/g, ' ')}</span><span className="break-words text-muted-foreground">{valueText(oldValues[key])}</span><span className="break-words">{valueText(newValues[key])}</span></div>)}</div>}{Object.keys(details).length > 0 && <div className="mt-3 space-y-2"><p className="text-xs font-semibold">Additional context</p>{Object.entries(details).map(([key, value]) => <div key={key} className="grid grid-cols-[120px_1fr] gap-2 text-xs"><span className="capitalize text-muted-foreground">{key.replace(/_/g, ' ')}</span><span className="break-words">{valueText(value)}</span></div>)}</div>}{!hasDetails && <p className="rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">This action was recorded, but no field-level changes or additional context were attached to the log.</p>}</div></details></td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                    <footer className="flex flex-col gap-3 border-t border-border px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                        <p className="text-xs text-muted-foreground">{logs.total > 0 ? 'Showing ' + logs.from + '–' + logs.to + ' of ' + logs.total.toLocaleString() + ' activities' : 'No records to display'}</p>
                        <div className="flex items-center justify-between gap-2 sm:justify-end"><button type="button" disabled={logs.current_page <= 1} onClick={() => visit(logs.current_page - 1)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-border px-3 text-xs font-medium hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft className="size-4" /> Previous</button><span className="min-w-[90px] text-center text-xs tabular-nums text-muted-foreground">Page {logs.current_page} of {Math.max(logs.last_page, 1)}</span><button type="button" disabled={logs.current_page >= logs.last_page} onClick={() => visit(logs.current_page + 1)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-border px-3 text-xs font-medium hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40">Next <ChevronRight className="size-4" /></button></div>
                    </footer>
                </section>
                <p className="text-center text-xs text-muted-foreground">Audit timestamps use Philippine Standard Time (UTC+8). Records are displayed newest first.</p>
            </main>
        </>
    );
}
