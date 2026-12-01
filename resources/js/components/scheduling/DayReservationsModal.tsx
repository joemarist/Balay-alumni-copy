import { IconBan, IconClock, IconMapPin } from './icons';
import { useScheduling } from './SchedulingContext';
import { ModalHeader, ModalShell } from './ui';
import { STATUS_STYLE } from './constants';
import { cn, parseDateStr } from './utils';


type Props = {
    dateStr: string;
    venueId?: number;
    onClose: () => void;
};


export function DayReservationsModal({ dateStr, venueId, onClose }: Props) {
    const { reservationsByDate, blocksByDate, venues, setSelectedResId, unblockVenueDate } = useScheduling();

    const dayRes = (reservationsByDate.get(dateStr) ?? []).filter(r => !venueId || r.venueId === venueId);
    const dayBlocks = (blocksByDate.get(dateStr) ?? []).filter(b => !venueId || b.venueId === venueId);

    const formattedDate = parseDateStr(dateStr).toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
    });
    const targetVenue = venueId ? venues.find(v => v.id === venueId) : null;

    return (
        <ModalShell z="z-[50]">
            <ModalHeader title={targetVenue ? targetVenue.name : 'Day Summary'} subtitle={formattedDate} onClose={onClose} />
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 hide-scrollbar min-w-0 w-full">
                {dayRes.length === 0 && dayBlocks.length === 0 && (
                    <p className="text-center text-sm text-gray-500 dark:text-slate-500 py-10 w-full truncate">No events or blocks for this date.</p>
                )}

                {[...dayRes].sort((a, b) => a.startTime.localeCompare(b.startTime)).map(res => {
                    const style = STATUS_STYLE[res.status];

                    return (
                        <button
                            key={res.id}
                            onClick={() => {
                                onClose();
                                setSelectedResId(res.id);
                            }}
                            className={cn('w-full text-left p-4 rounded-xl border transition-all cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5 min-w-0', style.card)}
                        >
                            <div className="flex justify-between items-start mb-2 gap-2 min-w-0 w-full">
                                <h3 className="font-bold text-sm truncate flex-1 min-w-0 text-gray-900 dark:text-slate-100">{res.eventName}</h3>
                                <span className={cn('text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-sm flex-shrink-0', style.badge)}>{style.label}</span>
                            </div>
                            {!venueId && (
                                <div className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-slate-400 mb-1 min-w-0 w-full">
                                    <IconMapPin className="w-3.5 h-3.5 flex-shrink-0" /> <span className="truncate flex-1">{res.venueName}</span>
                                </div>
                            )}
                            <div className="flex items-center gap-1.5 text-xs font-mono text-gray-500 dark:text-slate-500 min-w-0 w-full">
                                <IconClock className="w-3.5 h-3.5 flex-shrink-0" /> <span className="truncate flex-1">{res.startTime} - {res.endTime}</span>
                            </div>
                        </button>
                    );
                })}

                {dayBlocks.map(block => {
                    const venue = venues.find(v => v.id === block.venueId);

                    return (
                        <button
                            key={block.id}
                            onClick={() => {
                                onClose();
                                unblockVenueDate(block.venueId, dateStr);
                            }}
                            className="w-full text-left p-4 rounded-xl border-2 border-dashed bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900 flex flex-col gap-2 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors cursor-pointer min-w-0"
                        >
                            <h3 className="font-bold text-sm text-red-800 dark:text-red-400 flex items-center gap-1.5 truncate w-full">
                                <IconBan className="w-4 h-4 flex-shrink-0" /> Blocked (tap to unblock)
                            </h3>
                            {!venueId && (
                                <div className="flex items-center gap-1.5 text-xs text-red-700 dark:text-red-300 opacity-80 min-w-0 w-full">
                                    <IconMapPin className="w-3.5 h-3.5 flex-shrink-0" /> <span className="truncate flex-1">{venue?.name}</span>
                                </div>
                            )}
                            {block.reason && <p className="text-xs text-red-600 dark:text-red-500 italic mt-1 line-clamp-2 w-full">"{block.reason}"</p>}
                        </button>
                    );
                })}
            </div>
        </ModalShell>
    );
}
