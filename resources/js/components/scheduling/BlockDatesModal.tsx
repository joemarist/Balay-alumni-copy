import { router } from '@inertiajs/react';
import { useState } from 'react';
import { IconBan, IconX } from './icons';
import { useScheduling } from './SchedulingContext';
import { ErrorBox, Field, ModalShell } from './ui';
import { btnGhost, btnPrimary, inputClass } from './constants';
import { cn, firstErrorMessage } from './utils';


export function BlockDatesModal({ onClose }: { onClose: () => void }) {
    const { venues, showToast } = useScheduling();

    const [form, setForm] = useState({
        venueId: String(venues[0]?.id ?? ''),
        start: '',
        end: '',
        reason: '',
    });
    const [err, setErr] = useState('');
    const [saving, setSaving] = useState(false);

    const save = () => {
        setErr('');

        if (!form.venueId || !form.start || !form.end) {
            return setErr('Fill all required fields.');
        }

        if (form.end < form.start) {
            return setErr('End date must be after or equal to start date.');
        }

        setSaving(true);

        router.post('/admin-scheduling/blocks', {
            venue_id: Number(form.venueId),
            start_date: form.start,
            end_date: form.end,
            reason: form.reason.trim() || 'Bulk Block',
        }, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: page => {
                const flash = (page.props as { flash?: { success?: string | null } }).flash;

                showToast(flash?.success ?? 'Venue blocking dates updated successfully.');
                onClose();
            },
            onError: errors => setErr(firstErrorMessage(errors, 'Unable to block the selected dates.')),
            onFinish: () => setSaving(false),
        });
    };

    return (
        <ModalShell padded>
            <div className="flex justify-between items-center mb-6 min-w-0">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2 truncate w-full">
                    <IconBan className="text-rose-600 dark:text-rose-500 w-5 h-5 flex-shrink-0" /> Bulk Block
                </h2>
                <button onClick={onClose} className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full cursor-pointer transition-colors flex-shrink-0">
                    <IconX className="w-5 h-5 text-gray-500 dark:text-slate-500" />
                </button>
            </div>

            <div className="space-y-4 overflow-y-auto flex-1 hide-scrollbar min-w-0">
                <Field label="Venue">
                    <select value={form.venueId} onChange={e => setForm(f => ({ ...f, venueId: e.target.value }))} className={inputClass}>
                        {venues.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                    </select>
                </Field>
                <div className="grid grid-cols-2 gap-3 min-w-0">
                    <Field label="Start Date">
                        <input type="date" value={form.start} onChange={e => setForm(f => ({ ...f, start: e.target.value }))} className={cn(inputClass, 'dark:[color-scheme:dark]')} />
                    </Field>
                    <Field label="End Date">
                        <input type="date" value={form.end} onChange={e => setForm(f => ({ ...f, end: e.target.value }))} className={cn(inputClass, 'dark:[color-scheme:dark]')} />
                    </Field>
                </div>
                <Field label="Reason">
                    <input type="text" value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} placeholder="e.g. Maintenance, Private Event" maxLength={255} className={inputClass} />
                </Field>
                <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 p-3 rounded-xl flex gap-2 items-start mt-2 min-w-0">
                    <IconBan className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                    <p className="text-xs text-amber-700 dark:text-amber-500 leading-relaxed whitespace-normal w-full">Dates that already have a reservation will be skipped to prevent conflicts.</p>
                </div>
                <ErrorBox message={err} />
            </div>

            <div className="mt-8 flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-slate-800 min-w-0 w-full">
                <button onClick={onClose} className={btnGhost}>Cancel</button>
                <button onClick={save} disabled={saving} className={cn(btnPrimary, 'disabled:opacity-60')}>{saving ? 'Applying...' : 'Apply Block'}</button>
            </div>
        </ModalShell>
    );
}
