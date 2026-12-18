'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  DollarSign,
  Loader2,
  MapPin,
  Scale,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import type { CollectionRequest } from '@/lib/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  PaymentStatusBadge,
  RequestStatusBadge,
} from '@/components/ui/StatusBadge';
import { RequestTimeline } from '@/components/shared/RequestTimeline';
import { ImageUploadField } from '@/components/shared/ImageUploadField';
import { Skeleton } from '@/components/ui/Skeleton';

const TIME_SLOTS = [
  '08:00 AM - 11:00 AM',
  '11:00 AM - 02:00 PM',
  '02:00 PM - 05:00 PM',
  '05:00 PM - 08:00 PM',
];

export default function OperatorRequestManagePage() {
  const { id } = useParams<{ id: string }>();
  const [request, setRequest] = useState<CollectionRequest | null>(null);
  const [loading, setLoading] = useState(true);

  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledSlot, setScheduledSlot] = useState(TIME_SLOTS[0]);
  const [scheduling, setScheduling] = useState(false);

  const [actualWeights, setActualWeights] = useState<Record<string, string>>(
    {}
  );
  const [proofImage, setProofImage] = useState('');
  const [collectionNotes, setCollectionNotes] = useState('');
  const [collecting, setCollecting] = useState(false);
  const [confirmingFee, setConfirmingFee] = useState(false);

  const loadRequest = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{
        success: boolean;
        data: CollectionRequest;
      }>(`/api/operator/requests/${id}`);
      const reqData = res.data;
      setRequest(reqData);

      const defaultDate = (
        reqData.scheduledPickupDate || reqData.preferredPickupDate
      )?.split('T')[0];
      setScheduledDate(defaultDate || '');
      setScheduledSlot(
        reqData.scheduledTimeSlot || reqData.preferredTimeSlot || TIME_SLOTS[0]
      );
      setProofImage(reqData.collectionProofImage || '');
      setCollectionNotes(reqData.collectionNotes || '');

      const weightsMap: Record<string, string> = {};
      for (const item of reqData.items) {
        weightsMap[item._id] =
          item.actualWeightKg > 0
            ? String(item.actualWeightKg)
            : String(item.estimatedWeightKg);
      }
      setActualWeights(weightsMap);
    } catch (err) {
      toast.error((err as Error).message || 'Failed to load request');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadRequest();
  }, [loadRequest]);

  const handleConfirmSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduledDate) {
      toast.error('Please select a confirmed pickup date');
      return;
    }
    setScheduling(true);
    try {
      await apiFetch(`/api/operator/requests/${id}/schedule`, {
        method: 'PATCH',
        body: JSON.stringify({
          scheduledPickupDate: scheduledDate,
          scheduledTimeSlot: scheduledSlot,
        }),
      });
      toast.success('Pickup schedule confirmed!');
      await loadRequest();
    } catch (err) {
      toast.error((err as Error).message || 'Failed to confirm schedule');
    } finally {
      setScheduling(false);
    }
  };

  const handleRecordCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!request) return;

    const itemsPayload = request.items.map((item) => ({
      itemId: item._id,
      actualWeightKg: Number(actualWeights[item._id] || 0),
    }));

    const totalActual = itemsPayload.reduce(
      (s, i) => s + i.actualWeightKg,
      0
    );
    if (totalActual <= 0) {
      toast.error('Total actual collected weight must be greater than 0 kg.');
      return;
    }

    setCollecting(true);
    try {
      await apiFetch(`/api/operator/requests/${id}/collect`, {
        method: 'PATCH',
        body: JSON.stringify({
          items: itemsPayload,
          collectionProofImage: proofImage,
          collectionNotes,
        }),
      });
      toast.success(
        'Actual collected waste saved! Review and confirm the final fee below.'
      );
      await loadRequest();
    } catch (err) {
      toast.error((err as Error).message || 'Failed to record collection');
    } finally {
      setCollecting(false);
    }
  };

  const handleConfirmFinalFee = async () => {
    setConfirmingFee(true);
    try {
      await apiFetch(`/api/operator/requests/${id}/confirm-fee`, {
        method: 'PATCH',
      });
      toast.success(
        'Final fee confirmed! Customer has been notified to complete payment.'
      );
      await loadRequest();
    } catch (err) {
      toast.error((err as Error).message || 'Failed to confirm final fee');
    } finally {
      setConfirmingFee(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (!request) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm text-slate-600">Request not found.</p>
      </div>
    );
  }

  const canSchedule = ['APPROVED', 'SCHEDULED'].includes(request.status);
  const canCollect = ['SCHEDULED', 'COLLECTED'].includes(request.status);
  const canConfirmFee = request.status === 'COLLECTED';

  const previewFinalFee = request.items.reduce((sum, item) => {
    const w = Number(actualWeights[item._id] || 0);
    return sum + w * item.unitPricePerKg;
  }, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/operator/requests"
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">
                {request.requestNumber}
              </h2>
              <RequestStatusBadge status={request.status} />
              <PaymentStatusBadge status={request.paymentStatus} />
            </div>
            <p className="text-xs text-slate-500">
              Preferred: {formatDate(request.preferredPickupDate)} (
              {request.preferredTimeSlot})
            </p>
          </div>
        </div>

        {request.status === 'PAID' && (
          <Link
            href="/operator/recycling"
            className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            Go to Waste Sorting & Recycling →
          </Link>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <RequestTimeline status={request.status} />
      </div>

      {/* Step 1: Request Information */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <User className="h-4 w-4 text-emerald-700" />
            Customer & Pickup Information
          </div>
          <dl className="mt-3 space-y-2 text-sm">
            <div>
              <dt className="text-xs text-slate-400">Customer</dt>
              <dd className="font-semibold text-slate-900">
                {request.customerInfo.name} ({request.customerInfo.email})
              </dd>
              {request.customerInfo.phone && (
                <dd className="text-xs text-slate-600">
                  Phone: {request.customerInfo.phone}
                </dd>
              )}
            </div>
            <div className="flex items-start gap-2 pt-1">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <p className="font-medium text-slate-800">
                  {request.pickupAddress}
                </p>
                <p className="text-xs text-slate-500">{request.cityOrArea}</p>
              </div>
            </div>
            {request.additionalInstructions && (
              <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                <strong>Customer Note:</strong> {request.additionalInstructions}
              </div>
            )}
          </dl>
        </div>

        {/* Step 2: Confirm Pickup Schedule */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <CalendarCheck className="h-4 w-4 text-emerald-700" />
            Step 2: Confirm Pickup Schedule
          </div>
          <form onSubmit={handleConfirmSchedule} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Confirmed Date
                </label>
                <input
                  type="date"
                  disabled={!canSchedule}
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Time Slot
                </label>
                <select
                  disabled={!canSchedule}
                  value={scheduledSlot}
                  onChange={(e) => setScheduledSlot(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 disabled:bg-slate-50"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {canSchedule ? (
              <button
                type="submit"
                disabled={scheduling}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {scheduling && <Loader2 className="h-4 w-4 animate-spin" />}
                {request.status === 'SCHEDULED'
                  ? 'Update Schedule'
                  : 'Confirm Schedule'}
              </button>
            ) : (
              <p className="text-xs text-slate-500">
                Schedule confirmed:{' '}
                <strong>
                  {formatDate(request.scheduledPickupDate)} (
                  {request.scheduledTimeSlot})
                </strong>
              </p>
            )}
          </form>
        </div>
      </div>

      {/* Step 3: Record Waste Collection & Final Fee */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-emerald-700" />
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Step 3: Record Actual Collected Waste & Final Fee
              </h3>
              <p className="text-xs text-slate-500">
                Unit prices are locked by Admin snapshot. Final fee is
                calculated automatically on the backend.
              </p>
            </div>
          </div>
          <div className="rounded-xl bg-emerald-50 px-4 py-2 text-right">
            <p className="text-[11px] font-medium text-emerald-700">
              Calculated Final Fee
            </p>
            <p className="text-lg font-extrabold text-emerald-900">
              {formatCurrency(
                request.finalTotalFee !== undefined && !canCollect
                  ? request.finalTotalFee
                  : previewFinalFee
              )}
            </p>
          </div>
        </div>

        <form onSubmit={handleRecordCollection} className="mt-5 space-y-5">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Category</th>
                  <th className="px-4 py-2.5">Est. Weight</th>
                  <th className="px-4 py-2.5">Saved Price/kg</th>
                  <th className="px-4 py-2.5">Actual Weight (kg) *</th>
                  <th className="px-4 py-2.5 text-right">Line Fee</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {request.items.map((item) => {
                  const val = actualWeights[item._id] ?? '0';
                  const numVal = Number(val) || 0;
                  return (
                    <tr key={item._id}>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {item.categoryName}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {item.estimatedWeightKg} kg
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {formatCurrency(item.unitPricePerKg)}
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          disabled={!canCollect}
                          value={val}
                          onChange={(e) =>
                            setActualWeights((prev) => ({
                              ...prev,
                              [item._id]: e.target.value,
                            }))
                          }
                          className="w-28 rounded-xl border border-slate-200 px-3 py-1.5 text-sm text-slate-900 disabled:bg-slate-50"
                        />
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        {formatCurrency(numVal * item.unitPricePerKg)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Collection Notes (Optional)
              </label>
              <textarea
                rows={3}
                disabled={!canCollect}
                value={collectionNotes}
                onChange={(e) => setCollectionNotes(e.target.value)}
                placeholder="Notes on waste condition, packaging, or pickup..."
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 disabled:bg-slate-50"
              />
            </div>

            {canCollect ? (
              <ImageUploadField
                label="Collection Proof Image (Optional)"
                value={proofImage}
                onChange={setProofImage}
                folder="proofs"
              />
            ) : (
              proofImage && (
                <div>
                  <p className="text-sm font-medium text-slate-700">
                    Collection Proof
                  </p>
                  <img
                    src={proofImage}
                    alt="Proof"
                    className="mt-2 h-28 w-44 rounded-xl border border-slate-200 object-cover"
                  />
                </div>
              )
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
            {canCollect && (
              <button
                type="submit"
                disabled={collecting}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-800 disabled:opacity-50"
              >
                {collecting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                {request.status === 'COLLECTED'
                  ? 'Update Collected Quantities'
                  : 'Submit Collection (COLLECTED)'}
              </button>
            )}

            {canConfirmFee && (
              <button
                type="button"
                disabled={confirmingFee}
                onClick={handleConfirmFinalFee}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {confirmingFee ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <DollarSign className="h-4 w-4" />
                )}
                Confirm Final Fee & Request Payment
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
