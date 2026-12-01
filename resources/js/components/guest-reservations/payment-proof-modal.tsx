import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
    FormField,
    emptySelectClass,
    inputClass,
} from '@/components/guest-reservations/form-field';
import { formatPeso } from '@/lib/guest-booking-utils';
import { getPaymentOptions, getPaymentSummary } from '@/lib/guest-payment';
import {
    GuestReservationError,
    submitGuestPayment,
} from '@/lib/guest-reservation-api';
import type { GuestReservation } from '@/lib/guest-reservation-types';

type Props = {
    reservation: GuestReservation;
    onClose: () => void;
    onSubmitted: (updated: GuestReservation) => void;
};

type FormState = {
    option: string;
    method: string;
    referenceNumber: string;
    remarks: string;
    proof: File | null;
};

const MAX_PROOF_BYTES = 10 * 1024 * 1024;

const onlineMethods = ['GCash', 'Bank Transfer'];

const labelClass = 'mb-1.5 block text-xs font-semibold text-neutral-700';

export function PaymentProofModal({ reservation, onClose, onSubmitted }: Props) {
    const options = getPaymentOptions(reservation);
    const summary = getPaymentSummary(reservation);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [form, setForm] = useState<FormState>({
        // A single choice, like the balance, is selected for the guest
        option: options.length === 1 ? options[0].value : '',
        method: '',
        referenceNumber: '',
        remarks: '',
        proof: null,
    });

    const proofTooLarge = form.proof !== null && form.proof.size > MAX_PROOF_BYTES;

    const isValid =
        form.option !== '' &&
        form.method !== '' &&
        form.referenceNumber.trim() !== '' &&
        form.proof !== null &&
        !proofTooLarge;


    function updateForm<K extends keyof FormState>(key: K, value: FormState[K]) {
        setForm((current) => ({ ...current, [key]: value }));
    }

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();

        if (!isValid || isSubmitting || form.proof === null) {
            return;
        }

        setIsSubmitting(true);

        try {
            const updated = await submitGuestPayment({
                accessToken: reservation.accessToken,
                paymentOption: form.option,
                paymentMethod: form.method,
                referenceNumber: form.referenceNumber.trim(),
                remarks: form.remarks.trim(),
                proof: form.proof,
            });

            onSubmitted(updated);
        } catch (error) {
            if (error instanceof GuestReservationError) {
                const [, messages] = Object.entries(error.errors)[0] ?? [];

                alert(messages?.[0] ?? error.message);
            } else {
                alert('Something went wrong. Please try again.');
            }
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs animate-in fade-in duration-200 sm:p-4"
            onClick={onClose}
        >
            <div
                className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl animate-in zoom-in-95 duration-200 sm:p-6"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start justify-between gap-3 border-b border-neutral-100 pb-4">
                    <div className="min-w-0">
                        <h2 className="font-serif text-lg font-bold text-[#3A1A1F]">
                            Submit Payment Proof
                        </h2>
                        <p className="break-all font-mono text-xs text-[#6B1E28]">
                            {reservation.referenceCode}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer text-neutral-400 hover:text-neutral-600"
                    >
                        <X className="size-5" />
                    </button>
                </div>

                {/* Where the reservation stands */}
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[#fcf8f5] p-3 text-center">
                    <div>
                        <p className="text-[11px] text-[#8c6e73]">Total</p>
                        <p className="text-sm font-bold text-[#32191e]">
                            {formatPeso(reservation.totalAmount)}
                        </p>
                    </div>
                    <div>
                        <p className="text-[11px] text-[#8c6e73]">Confirmed Paid</p>
                        <p className="text-sm font-bold text-emerald-700">
                            {formatPeso(summary.confirmed)}
                        </p>
                    </div>
                    <div>
                        <p className="text-[11px] text-[#8c6e73]">Remaining</p>
                        <p className="text-sm font-bold text-[#7d1933]">
                            {formatPeso(summary.remaining)}
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-sm">
                    <FormField
                        label="Payment Option"
                        labelClassName={labelClass}
                        required
                    >
                        <select
                            required
                            value={form.option}
                            onChange={(e) => updateForm('option', e.target.value)}
                            className={`${inputClass} ${
                                form.option === '' ? emptySelectClass : ''
                            }`}
                        >
                            <option value="" disabled>
                                Select payment option
                            </option>
                            {options.map((option) => (
                                <option
                                    key={option.value}
                                    value={option.value}
                                    className="text-neutral-700"
                                >
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </FormField>

                    <FormField
                        label="Payment Method"
                        labelClassName={labelClass}
                        required
                    >
                        <select
                            required
                            value={form.method}
                            onChange={(e) => updateForm('method', e.target.value)}
                            className={`${inputClass} ${
                                form.method === '' ? emptySelectClass : ''
                            }`}
                        >
                            <option value="" disabled>
                                Select payment method
                            </option>
                            {onlineMethods.map((method) => (
                                <option
                                    key={method}
                                    value={method}
                                    className="text-neutral-700"
                                >
                                    {method}
                                </option>
                            ))}
                        </select>
                    </FormField>

                    <FormField
                        label="Transaction Reference Number"
                        labelClassName={labelClass}
                        required
                    >
                        <input
                            type="text"
                            required
                            value={form.referenceNumber}
                            onChange={(e) =>
                                updateForm('referenceNumber', e.target.value)
                            }
                            placeholder="e.g. GCASH-90238412"
                            className={inputClass}
                        />
                    </FormField>

                    <FormField
                        label="Upload Receipt / Proof (JPG, PNG, PDF, up to 10 MB)"
                        labelClassName={labelClass}
                        required
                    >
                        <input
                            type="file"
                            required
                            accept=".jpg,.jpeg,.png,.webp,.pdf"
                            onChange={(e) =>
                                updateForm('proof', e.target.files?.[0] ?? null)
                            }
                            className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-700"
                        />
                        {proofTooLarge && (
                            <p className="mt-1.5 text-xs text-red-600">
                                File must be 10 MB or smaller.
                            </p>
                        )}
                    </FormField>

                    <FormField label="Remarks (optional)" labelClassName={labelClass}>
                        <input
                            type="text"
                            value={form.remarks}
                            onChange={(e) => updateForm('remarks', e.target.value)}
                            placeholder="Optional notes for the staff"
                            className={inputClass}
                        />
                    </FormField>

                    <div className="flex justify-end gap-2 border-t border-neutral-100 pt-4">
                        <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={onClose}
                            className="cursor-pointer rounded-xl border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={!isValid || isSubmitting}
                            className="cursor-pointer rounded-xl bg-[#6B1E28] px-5 py-2 text-xs font-semibold text-white hover:bg-[#5A1821] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isSubmitting ? 'Submitting...' : 'Submit Payment Proof'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
