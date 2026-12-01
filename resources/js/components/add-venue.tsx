import { X, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

export type VenueCategory = 'Function Hall' | 'Conference' | 'Whole Venue';

export type AdminVenue = {
    id: number;
    name: string;
    description: string;
    category: VenueCategory;
    minimumCapacityPax: number;
    maximumCapacityPax: number;
    rate: number;
    minimumBookingHours: number;
    extensionRatePerHour: number;
    rateDuration: string;
    inclusions: string[];
    note?: string;
    image?: string;
    available: boolean;
    allowPartialPayment: boolean;
    downpaymentPercentage: number | null;
};

export type VenueFormValues = Omit<AdminVenue, 'id' | 'image'> & {
    image?: string;
    imageFile?: File | null;
};

const categories: VenueCategory[] = ['Function Hall', 'Conference', 'Whole Venue'];

function emptyFormState() {
    return {
        name: '',
        description: '',
        category: '' as VenueCategory | '',
        minimumCapacityPax: '',
        maximumCapacityPax: '',
        rate: '',
        minimumBookingHours: '',
        extensionRatePerHour: '',
        rateDuration: '',
        inclusions: [''],
        note: '',
        image: '',
        imageFile: null as File | null,
        available: true,
        allowPartialPayment: false,
        downpaymentPercentage: '30',
    };
}

function venueToFormState(venue: AdminVenue) {
    return {
        name: venue.name,
        description: venue.description,
        category: venue.category,
        minimumCapacityPax: String(venue.minimumCapacityPax),
        maximumCapacityPax: String(venue.maximumCapacityPax),
        rate: String(venue.rate),
        minimumBookingHours: String(venue.minimumBookingHours),
        extensionRatePerHour: String(venue.extensionRatePerHour),
        rateDuration: venue.rateDuration,
        inclusions: venue.inclusions.length ? [...venue.inclusions] : [''],
        note: venue.note ?? '',
        image: venue.image ?? '',
        imageFile: null as File | null,
        available: venue.available,
        allowPartialPayment: venue.allowPartialPayment ?? false,
        downpaymentPercentage: String(venue.downpaymentPercentage ?? 30),
    };
}

function getMissingFields(form: ReturnType<typeof emptyFormState>): string[] {
    const missing: string[] = [];

    if (!form.name.trim()) {
        missing.push('Venue Name')
    }

    if (!form.description.trim()) {
        missing.push('Description')
    }

    if (!form.category) {
        missing.push('Type')
    }

    if (
        !form.minimumCapacityPax ||
        Number(form.minimumCapacityPax) <= 0
    ) {
        missing.push('Minimum Capacity')
    }

    if (
        !form.maximumCapacityPax ||
        Number(form.maximumCapacityPax) <= 0
    ) {
        missing.push('Maximum Capacity')
    }

    if (
        form.minimumCapacityPax &&
        form.maximumCapacityPax &&
        Number(form.maximumCapacityPax) <
            Number(form.minimumCapacityPax)
    ) {
        missing.push('Maximum Capacity must be greater than or equal to Minimum Capacity')
    }

    if (!form.rate || Number(form.rate) <= 0) {
        missing.push('Base Rate / Price')
    }

    if (!form.rateDuration.trim()) {
        missing.push('Rate Duration');
    }
    if (
        !form.minimumBookingHours ||
        Number(form.minimumBookingHours) <= 0
    ) {
        missing.push('Minimum Booking Hours')
    }

    if (
        form.extensionRatePerHour === '' ||
        Number(form.extensionRatePerHour) < 0
    ) {
        missing.push('Extension Rate / Hour')
    }

    if (!form.inclusions.some((inclusion) => inclusion.trim())) {
        missing.push('Highlighted Features / Inclusions')
    }
    if (form.allowPartialPayment) {
        const percentage = Number(form.downpaymentPercentage);

        if (
            !form.downpaymentPercentage ||
            !Number.isInteger(percentage) ||
            percentage < 1 ||
            percentage > 99
        ) {
            missing.push('Downpayment Percentage (1–99%)');
        }
    }

    return missing;
}

function formsAreEqual(
    a: ReturnType<typeof emptyFormState>,
    b: ReturnType<typeof emptyFormState>,
): boolean {
    return (
        a.name === b.name &&
        a.description === b.description &&
        a.category === b.category &&
        a.minimumCapacityPax === b.minimumCapacityPax &&
        a.maximumCapacityPax === b.maximumCapacityPax &&
        a.rate === b.rate &&
        a.minimumBookingHours === b.minimumBookingHours &&
        a.extensionRatePerHour === b.extensionRatePerHour &&
        a.rateDuration === b.rateDuration &&
        JSON.stringify(a.inclusions) === JSON.stringify(b.inclusions) &&
        a.note === b.note &&
        a.image === b.image &&
        a.imageFile === b.imageFile &&
        a.available === b.available &&
        a.allowPartialPayment === b.allowPartialPayment &&
        a.downpaymentPercentage === b.downpaymentPercentage
    );
}

export function VenueFormModal({
    mode,
    initialVenue,
    onClose,
    onSubmit,
}: {
    mode: 'add' | 'edit';
    initialVenue?: AdminVenue;
    onClose: () => void;
    onSubmit: (values: VenueFormValues) => void;
}) {
    const [form, setForm] = useState(() =>
        initialVenue ? venueToFormState(initialVenue) : emptyFormState(),
    );
    const [originalForm] = useState(form);

    const missingFields = getMissingFields(form);
    const isValid = missingFields.length === 0;
    const isDirty = mode === 'add' ? true : !formsAreEqual(form, originalForm);
    const canSubmit = isValid && isDirty;

    function updateField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
        setForm((current) => ({ ...current, [key]: value }));
    }

    function updateInclusion(index: number, value: string) {
        updateField('inclusions', form.inclusions.map((item, itemIndex) =>
            itemIndex === index ? value : item,
        ));
    }

    function addInclusion() {
        updateField('inclusions', [...form.inclusions, '']);
    }

    function removeInclusion(index: number) {
        const next = form.inclusions.filter((_, itemIndex) => itemIndex !== index);
        updateField('inclusions', next.length ? next : ['']);
    }

    function handleSubmit() {
        if (!canSubmit) {
            return;
        }

        const values: VenueFormValues = {
            name: form.name,
            description: form.description,
            category: (form.category || 'Function Hall') as VenueCategory,
            minimumCapacityPax: Number(form.minimumCapacityPax) || 0,
            maximumCapacityPax: Number(form.maximumCapacityPax) || 0,
            rate: Number(form.rate) || 0,
            minimumBookingHours: Number(form.minimumBookingHours) || 0,
            extensionRatePerHour: Number(form.extensionRatePerHour) || 0,
            rateDuration: form.rateDuration,
            inclusions: form.inclusions
                .map((inclusion) => inclusion.trim())
                .filter(Boolean),
            note: form.note || undefined,
            image: form.image || undefined,
            imageFile: form.imageFile,
            available: form.available,
            allowPartialPayment: form.allowPartialPayment,
            downpaymentPercentage: form.allowPartialPayment
                ? Number(form.downpaymentPercentage)
                : null,
        };

        onSubmit(values);
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-white">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-neutral-100 p-5">
                    <h2 className="font-serif text-lg font-semibold text-[#3A1A1F]">
                        {mode === 'add' ? 'Add Venue' : 'Edit Venue'}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-neutral-400 hover:text-neutral-600"
                    >
                        <X className="size-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-5">
                    <div className="flex flex-col gap-4">
                        {mode === 'edit' && (
                            <div className="aspect-video overflow-hidden rounded-lg bg-neutral-100">
                                {form.image ? (
                                    <img
                                        src={form.image}
                                        alt={form.name}
                                        className="size-full object-cover"
                                    />
                                ) : (
                                    <div className="flex size-full items-center justify-center text-sm text-neutral-400">
                                        No image
                                    </div>
                                )}
                            </div>
                        )}

                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                                Venue Name
                            </label>
                            <input
                                type="text"
                                value={form.name}
                                onChange={(event) => updateField('name', event.target.value)}
                                placeholder="e.g. Balay Alumni Function Hall"
                                className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-700 placeholder:text-neutral-400 focus:border-[#6B1E28] focus:bg-white focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                                Description
                            </label>
                            <textarea
                                value={form.description}
                                onChange={(event) => updateField('description', event.target.value)}
                                placeholder="Short description of the venue..."
                                rows={2}
                                className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-700 placeholder:text-neutral-400 focus:border-[#6B1E28] focus:bg-white focus:outline-none"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                                    Type
                                </label>
                                <select
                                    value={form.category}
                                    onChange={(event) =>
                                        updateField('category', event.target.value as VenueCategory)
                                    }
                                    className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-700 focus:border-[#6B1E28] focus:bg-white focus:outline-none"
                                >
                                    <option value="" disabled>
                                        Select type
                                    </option>
                                    {categories.map((category) => (
                                        <option key={category} value={category}>
                                            {category}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                                    Minimum Capacity (pax)
                                </label>
                                <input
                                    type="number"
                                    min={1}
                                    value={form.minimumCapacityPax}
                                    onChange={(event) =>
                                        updateField('minimumCapacityPax', event.target.value)
                                    }
                                    placeholder="20"
                                    className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-700 placeholder:text-neutral-400 focus:border-[#6B1E28] focus:bg-white focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                                    Maximum Capacity (pax)
                                </label>
                                <input
                                    type="number"
                                    min={1}
                                    value={form.maximumCapacityPax}
                                    onChange={(event) =>
                                        updateField('maximumCapacityPax', event.target.value)
                                    }
                                    placeholder="100"
                                    className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-700 placeholder:text-neutral-400 focus:border-[#6B1E28] focus:bg-white focus:outline-none"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                                Rate Duration
                            </label>

                            <input
                                type="text"
                                value={form.rateDuration}
                                onChange={(event) =>
                                    updateField('rateDuration', event.target.value)
                                }
                                placeholder="e.g. 4 hours use"
                                className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-700 placeholder:text-neutral-400 focus:border-[#6B1E28] focus:outline-none"
                            />
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                                Base Rate (₱)
                            </label>

                            <input
                                type="number"
                                min={0}
                                value={form.rate}
                                onChange={(event) =>
                                    updateField('rate', event.target.value)
                                }
                                placeholder="15000"
                                className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-700 placeholder:text-neutral-400 focus:border-[#6B1E28] focus:bg-white focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                                Minimum Booking Hours
                            </label>

                            <input
                                type="number"
                                min={1}
                                step={1}
                                value={form.minimumBookingHours}
                                onChange={(event) =>
                                    updateField(
                                        'minimumBookingHours',
                                        event.target.value,
                                    )
                                }
                                placeholder="4"
                                className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-700 placeholder:text-neutral-400 focus:border-[#6B1E28] focus:bg-white focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                                Extension Rate / Hour (₱)
                            </label>

                            <input
                                type="number"
                                min={0}
                                step="0.01"
                                value={form.extensionRatePerHour}
                                onChange={(event) =>
                                    updateField(
                                        'extensionRatePerHour',
                                        event.target.value,
                                    )
                                }
                                placeholder="2500"
                                className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-700 placeholder:text-neutral-400 focus:border-[#6B1E28] focus:bg-white focus:outline-none"
                            />
                        </div>
                    </div>

                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                                Venue Inclusions / Features
                            </label>
                            <div className="space-y-2">
                                {form.inclusions.map((inclusion, index) => (
                                    <div key={index} className="flex items-center gap-2">
                                        <input
                                            type="text"
                                            value={inclusion}
                                            onChange={(event) => updateInclusion(index, event.target.value)}
                                            placeholder={`Inclusion ${index + 1}, e.g. Tables & Chairs`}
                                            className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-700 placeholder:text-neutral-400 focus:border-[#6B1E28] focus:outline-none"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => removeInclusion(index)}
                                            disabled={form.inclusions.length === 1}
                                            aria-label={`Remove inclusion ${index + 1}`}
                                            className="rounded-lg border border-neutral-200 p-2 text-neutral-500 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            <Trash2 className="size-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                            <button
                                type="button"
                                onClick={addInclusion}
                                className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#6B1E28]/40 px-3 py-2 text-xs font-semibold text-[#6B1E28] hover:bg-[#F7E3E0]/50"
                            >
                                <Plus className="size-4" />
                                Add Inclusion
                            </button>
                            <p className="mt-1 text-xs text-neutral-400">
                                Add each included facility, equipment, or service as a separate item. These become the staff preparation checklist after approval.
                            </p>
                        </div>

                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                                Note <span className="text-neutral-400">(optional)</span>
                            </label>
                            <input
                                type="text"
                                value={form.note}
                                onChange={(event) => updateField('note', event.target.value)}
                                placeholder="e.g. Corkage Fee: ₱500 for lechon."
                                className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-700 placeholder:text-neutral-400 focus:border-[#6B1E28] focus:bg-white focus:outline-none"
                            />
                        </div>

                        <div>
                        <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                            Image
                        </label>

                        <div className="relative flex w-full flex-col items-center justify-center rounded-lg border-2 border-dashed border-neutral-300 bg-white px-6 py-8 hover:bg-neutral-50">
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/jpg,image/gif,image/webp"
                                onChange={(event) => {
                                    const file = event.target.files?.[0];

                                    if (!file) {
                                        return;
                                    }

                                    const previewUrl = URL.createObjectURL(file);

                                    updateField('image', previewUrl);
                                    updateField('imageFile', file);
                                }}
                                className="absolute inset-0 z-10 cursor-pointer opacity-0"
                            />

                            <div className="flex flex-col items-center justify-center space-y-2 text-center">
                                <div className="rounded-full bg-white p-3 shadow-sm">
                                    <ImagePlus className="size-6 text-[#6B1E28]" />
                                </div>

                                <div className="text-sm font-medium text-neutral-700">
                                    Click to upload image
                                </div>

                                <p className="text-xs text-neutral-500">
                                    JPG, PNG, GIF or WEBP (max. 5MB)
                                </p>
                            </div>
                        </div>

                        {form.image && (
                            <div className="mt-3 overflow-hidden rounded-lg border border-neutral-200">
                                <img
                                    src={form.image}
                                    alt="Venue preview"
                                    className="h-48 w-full object-cover"
                                />
                            </div>
                        )}

                        {form.imageFile && (
                            <p className="mt-2 text-xs text-green-600">
                                Selected: {form.imageFile.name}
                            </p>
                        )}
                    </div>
                        {/* Partial Payment Settings */}
                        <div className="rounded-lg border border-neutral-200 p-4">
                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <span className="block text-sm font-medium text-neutral-700">
                                        Allow Partial Payments
                                    </span>
                                    <span className="block text-xs text-neutral-400">
                                        Allow customers to pay a downpayment instead of the full amount.
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    onClick={() =>
                                        updateField('allowPartialPayment', !form.allowPartialPayment)
                                    }
                                    aria-label="Toggle partial payments"
                                    aria-pressed={form.allowPartialPayment}
                                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                                        form.allowPartialPayment ? 'bg-emerald-500' : 'bg-neutral-300'
                                    }`}
                                >
                                    <span
                                        className={`absolute left-0 top-0.5 size-5 rounded-full bg-white transition-transform ${
                                            form.allowPartialPayment
                                                ? 'translate-x-[22px]'
                                                : 'translate-x-0.5'
                                        }`}
                                    />
                                </button>
                            </div>

                            {form.allowPartialPayment && (
                                <div className="mt-4">
                                    <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                                        Required Downpayment (%)
                                    </label>

                                    <div className="relative">
                                        <input
                                            type="number"
                                            min={1}
                                            max={99}
                                            step={1}
                                            value={form.downpaymentPercentage}
                                            onChange={(event) =>
                                                updateField('downpaymentPercentage', event.target.value)
                                            }
                                            className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 pr-10 text-sm text-neutral-700 focus:border-[#6B1E28] focus:outline-none"
                                            placeholder="30"
                                        />

                                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-neutral-400">
                                            %
                                        </span>
                                    </div>

                                    <p className="mt-1 text-xs text-neutral-400">
                                        Customers can choose between this downpayment and full payment.
                                    </p>
                                </div>
                            )}
                        </div>

                        <label className="flex items-center justify-between rounded-lg border border-neutral-200 px-4 py-3">
                            <span>
                                <span className="block text-sm font-medium text-neutral-700">
                                    Availability
                                </span>
                                <span className="block text-xs text-neutral-400">Open for bookings</span>
                            </span>
                            <button
                                type="button"
                                onClick={() => updateField('available', !form.available)}
                                aria-label="Toggle availability"
                                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                                    form.available ? 'bg-emerald-500' : 'bg-neutral-300'
                                }`}
                            >
                                <span
                                    className={`absolute left-0 top-0.5 size-5 rounded-full bg-white transition-transform ${
                                        form.available ? 'translate-x-[22px]' : 'translate-x-0.5'
                                    }`}
                                />
                            </button>
                        </label>
                    </div>
                </div>

                {mode === 'add' && missingFields.length > 0 && (
                    <p className="border-t border-neutral-100 px-5 py-2 text-xs text-red-500">
                        Required: {missingFields.join(', ')}
                    </p>
                )}

                {/* Footer */}
                <div className="flex items-center justify-between border-t border-neutral-100 p-5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full border border-neutral-300 px-5 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={!canSubmit}
                        className="rounded-full bg-[#6B1E28] px-6 py-2 text-sm font-medium text-white hover:bg-[#5A1821] disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:hover:bg-neutral-300"
                    >
                        {mode === 'add' ? 'Add Venue' : 'Save Changes'}
                    </button>
                </div>
            </div>
        </div>
    );
}
