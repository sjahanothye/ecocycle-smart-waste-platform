'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MapPin,
  PackageCheck,
  Send,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import type { ServiceArea, WasteCategory } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { ImageUploadField } from '@/components/shared/ImageUploadField';
import { Skeleton } from '@/components/ui/Skeleton';

interface SelectedItemInput {
  categoryId: string;
  categoryName: string;
  pricePerKg: number;
  estimatedWeightKg: string;
  description: string;
  wasteImage: string;
}

const TIME_SLOTS = [
  '08:00 AM - 11:00 AM',
  '11:00 AM - 02:00 PM',
  '02:00 PM - 05:00 PM',
  '05:00 PM - 08:00 PM',
];

function RequestPickupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectCategory = searchParams.get('category');
  const preselectArea = searchParams.get('area');

  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [areas, setAreas] = useState<ServiceArea[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [selectedItems, setSelectedItems] = useState<
    Record<string, SelectedItemInput>
  >({});
  const [pickupAddress, setPickupAddress] = useState('');
  const [serviceAreaId, setServiceAreaId] = useState('');
  const [preferredPickupDate, setPreferredPickupDate] = useState('');
  const [preferredTimeSlot, setPreferredTimeSlot] = useState(TIME_SLOTS[0]);
  const [additionalInstructions, setAdditionalInstructions] = useState('');

  useEffect(() => {
    Promise.all([
      apiFetch<{ success: boolean; data: WasteCategory[] }>(
        '/api/public/categories',
        { authRequired: false }
      ),
      apiFetch<{ success: boolean; data: ServiceArea[] }>('/api/public/areas', {
        authRequired: false,
      }),
    ])
      .then(([catRes, areaRes]) => {
        setCategories(catRes.data);
        setAreas(areaRes.data);
        if (preselectArea && areaRes.data.some((a) => a._id === preselectArea)) {
          setServiceAreaId(preselectArea);
        } else if (areaRes.data.length > 0) {
          setServiceAreaId(areaRes.data[0]._id);
        }

        if (preselectCategory) {
          const matched = catRes.data.find((c) => c._id === preselectCategory);
          if (matched) {
            setSelectedItems({
              [matched._id]: {
                categoryId: matched._id,
                categoryName: matched.name,
                pricePerKg: matched.pricePerKg,
                estimatedWeightKg: '10',
                description: '',
                wasteImage: '',
              },
            });
          }
        }
      })
      .catch(() => toast.error('Failed to load categories or service areas'))
      .finally(() => setLoadingInit(false));
  }, [preselectCategory, preselectArea]);

  const toggleCategory = (cat: WasteCategory) => {
    setSelectedItems((prev) => {
      const next = { ...prev };
      if (next[cat._id]) {
        delete next[cat._id];
      } else {
        next[cat._id] = {
          categoryId: cat._id,
          categoryName: cat.name,
          pricePerKg: cat.pricePerKg,
          estimatedWeightKg: '5',
          description: '',
          wasteImage: '',
        };
      }
      return next;
    });
  };

  const updateItemField = (
    catId: string,
    field: keyof SelectedItemInput,
    value: string
  ) => {
    setSelectedItems((prev) => ({
      ...prev,
      [catId]: {
        ...prev[catId],
        [field]: value,
      },
    }));
  };

  const itemsList = useMemo(() => Object.values(selectedItems), [selectedItems]);

  const estimatedTotalFee = useMemo(() => {
    return itemsList.reduce((acc, item) => {
      const w = Number(item.estimatedWeightKg) || 0;
      return acc + w * item.pricePerKg;
    }, 0);
  }, [itemsList]);

  const selectedArea = areas.find((a) => a._id === serviceAreaId);

  const validateStep = (currentStep: number): boolean => {
    if (currentStep === 1) {
      if (itemsList.length === 0) {
        toast.error('Please select at least one waste category.');
        return false;
      }
      return true;
    }
    if (currentStep === 2) {
      for (const item of itemsList) {
        const w = Number(item.estimatedWeightKg);
        if (!w || w <= 0) {
          toast.error(
            `Enter a valid estimated weight (> 0 kg) for ${item.categoryName}.`
          );
          return false;
        }
      }
      return true;
    }
    if (currentStep === 3) {
      if (pickupAddress.trim().length < 5) {
        toast.error('Please enter a complete pickup address.');
        return false;
      }
      if (!serviceAreaId) {
        toast.error('Please select an active service area.');
        return false;
      }
      if (!preferredPickupDate) {
        toast.error('Please choose a preferred pickup date.');
        return false;
      }
      return true;
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(4, s + 1));
  };

  const handleSubmit = async () => {
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) return;

    setSubmitting(true);
    try {
      const res = await apiFetch<{
        success: boolean;
        message: string;
        data: { _id: string; requestNumber: string };
      }>('/api/customer/requests', {
        method: 'POST',
        body: JSON.stringify({
          items: itemsList.map((item) => ({
            categoryId: item.categoryId,
            estimatedWeightKg: Number(item.estimatedWeightKg),
            description: item.description,
            wasteImage: item.wasteImage,
          })),
          pickupAddress: pickupAddress.trim(),
          serviceAreaId,
          preferredPickupDate,
          preferredTimeSlot,
          additionalInstructions: additionalInstructions.trim(),
        }),
      });

      toast.success(
        `Request ${res.data.requestNumber} submitted successfully!`
      );
      router.push(`/dashboard/requests/${res.data._id}`);
    } catch (err) {
      toast.error((err as Error).message || 'Failed to submit request');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInit) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Stepper Indicator */}
      <div className="grid grid-cols-4 gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
        {[
          { num: 1, label: 'Categories' },
          { num: 2, label: 'Quantities' },
          { num: 3, label: 'Pickup Info' },
          { num: 4, label: 'Review & Submit' },
        ].map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => {
              if (s.num < step) setStep(s.num);
            }}
            className={`flex items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-xs font-semibold transition ${
              step === s.num
                ? 'bg-indigo-700 text-white'
                : step > s.num
                  ? 'bg-indigo-50 text-indigo-800'
                  : 'text-slate-400'
            }`}
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[11px]">
              {s.num}
            </span>
            <span className="hidden sm:inline">{s.label}</span>
          </button>
        ))}
      </div>

      {/* Step Content */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Step 1: Select Waste Categories
              </h2>
              <p className="text-sm text-slate-500">
                Choose one or more active waste categories for this pickup.
              </p>
            </div>

            {categories.length === 0 ? (
              <p className="text-sm text-red-600">
                No active waste categories available right now.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {categories.map((cat) => {
                  const isSelected = Boolean(selectedItems[cat._id]);
                  return (
                    <button
                      key={cat._id}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/20'
                          : 'border-slate-200 bg-white hover:border-indigo-300'
                      }`}
                    >
                      <img
                        src={cat.image}
                        alt={cat.name}
                        className="h-16 w-16 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="truncate text-sm font-bold text-slate-900">
                            {cat.name}
                          </h3>
                          {isSelected && (
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-indigo-700" />
                          )}
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                          {cat.description}
                        </p>
                        <p className="mt-2 text-xs font-bold text-indigo-700">
                          {formatCurrency(cat.pricePerKg)} / kg
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Step 2: Enter Estimated Waste Quantities
              </h2>
              <p className="text-sm text-slate-500">
                Estimated weights are for initial planning only. Final fees will
                be calculated from actual weight recorded by the Operator.
              </p>
            </div>

            <div className="space-y-5">
              {itemsList.map((item) => (
                <div
                  key={item.categoryId}
                  className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-5"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-slate-900">
                      {item.categoryName}
                    </h3>
                    <span className="text-xs font-semibold text-indigo-700">
                      {formatCurrency(item.pricePerKg)} / kg
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-700">
                        Estimated Weight (kg) *
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        value={item.estimatedWeightKg}
                        onChange={(e) =>
                          updateItemField(
                            item.categoryId,
                            'estimatedWeightKg',
                            e.target.value
                          )
                        }
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-600 focus:outline-none"
                      />
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {[2, 5, 10, 20, 50].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() =>
                              updateItemField(
                                item.categoryId,
                                'estimatedWeightKg',
                                String(preset)
                              )
                            }
                            className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                              Number(item.estimatedWeightKg) === preset
                                ? 'bg-indigo-700 text-white'
                                : 'border border-slate-200 bg-white text-slate-600 hover:bg-indigo-50'
                            }`}
                          >
                            {preset} kg
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700">
                        Description (Optional)
                      </label>
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) =>
                          updateItemField(
                            item.categoryId,
                            'description',
                            e.target.value
                          )
                        }
                        placeholder="e.g., 2 bags of sorted bottles"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-600 focus:outline-none"
                      />
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {[2, 5, 10, 20, 50].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() =>
                              updateItemField(
                                item.categoryId,
                                'estimatedWeightKg',
                                String(preset)
                              )
                            }
                            className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                              Number(item.estimatedWeightKg) === preset
                                ? 'bg-indigo-700 text-white'
                                : 'border border-slate-200 bg-white text-slate-600 hover:bg-indigo-50'
                            }`}
                          >
                            {preset} kg
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <ImageUploadField
                    label="Waste Photo (Optional)"
                    value={item.wasteImage}
                    onChange={(url) =>
                      updateItemField(item.categoryId, 'wasteImage', url)
                    }
                    folder="waste"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Step 3: Pickup Information
              </h2>
              <p className="text-sm text-slate-500">
                Provide your pickup address and preferred time within an active
                service area.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700">
                  Service Area (City / Zone) *
                </label>
                <div className="relative mt-1">
                  <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <select
                    value={serviceAreaId}
                    onChange={(e) => setServiceAreaId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-3 text-sm text-slate-800 focus:border-indigo-600 focus:outline-none"
                  >
                    {areas.map((a) => (
                      <option key={a._id} value={a._id}>
                        {a.name} — {a.city}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700">
                  Full Pickup Address *
                </label>
                <textarea
                  rows={2}
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                  placeholder="House #, Road #, Apartment / Floor, Landmarks"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Preferred Pickup Date *
                </label>
                <input
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  value={preferredPickupDate}
                  onChange={(e) => setPreferredPickupDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Preferred Time Slot *
                </label>
                <select
                  value={preferredTimeSlot}
                  onChange={(e) => setPreferredTimeSlot(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-600 focus:outline-none"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700">
                  Additional Instructions (Optional)
                </label>
                <textarea
                  rows={2}
                  value={additionalInstructions}
                  onChange={(e) => setAdditionalInstructions(e.target.value)}
                  placeholder="Gate code, contact person, or handling notes..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <div className="flex items-center gap-2.5">
              <PackageCheck className="h-6 w-6 text-indigo-700" />
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Step 4: Review & Submit Request
                </h2>
                <p className="text-sm text-slate-500">
                  Verify your categories, estimated weights, and pickup details.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5">Est. Weight</th>
                    <th className="px-4 py-2.5">Unit Price</th>
                    <th className="px-4 py-2.5 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {itemsList.map((item) => {
                    const estW = Number(item.estimatedWeightKg) || 0;
                    return (
                      <tr key={item.categoryId}>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {item.categoryName}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{estW} kg</td>
                        <td className="px-4 py-3 text-slate-600">
                          {formatCurrency(item.pricePerKg)}/kg
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-900">
                          {formatCurrency(estW * item.pricePerKg)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 gap-4 rounded-xl border border-indigo-100 bg-indigo-50/70 p-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase text-indigo-800">
                  Pickup Location
                </p>
                <p className="mt-1 font-medium text-slate-900">
                  {pickupAddress}
                </p>
                <p className="text-xs text-slate-600">
                  Area: {selectedArea?.name}, {selectedArea?.city}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-indigo-800">
                  Preferred Schedule
                </p>
                <p className="mt-1 font-medium text-slate-900">
                  {preferredPickupDate} ({preferredTimeSlot})
                </p>
                <p className="mt-2 text-base font-extrabold text-indigo-800">
                  Estimated Fee: {formatCurrency(estimatedTotalFee)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
          <button
            type="button"
            disabled={step === 1 || submitting}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Back
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800"
            >
              Continue
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function RequestPickupPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl space-y-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <RequestPickupContent />
    </Suspense>
  );
}
