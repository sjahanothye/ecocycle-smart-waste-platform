'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Recycle, Save } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import type { CollectionRequest, RecyclingCenter } from '@/lib/types';
import { RequestStatusBadge } from '@/components/ui/StatusBadge';
import { TableSkeleton } from '@/components/ui/Skeleton';

interface ItemDraft {
  recyclableWeightKg: string;
  nonRecyclableWeightKg: string;
  recyclingCenterId: string;
  processingNotes: string;
}

export default function OperatorRecyclingPage() {
  const [requests, setRequests] = useState<CollectionRequest[]>([]);
  const [centers, setCenters] = useState<RecyclingCenter[]>([]);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, ItemDraft>>({});
  const [savingReqId, setSavingReqId] = useState<string | null>(null);
  const [completingId, setCompletingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [paidRes, completedRes, centersRes] = await Promise.all([
        apiFetch<{
          success: boolean;
          data: { items: CollectionRequest[] };
        }>('/api/operator/requests?status=PAID&limit=50'),
        apiFetch<{
          success: boolean;
          data: { items: CollectionRequest[] };
        }>('/api/operator/requests?status=COMPLETED&limit=20'),
        apiFetch<{ success: boolean; data: RecyclingCenter[] }>(
          '/api/public/recycling-centers',
          { authRequired: false }
        ),
      ]);

      const combined = [...paidRes.data.items, ...completedRes.data.items];
      setRequests(combined);
      setCenters(centersRes.data);

      const initialDrafts: Record<string, ItemDraft> = {};
      for (const req of combined) {
        for (const item of req.items) {
          initialDrafts[item._id] = {
            recyclableWeightKg:
              item.processingStatus === 'PROCESSED'
                ? String(item.recyclableWeightKg)
                : String(item.actualWeightKg),
            nonRecyclableWeightKg:
              item.processingStatus === 'PROCESSED'
                ? String(item.nonRecyclableWeightKg)
                : '0',
            recyclingCenterId: item.recyclingCenterId || '',
            processingNotes: item.processingNotes || '',
          };
        }
      }
      setDrafts(initialDrafts);
    } catch {
      toast.error('Failed to load recycling tasks');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateDraft = (
    itemId: string,
    field: keyof ItemDraft,
    value: string
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        [field]: value,
      },
    }));
  };

  const handleSaveRecycling = async (req: CollectionRequest) => {
    for (const item of req.items) {
      const d = drafts[item._id];
      const r = Number(d?.recyclableWeightKg || 0);
      const nr = Number(d?.nonRecyclableWeightKg || 0);
      if (Math.abs(r + nr - item.actualWeightKg) > 0.01) {
        toast.error(
          `${item.categoryName}: Recyclable (${r} kg) + Non-Recyclable (${nr} kg) must equal Actual Weight (${item.actualWeightKg} kg).`
        );
        return;
      }
    }

    setSavingReqId(req._id);
    try {
      await apiFetch(`/api/operator/requests/${req._id}/recycling`, {
        method: 'PATCH',
        body: JSON.stringify({
          items: req.items.map((item) => {
            const d = drafts[item._id];
            return {
              itemId: item._id,
              recyclableWeightKg: Number(d?.recyclableWeightKg || 0),
              nonRecyclableWeightKg: Number(d?.nonRecyclableWeightKg || 0),
              recyclingCenterId: d?.recyclingCenterId || '',
              processingNotes: d?.processingNotes || '',
            };
          }),
        }),
      });
      toast.success(`Recycling quantities saved for ${req.requestNumber}`);
      await loadData();
    } catch (err) {
      toast.error((err as Error).message || 'Failed to save recycling data');
    } finally {
      setSavingReqId(null);
    }
  };

  const handleComplete = async (reqId: string) => {
    setCompletingId(reqId);
    try {
      await apiFetch(`/api/operator/requests/${reqId}/complete`, {
        method: 'PATCH',
      });
      toast.success('Request marked as COMPLETED!');
      await loadData();
    } catch (err) {
      toast.error((err as Error).message || 'Could not complete request');
    } finally {
      setCompletingId(null);
    }
  };

  if (loading) return <TableSkeleton rows={5} />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Waste Sorting & Recycling
        </h2>
        <p className="text-sm text-slate-500">
          Record recyclable vs non-recyclable weights for PAID requests.
          Validation rule: Recyclable + Non-Recyclable = Actual Collected
          Weight.
        </p>
      </div>

      {requests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          No PAID or COMPLETED requests assigned to you for recycling yet.
        </div>
      ) : (
        <div className="space-y-6">
          {requests.map((req) => {
            const isPaidOnly = req.status === 'PAID';
            const allProcessed = req.items.every(
              (i) => i.processingStatus === 'PROCESSED'
            );

            return (
              <div
                key={req._id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <Recycle className="h-4 w-4 text-emerald-700" />
                      <h3 className="text-base font-bold text-slate-900">
                        {req.requestNumber}
                      </h3>
                      <RequestStatusBadge status={req.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Customer: {req.customerInfo.name} • Area: {req.cityOrArea}
                    </p>
                  </div>

                  {isPaidOnly && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={savingReqId === req._id}
                        onClick={() => handleSaveRecycling(req)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                      >
                        {savingReqId === req._id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Save className="h-3.5 w-3.5" />
                        )}
                        Save Recycling Records
                      </button>
                      <button
                        type="button"
                        disabled={!allProcessed || completingId === req._id}
                        onClick={() => handleComplete(req._id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {completingId === req._id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        Mark COMPLETED
                      </button>
                    </div>
                  )}
                </div>

                <div className="divide-y divide-slate-100 p-5">
                  {req.items.map((item) => {
                    const d = drafts[item._id] || {
                      recyclableWeightKg: String(item.recyclableWeightKg),
                      nonRecyclableWeightKg: String(item.nonRecyclableWeightKg),
                      recyclingCenterId: item.recyclingCenterId || '',
                      processingNotes: item.processingNotes || '',
                    };
                    const sum =
                      (Number(d.recyclableWeightKg) || 0) +
                      (Number(d.nonRecyclableWeightKg) || 0);
                    const validSum =
                      Math.abs(sum - item.actualWeightKg) <= 0.01;

                    return (
                      <div key={item._id} className="py-4 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-bold text-slate-900">
                              {item.categoryName}
                            </h4>
                            <p className="text-xs text-slate-500">
                              Actual Collected Weight:{' '}
                              <strong className="text-slate-800">
                                {item.actualWeightKg} kg
                              </strong>
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              item.processingStatus === 'PROCESSED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {item.processingStatus}
                          </span>
                        </div>

                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
                          <div>
                            <label className="block text-xs font-medium text-slate-600">
                              Recyclable (kg)
                            </label>
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              disabled={!isPaidOnly}
                              value={d.recyclableWeightKg}
                              onChange={(e) =>
                                updateDraft(
                                  item._id,
                                  'recyclableWeightKg',
                                  e.target.value
                                )
                              }
                              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-1.5 text-sm disabled:bg-slate-50"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-600">
                              Non-Recyclable (kg)
                            </label>
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              disabled={!isPaidOnly}
                              value={d.nonRecyclableWeightKg}
                              onChange={(e) =>
                                updateDraft(
                                  item._id,
                                  'nonRecyclableWeightKg',
                                  e.target.value
                                )
                              }
                              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-1.5 text-sm disabled:bg-slate-50"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-600">
                              Recycling Center (Optional)
                            </label>
                            <select
                              disabled={!isPaidOnly}
                              value={d.recyclingCenterId}
                              onChange={(e) =>
                                updateDraft(
                                  item._id,
                                  'recyclingCenterId',
                                  e.target.value
                                )
                              }
                              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm disabled:bg-slate-50"
                            >
                              <option value="">None / Direct Sorting</option>
                              {centers.map((c) => (
                                <option key={c._id} value={c._id}>
                                  {c.name} ({c.city})
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-600">
                              Processing Notes
                            </label>
                            <input
                              type="text"
                              disabled={!isPaidOnly}
                              value={d.processingNotes}
                              onChange={(e) =>
                                updateDraft(
                                  item._id,
                                  'processingNotes',
                                  e.target.value
                                )
                              }
                              placeholder="Sorting batch notes..."
                              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-1.5 text-sm disabled:bg-slate-50"
                            />
                          </div>
                        </div>

                        {isPaidOnly && !validSum && (
                          <p className="mt-1.5 text-xs font-medium text-red-600">
                            Sum ({sum.toFixed(2)} kg) must equal Actual
                            Collected Weight ({item.actualWeightKg} kg).
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
