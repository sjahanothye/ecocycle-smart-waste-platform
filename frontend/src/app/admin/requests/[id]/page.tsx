'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import type { CollectionRequest, PaymentRecord } from '@/lib/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  PaymentStatusBadge,
  RequestStatusBadge,
} from '@/components/ui/StatusBadge';
import { RequestTimeline } from '@/components/shared/RequestTimeline';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';

interface ActiveOperator {
  id: string;
  name: string;
  email: string;
  phone: string;
}

export default function AdminRequestDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [request, setRequest] = useState<CollectionRequest | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [operators, setOperators] = useState<ActiveOperator[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedOperatorId, setSelectedOperatorId] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, opRes] = await Promise.all([
        apiFetch<{
          success: boolean;
          data: { request: CollectionRequest; payments: PaymentRecord[] };
        }>(`/api/admin/requests/${id}`),
        apiFetch<{ success: boolean; data: ActiveOperator[] }>(
          '/api/admin/operators?status=ACTIVE'
        ),
      ]);
      setRequest(reqRes.data.request);
      setPayments(reqRes.data.payments);
      setOperators(opRes.data);
      setSelectedOperatorId(
        reqRes.data.request.assignedOperatorId || opRes.data[0]?.id || ''
      );
    } catch (err) {
      toast.error((err as Error).message || 'Failed to load request details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleApproveAndAssign = async () => {
    if (!selectedOperatorId) {
      toast.error('Please select an active Operator.');
      return;
    }
    setActionLoading(true);
    try {
      await apiFetch(`/api/admin/requests/${id}/approve`, {
        method: 'PATCH',
        body: JSON.stringify({ operatorId: selectedOperatorId }),
      });
      toast.success('Request approved and Operator assigned!');
      await loadData();
    } catch (err) {
      toast.error((err as Error).message || 'Failed to approve request');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReassign = async () => {
    if (!selectedOperatorId) {
      toast.error('Please select an active Operator.');
      return;
    }
    setActionLoading(true);
    try {
      await apiFetch(`/api/admin/requests/${id}/reassign`, {
        method: 'PATCH',
        body: JSON.stringify({ operatorId: selectedOperatorId }),
      });
      toast.success('Operator reassigned successfully!');
      await loadData();
    } catch (err) {
      toast.error((err as Error).message || 'Failed to reassign operator');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rejectionReason.trim().length < 3) {
      toast.error('Please enter a rejection reason.');
      return;
    }
    setActionLoading(true);
    try {
      await apiFetch(`/api/admin/requests/${id}/reject`, {
        method: 'PATCH',
        body: JSON.stringify({ reason: rejectionReason.trim() }),
      });
      toast.success('Request rejected');
      setRejectOpen(false);
      await loadData();
    } catch (err) {
      toast.error((err as Error).message || 'Failed to reject request');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!request) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        Request not found.
      </div>
    );
  }

  const canApprove = request.status === 'REQUESTED';
  const canReassign = ['APPROVED', 'SCHEDULED'].includes(request.status);
  const canReject = ['REQUESTED', 'APPROVED', 'SCHEDULED'].includes(
    request.status
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/requests"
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
              Customer: {request.customerInfo.name} ({request.customerInfo.email}
              )
            </p>
          </div>
        </div>

        {canReject && (
          <button
            type="button"
            onClick={() => setRejectOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
          >
            <XCircle className="h-4 w-4" />
            Reject Request
          </button>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <RequestTimeline status={request.status} />
        {request.rejectionReason && (
          <p className="mt-3 text-xs text-red-700">
            Rejection Reason: <strong>{request.rejectionReason}</strong>
          </p>
        )}
      </div>

      {/* Admin Assignment Box */}
      {(canApprove || canReassign) && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="block text-sm font-bold text-emerald-950">
                {canApprove
                  ? 'Assign Active Operator & Approve Request'
                  : 'Reassign Operator (Before Collection Starts)'}
              </label>
              <select
                value={selectedOperatorId}
                onChange={(e) => setSelectedOperatorId(e.target.value)}
                className="mt-2 w-full rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-sm text-slate-800"
              >
                <option value="">Select an active operator...</option>
                {operators.map((op) => (
                  <option key={op.id} value={op.id}>
                    {op.name} ({op.email})
                  </option>
                ))}
              </select>
            </div>

            {canApprove ? (
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleApproveAndAssign}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {actionLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Approve & Assign
              </button>
            ) : (
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleReassign}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {actionLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserCheck className="h-4 w-4" />
                )}
                Reassign Operator
              </button>
            )}
          </div>
        </div>
      )}

      {/* Details & Waste Items */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900">Pickup Info</h3>
          <dl className="mt-3 space-y-2 text-xs">
            <div>
              <dt className="text-slate-400">Address</dt>
              <dd className="font-medium text-slate-800">
                {request.pickupAddress}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400">Service Area</dt>
              <dd className="font-medium text-slate-800">
                {request.cityOrArea}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400">Preferred Date</dt>
              <dd className="font-medium text-slate-800">
                {formatDate(request.preferredPickupDate)} (
                {request.preferredTimeSlot})
              </dd>
            </div>
            {request.scheduledPickupDate && (
              <div>
                <dt className="text-slate-400">Confirmed Schedule</dt>
                <dd className="font-semibold text-emerald-700">
                  {formatDate(request.scheduledPickupDate)} (
                  {request.scheduledTimeSlot})
                </dd>
              </div>
            )}
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900">Operator Info</h3>
          <dl className="mt-3 space-y-2 text-xs">
            <div>
              <dt className="text-slate-400">Assigned Operator</dt>
              <dd className="font-medium text-slate-800">
                {request.assignedOperatorInfo?.name || 'Not assigned'}
              </dd>
              <dd className="text-slate-500">
                {request.assignedOperatorInfo?.email}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400">Collection Notes</dt>
              <dd className="text-slate-700">
                {request.collectionNotes || '—'}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900">Fee & Payments</h3>
          <dl className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-500">Estimated Fee</dt>
              <dd className="font-semibold">
                {formatCurrency(request.estimatedTotalFee)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Final Fee</dt>
              <dd className="text-base font-extrabold text-emerald-700">
                {request.finalTotalFee !== undefined
                  ? formatCurrency(request.finalTotalFee)
                  : 'Pending'}
              </dd>
            </div>
            {payments.length > 0 && (
              <div className="border-t border-slate-100 pt-2">
                <p className="font-semibold text-slate-700">
                  Latest TX: {payments[0].transactionId || 'Pending'}
                </p>
              </div>
            )}
          </dl>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-sm font-bold text-slate-900">
            Categories & Recycling Breakdown
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price/kg</th>
                <th className="px-4 py-3">Est. (kg)</th>
                <th className="px-4 py-3">Actual (kg)</th>
                <th className="px-4 py-3">Recyclable</th>
                <th className="px-4 py-3">Non-Recyclable</th>
                <th className="px-4 py-3">Center & Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {request.items.map((item) => (
                <tr key={item._id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {item.categoryName}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {formatCurrency(item.unitPricePerKg)}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {item.estimatedWeightKg}
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {item.actualWeightKg}
                  </td>
                  <td className="px-4 py-3 font-semibold text-emerald-700">
                    {item.recyclableWeightKg}
                  </td>
                  <td className="px-4 py-3">{item.nonRecyclableWeightKg}</td>
                  <td className="px-4 py-3 text-xs">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                      {item.processingStatus}
                    </span>
                    {item.recyclingCenterName && (
                      <p className="mt-1 text-slate-500">
                        {item.recyclingCenterName}
                      </p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title="Reject Collection Request"
        description={`Provide a clear rejection reason for ${request.requestNumber}`}
      >
        <form onSubmit={handleReject} className="space-y-4">
          <textarea
            rows={3}
            required
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="Reason for rejecting this request..."
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {actionLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm Rejection
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
