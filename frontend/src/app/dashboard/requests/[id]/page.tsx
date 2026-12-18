'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  CreditCard,
  Loader2,
  MapPin,
  Printer,
  Recycle,
  Truck,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import type { CollectionRequest, PaymentRecord } from '@/lib/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import { printCollectionInvoice } from '@/lib/invoice';
import {
  PaymentStatusBadge,
  RequestStatusBadge,
} from '@/components/ui/StatusBadge';
import { RequestTimeline } from '@/components/shared/RequestTimeline';
import { ConfirmDialog } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';

export default function CustomerRequestDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [request, setRequest] = useState<CollectionRequest | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{
        success: boolean;
        data: { request: CollectionRequest; payments: PaymentRecord[] };
      }>(`/api/customer/requests/${id}`);
      setRequest(res.data.request);
      setPayments(res.data.payments);
    } catch (err) {
      toast.error((err as Error).message || 'Failed to load request details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handlePayNow = async () => {
    if (!request) return;
    setPaying(true);
    try {
      const res = await apiFetch<{
        success: boolean;
        data: { checkoutUrl: string; sessionId: string };
      }>('/api/payments/create-checkout-session', {
        method: 'POST',
        body: JSON.stringify({ requestId: request._id }),
      });

      if (res.data.checkoutUrl) {
        window.location.href = res.data.checkoutUrl;
      } else {
        toast.error('Checkout session URL not returned');
        setPaying(false);
      }
    } catch (err) {
      toast.error((err as Error).message || 'Unable to start Stripe checkout');
      setPaying(false);
    }
  };

  const handleCancel = async () => {
    if (!request) return;
    setCancelling(true);
    try {
      await apiFetch(`/api/customer/requests/${request._id}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify({ reason: 'Cancelled by customer' }),
      });
      toast.success('Request cancelled');
      setCancelOpen(false);
      await loadDetails();
    } catch (err) {
      toast.error((err as Error).message || 'Failed to cancel request');
    } finally {
      setCancelling(false);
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
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm text-slate-600">Collection request not found.</p>
        <Link
          href="/dashboard/requests"
          className="mt-4 inline-block text-sm font-semibold text-indigo-700 hover:underline"
        >
          Back to My Requests
        </Link>
      </div>
    );
  }

  const canCancel = ['REQUESTED', 'APPROVED', 'SCHEDULED'].includes(
    request.status
  );
  const canPay =
    request.status === 'AWAITING_PAYMENT' && request.paymentStatus !== 'PAID';

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/requests"
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-bold text-slate-900">
                {request.requestNumber}
              </h2>
              <RequestStatusBadge status={request.status} />
              <PaymentStatusBadge status={request.paymentStatus} />
            </div>
            <p className="text-xs text-slate-500">
              Submitted on {formatDate(request.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(request.paymentStatus === 'PAID' || request.finalTotalFee !== undefined) && (
            <button
              type="button"
              onClick={() =>
                printCollectionInvoice(
                  request,
                  payments.find((p) => p.status === 'PAID') || payments[0]
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-800 hover:bg-indigo-100"
            >
              <Printer className="h-4 w-4" />
              Print / Save Invoice
            </button>
          )}

          {canCancel && (
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
            >
              <XCircle className="h-4 w-4" />
              Cancel Request
            </button>
          )}

          {canPay && (
            <button
              type="button"
              disabled={paying}
              onClick={handlePayNow}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:opacity-50"
            >
              {paying ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CreditCard className="h-4 w-4" />
              )}
              {paying
                ? 'Redirecting to Stripe...'
                : request.paymentStatus === 'FAILED'
                  ? `Retry Payment (${formatCurrency(request.finalTotalFee)})`
                  : `Pay Now (${formatCurrency(request.finalTotalFee)})`}
            </button>
          )}
        </div>
      </div>

      {/* Status Timeline */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="mb-4 text-sm font-bold text-slate-900">
          Progress Timeline
        </h3>
        <RequestTimeline status={request.status} />
        {request.rejectionReason && (
          <p className="mt-3 text-xs text-red-700">
            Rejection Reason: <strong>{request.rejectionReason}</strong>
          </p>
        )}
      </div>

      {/* Info Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <MapPin className="h-4 w-4 text-indigo-700" />
            Pickup Details
          </div>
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
              <dt className="text-slate-400">Preferred Date & Slot</dt>
              <dd className="font-medium text-slate-800">
                {formatDate(request.preferredPickupDate)} (
                {request.preferredTimeSlot})
              </dd>
            </div>
            {request.scheduledPickupDate && (
              <div>
                <dt className="text-slate-400">Confirmed Schedule</dt>
                <dd className="font-semibold text-indigo-800">
                  {formatDate(request.scheduledPickupDate)} (
                  {request.scheduledTimeSlot})
                </dd>
              </div>
            )}
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Truck className="h-4 w-4 text-indigo-700" />
            Operator & Collection
          </div>
          <dl className="mt-3 space-y-2 text-xs">
            <div>
              <dt className="text-slate-400">Assigned Operator</dt>
              <dd className="font-medium text-slate-800">
                {request.assignedOperatorInfo?.name || 'Not assigned yet'}
              </dd>
              {request.assignedOperatorInfo?.phone && (
                <dd className="text-slate-500">
                  {request.assignedOperatorInfo.phone}
                </dd>
              )}
            </div>
            <div>
              <dt className="text-slate-400">Collection Notes</dt>
              <dd className="font-medium text-slate-800">
                {request.collectionNotes || '—'}
              </dd>
            </div>
            {request.collectionProofImage && (
              <div>
                <dt className="mb-1 text-slate-400">Collection Proof</dt>
                <img
                  src={request.collectionProofImage}
                  alt="Collection proof"
                  className="h-24 w-36 rounded-xl border border-slate-200 object-cover"
                />
              </div>
            )}
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <CreditCard className="h-4 w-4 text-indigo-700" />
            Fee Summary
          </div>
          <dl className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-500">Estimated Fee</dt>
              <dd className="font-semibold text-slate-800">
                {formatCurrency(request.estimatedTotalFee)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2">
              <dt className="text-slate-500">Final Collection Fee</dt>
              <dd className="text-base font-extrabold text-indigo-800">
                {request.finalTotalFee !== undefined
                  ? formatCurrency(request.finalTotalFee)
                  : 'Pending weighing'}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Waste Items & Recycling Summary */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
          <Recycle className="h-4 w-4 text-indigo-700" />
          <h3 className="text-sm font-bold text-slate-900">
            Waste Categories & Recycling Summary
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Unit Price</th>
                <th className="px-4 py-3">Est. Weight</th>
                <th className="px-4 py-3">Actual Weight</th>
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
                    {formatCurrency(item.unitPricePerKg)}/kg
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {item.estimatedWeightKg} kg
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {item.actualWeightKg} kg
                  </td>
                  <td className="px-4 py-3 text-indigo-700 font-semibold">
                    {item.recyclableWeightKg} kg
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {item.nonRecyclableWeightKg} kg
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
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

      {/* Payments Linked */}
      {payments.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="mb-3 text-sm font-bold text-slate-900">
            Payment Attempts
          </h3>
          <div className="space-y-2 text-xs">
            {payments.map((p) => (
              <div
                key={p._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3"
              >
                <div>
                  <p className="font-semibold text-slate-900">
                    {formatCurrency(p.amount)} via {p.paymentMethod.toUpperCase()}
                  </p>
                  <p className="text-slate-500">
                    TX: {p.transactionId || p.stripeSessionId || '—'}
                  </p>
                </div>
                <PaymentStatusBadge status={p.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleCancel}
        loading={cancelling}
        title="Cancel Collection Request"
        message={`Are you sure you want to cancel request ${request.requestNumber}? This action cannot be undone.`}
        confirmLabel="Yes, Cancel Request"
      />
    </div>
  );
}
