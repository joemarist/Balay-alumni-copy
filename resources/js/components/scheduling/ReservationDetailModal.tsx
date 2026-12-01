import { router } from '@inertiajs/react';
import { useState } from 'react';
import { IconBan, IconCalendar, IconEdit, IconTrash, IconX } from './icons';
import { useScheduling } from './SchedulingContext';
import { ErrorBox, Field, ModalHeader, ModalShell } from './ui';
import { PAYMENT_LABEL, STATUS_STYLE, btnGhost, btnPrimary, inputClass } from './constants';
import { cn, firstErrorMessage } from './utils';
import type { Reservation, StatusType } from './types';


type Props = {
    res: Reservation;
    onClose: () => void;
};


export function ReservationDetailModal({ res, onClose }: Props) {
    const { venues, showToast } = useScheduling();
    const venue = venues.find(v => v.id === res.venueId);

    const [isEditing, setIsEditing] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [form, setForm] = useState<Reservation>(res);
    const [err, setErr] = useState('');
    const [busy, setBusy] = useState(false);

    const cancelEdit = () => {
        setIsEditing(false);
        setForm(res);
        setErr('');
    };

    const remove = () => {
        setBusy(true);

        router.delete(`/admin-scheduling/reservations/${res.id}`, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                showToast('Reservation deleted.', 'info');
                onClose();
            },
            onError: errors => {
                setIsDeleting(false);
                showToast(firstErrorMessage(errors, 'Unable to delete reservation.'), 'error');
            },
            onFinish: () => setBusy(false),
        });
    };

    const save = () => {
        setErr('');

        if (!form.eventName.trim()) {
            return setErr('Event name is required.');
        }

        if (!form.clientName.trim()) {
            return setErr('Client name is required.');
        }

        if (!form.guestCount || form.guestCount < 1) {
            return setErr('Guest count must be at least 1.');
        }

        if (!form.startTime || !form.endTime) {
            return setErr('Start and end time are required.');
        }

        if (form.endTime <= form.startTime) {
            return setErr('End time must be after start time.');
        }

        setBusy(true);

        router.put(`/admin-scheduling/reservations/${res.id}`, {
            venue_id: form.venueId,
            event_type: form.eventName.trim(),
            client_name: form.clientName.trim(),
            guest_count: form.guestCount,
            event_date: form.date,
            start_time: form.startTime,
            end_time: form.endTime,
            status: form.status === 'Booked' ? 'Approved' : 'Pending',
            amount: form.amount,
        }, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                showToast('Reservation updated successfully.');
                onClose();
            },
            onError: errors => setErr(firstErrorMessage(errors, 'Unable to update reservation.')),
            onFinish: () => setBusy(false),
        });
    };


    // Delete confirmation

    if (isDeleting) {
        return (
            <ModalShell z="z-[70]" size="sm:max-w-sm" padded>
                <div className="flex flex-col justify-center items-center text-center flex-1 min-w-0">
                    <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-500 flex items-center justify-center mb-4 flex-shrink-0">
                        <IconBan className="w-6 h-6" />
                    </div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2 truncate w-full">Delete Reservation?</h2>
                    <p className="text-sm text-gray-500 dark:text-slate-400 mb-8 whitespace-normal">This action cannot be undone. This will free up the time slot for other bookings.</p>
                    <div className="flex gap-3 w-full mt-auto sm:mt-0 min-w-0">
                        <button onClick={() => setIsDeleting(false)} className={btnGhost}>Cancel</button>
                        <button onClick={remove} disabled={busy} className="flex-1 px-5 py-3 min-h-[44px] text-sm font-bold text-white bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-600 rounded-xl cursor-pointer transition-colors shadow-md truncate disabled:opacity-60">Yes, Delete</button>
                    </div>
                </div>
            </ModalShell>
        );
    }


    // Edit form

    if (isEditing) {
        return (
            <ModalShell z="z-[70]">
                <ModalHeader title="Edit Reservation" onClose={cancelEdit} />
                <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 hide-scrollbar min-w-0 w-full">
                    <Field label="Venue">
                        <select value={form.venueId} onChange={e => setForm(f => ({ ...f, venueId: Number(e.target.value) }))} className={inputClass}>
                            {venues.filter(v => v.available || v.id === form.venueId).map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                        </select>
                    </Field>
                    <Field label="Event Name">
                        <input type="text" value={form.eventName} onChange={e => setForm(f => ({ ...f, eventName: e.target.value }))} className={inputClass} />
                    </Field>
                    <div className="grid grid-cols-2 gap-3 min-w-0">
                        <Field label="Date">
                            <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} className={cn(inputClass, 'dark:[color-scheme:dark]')} />
                        </Field>
                        <Field label="Status">
                            <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as StatusType }))} className={inputClass}>
                                <option value="Pending">Pending</option>
                                <option value="Booked">Confirmed</option>
                            </select>
                        </Field>
                    </div>
                    <div className="grid grid-cols-2 gap-3 min-w-0">
                        <Field label="Start Time">
                            <input type="time" value={form.startTime} onChange={e => setForm(f => ({ ...f, startTime: e.target.value }))} className={cn(inputClass, 'dark:[color-scheme:dark]')} />
                        </Field>
                        <Field label="End Time">
                            <input type="time" value={form.endTime} onChange={e => setForm(f => ({ ...f, endTime: e.target.value }))} className={cn(inputClass, 'dark:[color-scheme:dark]')} />
                        </Field>
                    </div>
                    <div className="grid grid-cols-2 gap-3 min-w-0">
                        <Field label="Client">
                            <input type="text" value={form.clientName} onChange={e => setForm(f => ({ ...f, clientName: e.target.value }))} className={inputClass} />
                        </Field>
                        <Field label="Guests">
                            <input type="number" min="1" value={form.guestCount} onChange={e => setForm(f => ({ ...f, guestCount: Number(e.target.value) }))} className={inputClass} />
                        </Field>
                    </div>
                    <Field label="Amount (₱)">
                        <input
                            type="number"
                            min="0"
                            value={form.amount}
                            disabled={res.amountLocked}
                            onChange={e => setForm(f => ({ ...f, amount: Number(e.target.value) }))}
                            className={cn(inputClass, 'disabled:opacity-50 disabled:cursor-not-allowed')}
                        />
                        {res.amountLocked && (
                            <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">
                                Amount editing is disabled while a payment is pending review or has been confirmed.
                            </p>
                        )}
                    </Field>
                    <ErrorBox message={err} />
                </div>
                <div className="p-4 sm:p-5 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-3 mt-auto min-w-0 w-full">
                    <button onClick={cancelEdit} className={btnGhost}>Cancel</button>
                    <button onClick={save} disabled={busy} className={cn(btnPrimary, 'disabled:opacity-60')}>{busy ? 'Saving...' : 'Save Changes'}</button>
                </div>
            </ModalShell>
        );
    }


    // Details view

    const style = STATUS_STYLE[res.status];
    const paymentColor = res.paymentStatus === 'confirmed'
        ? 'text-emerald-600 dark:text-emerald-500'
        : res.paymentStatus === 'rejected'
            ? 'text-red-600 dark:text-red-500'
            : 'text-amber-600 dark:text-amber-500';

    const details = [
        { label: 'Venue', value: venue?.name ?? res.venueName, className: 'text-gray-900 dark:text-slate-200' },
        { label: 'Client', value: res.clientName, className: 'text-gray-900 dark:text-slate-200' },
        { label: 'Guests', value: String(res.guestCount), className: 'text-gray-900 dark:text-slate-200' },
        { label: 'Amount', value: `₱${res.amount.toLocaleString()}`, className: 'text-gray-900 dark:text-slate-200 font-bold' },
        { label: 'Payment', value: PAYMENT_LABEL[res.paymentStatus], className: paymentColor },
        { label: 'Reference', value: res.referenceCode, className: 'text-gray-900 dark:text-slate-200 font-mono' },
    ];

    return (
        <ModalShell z="z-[70]">
            <div className={cn('p-5 sm:p-6 relative flex-shrink-0 min-w-0 rounded-t-2xl', res.status === 'Pending' ? 'bg-amber-100 dark:bg-amber-950/50' : 'bg-rose-100 dark:bg-rose-950/50')}>
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 dark:text-white/50 hover:bg-white/40 dark:hover:bg-black/20 hover:text-gray-900 dark:hover:text-white p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full cursor-pointer transition-colors flex-shrink-0">
                    <IconX className="w-4 h-4" />
                </button>
                <span className="bg-black/10 dark:bg-black/30 text-gray-800 dark:text-white px-2 py-1 rounded text-[9px] font-bold uppercase tracking-widest mb-3 inline-block">{style.label}</span>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-1 leading-tight pr-10 truncate w-full">{res.eventName}</h2>
                <p className="text-gray-700 dark:text-white/70 text-xs flex items-center gap-1.5 font-mono mt-2 min-w-0">
                    <IconCalendar className="w-3.5 h-3.5 flex-shrink-0" /> <span className="truncate">{res.date} • {res.startTime} - {res.endTime}</span>
                </p>
            </div>

            <div className="p-4 sm:p-6 flex flex-col flex-1 overflow-hidden min-w-0">
                <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-4 sm:mb-8 overflow-y-auto flex-1 hide-scrollbar min-w-0">
                    {details.map(item => (
                        <div key={item.label} className="bg-gray-50 dark:bg-slate-900 p-3 rounded-xl border border-gray-200 dark:border-slate-800 min-w-0">
                            <p className="text-[9px] text-gray-500 dark:text-slate-500 uppercase tracking-widest font-bold mb-1 truncate">{item.label}</p>
                            <p className={cn('text-sm font-semibold truncate', item.className)}>{item.value}</p>
                        </div>
                    ))}
                </div>

                <div className="flex flex-col sm:flex-row justify-between items-center gap-3 border-t border-gray-200 dark:border-slate-800 pt-4 sm:pt-5 mt-auto min-w-0">
                    <button onClick={() => setIsDeleting(true)} className="flex items-center gap-2 text-xs font-bold text-red-600 dark:text-red-500 hover:text-red-700 dark:hover:text-red-400 transition-colors py-2 cursor-pointer w-full sm:w-auto justify-center sm:justify-start">
                        <IconTrash className="w-4 h-4 flex-shrink-0" /> Delete
                    </button>
                    <div className="flex gap-2 w-full sm:w-auto min-w-0">
                        <button onClick={onClose} className="flex-1 sm:flex-none px-6 py-3 min-h-[44px] bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300 text-xs font-bold rounded-xl transition-colors cursor-pointer truncate">Close</button>
                        <button onClick={() => setIsEditing(true)} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] bg-rose-600 hover:bg-rose-700 dark:bg-rose-700 dark:hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition-colors shadow-md cursor-pointer truncate">
                            <IconEdit className="w-4 h-4 flex-shrink-0" /> Edit
                        </button>
                    </div>
                </div>
            </div>
        </ModalShell>
    );
}
