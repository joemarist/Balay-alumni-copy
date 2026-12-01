import { router } from '@inertiajs/react';
import React, { useMemo, useState } from 'react';
import { IconCheck, IconX } from './icons';
import { useScheduling } from './SchedulingContext';
import type { QuickAddData } from './SchedulingContext';
import { ErrorBox, Field, ModalShell } from './ui';
import {
    ADMIN_PAYMENT_METHODS,
    EVENT_TYPES,
    RESERVATION_PAYMENT_METHODS,
    TIME_SLOTS,
    btnGhost,
    btnPrimary,
    inputClass,
} from './constants';
import { cn, estimateTotal, firstErrorMessage, minutesToSlot, slotToMinutes } from './utils';
import type { CreatedReservation } from './types';


type Props = {
    data: QuickAddData;
    onClose: () => void;
};

type FormState = {
    guestName: string;
    guestEmail: string;
    guestPhone: string;
    affiliation: string;
    packageId: string;
    venueId: string;
    eventType: string;
    guestCount: string;
    startTime: string;
    endTime: string;
    extensionHours: string;
    selectedAddonNames: string[];
    paymentMethod: string;
    specialRequests: string;
    payAmount: string;
    payMethod: string;
    payReference: string;
    payRemarks: string;
};

type StringKey = Exclude<keyof FormState, 'selectedAddonNames'>;


function SectionTitle({ children }: { children: React.ReactNode }) {
    return <p className="text-[10px] font-bold uppercase tracking-widest text-rose-600 dark:text-rose-500 mt-2 mb-3">{children}</p>;
}


