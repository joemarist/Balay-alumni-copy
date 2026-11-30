import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
    FormField,
    inputClass,
} from '@/components/guest-reservations/form-field';
import {
    useGuestReservations,
    type GuestReservationRequest,
} from '@/lib/guest-store';

type Props = {
    reservation: GuestReservationRequest;
    onClose: () => void;
    onSubmitted: () => void;
};

const labelClass = 'mb-1.5 block text-xs font-semibold text-neutral-700';

const initialForm = {
    paymentOption: 'full' as 'downpayment' | 'full' | 'balance',
    method: 'GCash' as 'GCash' | 'Bank Transfer' | 'Cash',
    referenceNumber: '',
    remarks: '',
    proofFileName: '',
};

export function PaymentProofModal({ reservation, onClose, onSubmitted }: Props) {
    const { submitPaymentProof } = useGuestReservations();
    const [form, setForm] = useState(initialForm);

    function updateForm<K extends keyof typeof initialForm>(
        key: K,
        value: (typeof initialForm)[K],
    ) {
        setForm((current) => ({ ...current, [key]: value }));
    }

    function handleSubmit(e: FormEvent) {
        e.preventDefault();

        if (!form.referenceNumber.trim()) {
            alert('Please enter your payment reference number.');

            return;
        }

        if (!form.proofFileName) {
            alert('Please select your payment proof image or PDF.');

            return;
        }

        const amount =
            form.paymentOption === 'downpayment'
                ? Math.round(reservation.totalAmount * 0.5)
                : reservation.totalAmount;

        submitPaymentProof(reservation.id, {
            paymentType: form.paymentOption,
            paymentMethod: form.method,
            referenceNumber: form.referenceNumber.trim(),
            amount,
            proofFileName: form.proofFileName,
            remarks: form.remarks.trim(),
        });

        onSubmitted();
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
                            Submit Guest Payment Proof
                        </h2>
                        <p className="break-all font-mono text-xs text-[#6B1E28]">
                            {reservation.referenceCode} · Token:{' '}
                            {reservation.accessToken}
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

                <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-sm">
                    <FormField label="Payment Option" labelClassName={labelClass}>
                        <select
                            value={form.paymentOption}
                            onChange={(e) =>
                                updateForm(
                                    'paymentOption',
                                    e.target.value as typeof form.paymentOption,
                                )
                            }
                            className={inputClass}
                        >
                            <option value="full">
                                Full Payment (₱
                                {reservation.totalAmount.toLocaleString()})
                            </option>
                            <option value="downpayment">
                                50% Downpayment (₱
                                {Math.round(
                                    reservation.totalAmount * 0.5,
                                ).toLocaleString()}
                                )
                            </option>
                        </select>
                    </FormField>

                    <FormField label="Payment Method" labelClassName={labelClass}>
                        <select
                            value={form.method}
                            onChange={(e) =>
                                updateForm(
                                    'method',
                                    e.target.value as typeof form.method,
                                )
                            }
                            className={inputClass}
                        >
                            <option value="GCash">GCash</option>
                            <option value="Bank Transfer">Bank Transfer</option>
                            <option value="Cash">Cash</option>
                        </select>
                    </FormField>

                    <FormField
                        label="Transaction Reference Number"
                        labelClassName={labelClass}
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
                        label="Upload Receipt / Proof (JPG, PNG, PDF)"
                        labelClassName={labelClass}
                    >
                        <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp,.pdf"
                            required
                            onChange={(e) =>
                                updateForm(
                                    'proofFileName',
                                    e.target.files?.[0]?.name || '',
                                )
                            }
                            className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-700"
                        />
                    </FormField>

                    <FormField
                        label="Remarks (optional)"
                        labelClassName={labelClass}
                    >
                        <input
                            type="text"
                            value={form.remarks}
                            onChange={(e) => updateForm('remarks', e.target.value)}
                            placeholder="Optional notes for cashier/admin"
                            className={inputClass}
                        />
                    </FormField>

                    <div className="flex justify-end gap-2 border-t border-neutral-100 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="cursor-pointer rounded-xl border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="cursor-pointer rounded-xl bg-[#6B1E28] px-5 py-2 text-xs font-semibold text-white hover:bg-[#5A1821]"
                        >
                            Submit Payment Proof
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