export function QuickAddModal({ data, onClose }: Props) {
    const { showToast, venues, packages } = useScheduling();

    const [form, setForm] = useState<FormState>({
        guestName: '',
        guestEmail: '',
        guestPhone: '',
        affiliation: '',
        packageId: '',
        venueId: data.venueId ? String(data.venueId) : '',
        eventType: '',
        guestCount: '',
        startTime: '',
        endTime: '',
        extensionHours: '',
        selectedAddonNames: [],
        paymentMethod: '',
        specialRequests: '',
        payAmount: '',
        payMethod: '',
        payReference: '',
        payRemarks: '',
    });
    const [err, setErr] = useState('');
    const [saving, setSaving] = useState(false);
    const [created, setCreated] = useState<CreatedReservation | null>(null);
    const [copied, setCopied] = useState(false);

    const bind = (key: StringKey) => ({
        value: form[key],
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
            setForm(f => ({ ...f, [key]: e.target.value })),
    });


    // Package and venue

    const pkg = packages.find(p => String(p.id) === form.packageId) ?? null;
    const venue = venues.find(v => String(v.id) === form.venueId);

    const venueOptions = venues.filter(v => v.available && (!pkg || pkg.venues.some(pv => pv.id === v.id)));

    const pivotRate = pkg && venue
        ? pkg.venues.find(pv => pv.id === venue.id)?.extension_rate_per_hour ?? 0
        : 0;

    const changePackage = (packageId: string) => {
        const nextPkg = packages.find(p => String(p.id) === packageId) ?? null;

        setForm(f => ({
            ...f,
            packageId,
            venueId: nextPkg && !nextPkg.venues.some(pv => String(pv.id) === f.venueId) ? '' : f.venueId,
            selectedAddonNames: [],
            extensionHours: '',
            endTime: '',
        }));
    };

    const toggleAddon = (name: string) => {
        setForm(f => ({
            ...f,
            selectedAddonNames: f.selectedAddonNames.includes(name)
                ? f.selectedAddonNames.filter(item => item !== name)
                : [...f.selectedAddonNames, name],
        }));
    };


    // Times, a package sets its own end time from its included hours

    const extensionHours = pkg ? Math.max(0, Math.floor(Number(form.extensionHours) || 0)) : 0;
    const startMinutes = slotToMinutes(form.startTime);

    const packageEnd = pkg && startMinutes !== null
        ? minutesToSlot(startMinutes + (pkg.included_duration_hours + extensionHours) * 60)
        : '';
    const packageEndValid = TIME_SLOTS.includes(packageEnd);

    const endTime = pkg ? (packageEndValid ? packageEnd : '') : form.endTime;
    const endTooLate = Boolean(pkg) && startMinutes !== null && !packageEndValid;

    const estimate = useMemo(
        () => estimateTotal({
            venue,
            pkg,
            startTime: form.startTime,
            endTime,
            extensionHours,
            addonNames: form.selectedAddonNames,
        }),
        [venue, pkg, form.startTime, endTime, extensionHours, form.selectedAddonNames]
    );


    // Save

    const save = () => {
        setErr('');

        if (endTooLate) {
            return setErr('The package duration goes past 10:00 PM. Choose an earlier start time or fewer extension hours.');
        }

        if (
            !form.guestName.trim() || !form.guestEmail.trim() || !form.guestPhone.trim() ||
            !form.venueId || !form.eventType || !form.guestCount ||
            !form.startTime || !endTime || !form.paymentMethod
        ) {
            return setErr('Fill all required fields.');
        }

        if (!/^09\d{9}$/.test(form.guestPhone.trim())) {
            return setErr('Phone number must start with 09 and have 11 digits, like 09171234567.');
        }

        if (Number(form.guestCount) < 1) {
            return setErr('Guest count must be at least 1.');
        }

        if (form.payAmount) {
            const payAmount = Number(form.payAmount);

            if (!(payAmount > 0) || !form.payMethod) {
                return setErr('Enter a valid payment amount and choose a payment method.');
            }

            if (estimate !== null && payAmount > estimate) {
                return setErr('The payment cannot be more than the total.');
            }
        }

        setSaving(true);

        router.post('/admin-scheduling/quick-add', {
            guest_name: form.guestName.trim(),
            guest_email: form.guestEmail.trim(),
            guest_phone: form.guestPhone.trim(),
            affiliation: form.affiliation.trim(),
            venue_id: Number(form.venueId),
            event_package_id: pkg ? pkg.id : null,
            event_type: form.eventType,
            guest_count: Number(form.guestCount),
            event_date: data.date,
            start_time: form.startTime,
            end_time: endTime,
            selected_addon_names: pkg ? form.selectedAddonNames : [],
            extension_hours: pkg ? extensionHours : 0,
            payment_method: form.paymentMethod,
            special_requests: form.specialRequests.trim(),
            pay_amount: form.payAmount ? Number(form.payAmount) : null,
            pay_method: form.payAmount ? form.payMethod : null,
            pay_reference: form.payReference.trim(),
            pay_remarks: form.payRemarks.trim(),
        }, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: page => {
                const result = (page.props as { createdReservation?: CreatedReservation | null }).createdReservation;

                showToast('Reservation added successfully.');

                if (result) {
                    setCreated(result);
                } else {
                    onClose();
                }
            },
            onError: errors => setErr(firstErrorMessage(errors, 'Unable to add reservation.')),
            onFinish: () => setSaving(false),
        });
    };

    const copyToken = () => {
        if (!created) {
            return;
        }

        navigator.clipboard?.writeText(created.access_token).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };


    // Success view with the access token

    if (created) {
        return (
            <ModalShell z="z-[60]" size="sm:max-w-md" padded>
                <div className="flex flex-col items-center text-center min-w-0">
                    <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-500 flex items-center justify-center mb-4 flex-shrink-0">
                        <IconCheck className="w-6 h-6" />
                    </div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-1">Reservation Created</h2>
                    <p className="text-sm text-gray-500 dark:text-slate-400 mb-6 whitespace-normal">Give this access token to {created.guest_name} so they can track the booking.</p>

                    <div className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl p-4 mb-3">
                        <p className="text-[9px] text-gray-500 dark:text-slate-500 uppercase tracking-widest font-bold mb-1">Access Token</p>
                        <p className="text-xl font-mono font-bold text-gray-900 dark:text-white break-all">{created.access_token}</p>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-slate-400 mb-6">Reference: <span className="font-mono">{created.reference_code}</span></p>

                    <div className="flex gap-3 w-full min-w-0">
                        <button onClick={copyToken} className={btnGhost}>{copied ? 'Copied' : 'Copy Token'}</button>
                        <button onClick={onClose} className={btnPrimary}>Done</button>
                    </div>
                </div>
            </ModalShell>
        );
    }


    // Form

    return (
        <ModalShell z="z-[60]" size="sm:max-w-2xl" padded>
            <div className="flex justify-between items-center mb-4 min-w-0">
                <div className="min-w-0 flex-1 pr-2">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white truncate">Quick Add</h2>
                    <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5 truncate">{data.date} - for guests booking at the store</p>
                </div>
                <button onClick={onClose} className="text-gray-500 dark:text-slate-500 hover:bg-gray-100 dark:hover:bg-slate-800 p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full transition-colors cursor-pointer flex-shrink-0">
                    <IconX className="w-5 h-5" />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto hide-scrollbar pr-1 min-w-0 w-full">
                <SectionTitle>Guest Details</SectionTitle>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
                    <Field label="Full Name *">
                        <input type="text" placeholder="Full name" {...bind('guestName')} className={inputClass} />
                    </Field>
                    <Field label="Affiliation">
                        <input type="text" placeholder="e.g. Batch 2010" {...bind('affiliation')} className={inputClass} />
                    </Field>
                    <Field label="Email *">
                        <input type="email" placeholder="name@email.com" {...bind('guestEmail')} className={inputClass} />
                    </Field>
                    <Field label="Phone *">
                        <input type="text" placeholder="09171234567" {...bind('guestPhone')} className={inputClass} />
                    </Field>
                </div>

                <SectionTitle>Event Details</SectionTitle>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
                    <Field label="Package (optional)">
                        <select value={form.packageId} onChange={e => changePackage(e.target.value)} className={inputClass}>
                            <option value="">Venue only, no package</option>
                            {packages.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                    </Field>
                    <Field label="Venue *">
                        <select {...bind('venueId')} className={inputClass}>
                            <option value="">Select a venue</option>
                            {venueOptions.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                        </select>
                    </Field>
                    <Field label="Event Type *">
                        <select {...bind('eventType')} className={inputClass}>
                            <option value="">Select event type</option>
                            {EVENT_TYPES.map(type => <option key={type} value={type}>{type}</option>)}
                        </select>
                    </Field>
                    <Field label="Guest Count *">
                        <input
                            type="number"
                            min="1"
                            placeholder={venue ? `${venue.minimum_capacity_pax} to ${venue.maximum_capacity_pax}` : 'Number of guests'}
                            {...bind('guestCount')}
                            className={inputClass}
                        />
                    </Field>
                </div>

                <SectionTitle>Schedule</SectionTitle>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
                    <Field label="Start Time *">
                        <select {...bind('startTime')} className={inputClass}>
                            <option value="">Select start time</option>
                            {TIME_SLOTS.map(slot => <option key={slot} value={slot}>{slot}</option>)}
                        </select>
                    </Field>
                    <Field label={pkg ? 'End Time (from package)' : 'End Time *'}>
                        {pkg ? (
                            <input type="text" disabled value={endTime || '-'} className={cn(inputClass, 'disabled:opacity-60')} />
                        ) : (
                            <select {...bind('endTime')} className={inputClass}>
                                <option value="">Select end time</option>
                                {TIME_SLOTS.map(slot => <option key={slot} value={slot}>{slot}</option>)}
                            </select>
                        )}
                    </Field>
                </div>
                {pkg && (
                    <p className="text-xs text-gray-500 dark:text-slate-500 mt-2">This package includes {pkg.included_duration_hours} hour(s). The end time follows the start time and any extension.</p>
                )}
                {endTooLate && <ErrorBox message="The package duration goes past 10:00 PM. Choose an earlier start time or fewer extension hours." />}

                {pkg && (
                    <>
                        <SectionTitle>Package Options</SectionTitle>
                        {pkg.addons.length > 0 ? (
                            <div className="space-y-2">
                                {pkg.addons.map(addon => (
                                    <label key={addon.name} className="flex items-center justify-between gap-3 p-3 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900 cursor-pointer min-w-0">
                                        <span className="flex items-center gap-3 min-w-0">
                                            <input
                                                type="checkbox"
                                                checked={form.selectedAddonNames.includes(addon.name)}
                                                onChange={() => toggleAddon(addon.name)}
                                                className="w-4 h-4 accent-rose-600 flex-shrink-0"
                                            />
                                            <span className="text-sm text-gray-900 dark:text-slate-200 truncate">{addon.name}</span>
                                        </span>
                                        <span className="text-xs font-semibold text-gray-600 dark:text-slate-400 flex-shrink-0">₱{addon.price.toLocaleString()}</span>
                                    </label>
                                ))}
                            </div>
                        ) : (
                            <p className="text-xs text-gray-500 dark:text-slate-500">This package has no add-ons.</p>
                        )}
                        {pivotRate > 0 && (
                            <div className="mt-3">
                                <Field label={`Extension Hours (₱${pivotRate.toLocaleString()} per hour)`}>
                                    <input type="number" min="0" max="12" placeholder="0" {...bind('extensionHours')} className={inputClass} />
                                </Field>
                            </div>
                        )}
                    </>
                )}

                <SectionTitle>Booking Details</SectionTitle>
                <div className="space-y-3 min-w-0">
                    <Field label="Preferred Payment Method *">
                        <select {...bind('paymentMethod')} className={inputClass}>
                            <option value="">Select payment method</option>
                            {RESERVATION_PAYMENT_METHODS.map(method => <option key={method} value={method}>{method}</option>)}
                        </select>
                    </Field>
                    <Field label="Special Requests">
                        <textarea
                            maxLength={1000}
                            placeholder="Setup, food, decorations, equipment, or anything staff should prepare"
                            {...bind('specialRequests')}
                            className={cn(inputClass, 'py-3 min-h-[88px]')}
                        />
                    </Field>
                </div>

                <div className="mt-4 p-3 rounded-xl bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 flex items-center justify-between gap-3 min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-slate-400">Estimated Total</span>
                    <span className="text-base font-bold text-gray-900 dark:text-white">{estimate !== null ? `₱${estimate.toLocaleString()}` : '-'}</span>
                </div>

                <SectionTitle>Record Payment (optional)</SectionTitle>
                <p className="text-xs text-gray-500 dark:text-slate-500 mb-3">Fill this in only if the guest paid at the store. It is saved as confirmed. Leave it empty to keep the reservation unpaid.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
                    <Field label="Amount Paid (₱)">
                        <input type="number" min="0" placeholder="0.00" {...bind('payAmount')} className={inputClass} />
                    </Field>
                    <Field label="Payment Method">
                        <select {...bind('payMethod')} className={inputClass}>
                            <option value="">Select method</option>
                            {ADMIN_PAYMENT_METHODS.map(method => <option key={method} value={method}>{method}</option>)}
                        </select>
                    </Field>
                    <Field label="Reference Number">
                        <input type="text" placeholder="Optional" {...bind('payReference')} className={inputClass} />
                    </Field>
                    <Field label="Remarks">
                        <input type="text" placeholder="Optional" {...bind('payRemarks')} className={inputClass} />
                    </Field>
                </div>

                <ErrorBox message={err} />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-slate-800 mt-4 min-w-0 w-full">
                <button onClick={onClose} className={btnGhost}>Cancel</button>
                <button onClick={save} disabled={saving} className={cn(btnPrimary, 'disabled:opacity-60')}>{saving ? 'Saving...' : 'Save Reservation'}</button>
            </div>
        </ModalShell>
    );
}
