'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CreditCard, Eye, Loader2, Printer, Search } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import type {
  CollectionRequest,
  PaginationMeta,
  PaymentRecord,
} from '@/lib/types';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { printPaymentTransactionReceipt } from '@/lib/invoice';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { PaymentStatusBadge } from '@/components/ui/StatusBadge';
import { Pagination } from '@/components/ui/Pagination';
import { Modal } from '@/components/ui/Modal';

export default function CustomerPaymentsPage() {
  const [items, setItems] = useState<PaymentRecord[]>([]);
  const [pendingBills, setPendingBills] = useState<CollectionRequest[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<PaymentRecord | null>(null);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
      });
      if (search.trim()) params.set('search', search.trim());
      if (status !== 'ALL') params.set('status', status);

      const [payRes, awaitingRes] = await Promise.all([
        apiFetch<{
          success: boolean;
          data: { items: PaymentRecord[]; pagination: PaginationMeta };
        }>(`/api/customer/payments?${params.toString()}`),
        apiFetch<{
          success: boolean;
          data: { items: CollectionRequest[] };
        }>('/api/customer/requests?status=AWAITING_PAYMENT&limit=20'),
      ]);

      setItems(payRes.data.items);
      setPagination(payRes.data.pagination);
      setPendingBills(
        awaitingRes.data.items.filter((r) => r.paymentStatus !== 'PAID')
      );
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const handlePayNow = async (requestId: string) => {
    setPayingId(requestId);
    try {
      const res = await apiFetch<{
        success: boolean;
        data: { checkoutUrl: string };
      }>('/api/payments/create-checkout-session', {
        method: 'POST',
        body: JSON.stringify({ requestId }),
      });

      if (res.data.checkoutUrl) {
        window.location.href = res.data.checkoutUrl;
      } else {
        toast.error('Checkout session URL not returned');
        setPayingId(null);
      }
    } catch (err) {
      toast.error((err as Error).message || 'Unable to start Stripe checkout');
      setPayingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Payments &amp; Billing
        </h2>
        <p className="text-sm text-slate-500">
          Pay bills awaiting settlement via Stripe and view verified transaction
          receipts
        </p>
      </div>

      {/* Bills Awaiting Payment */}
      {pendingBills.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 shadow-xs dark:border-amber-900/50 dark:bg-amber-950/20">
          <div className="flex flex-col justify-between gap-2 border-b border-amber-200/70 pb-3 sm:flex-row sm:items-center dark:border-amber-900/40">
            <div>
              <h3 className="text-sm font-bold text-amber-950 dark:text-amber-200">
                Bills Awaiting Payment ({pendingBills.length})
              </h3>
              <p className="text-xs text-amber-800 dark:text-amber-300/80">
                Stripe Test Card: <span className="font-mono font-semibold">4242 4242 4242 4242</span> • Expiry <span className="font-mono font-semibold">12/28</span> • CVC <span className="font-mono font-semibold">424</span>
              </p>
            </div>
          </div>

          <div className="mt-3 space-y-2.5">
            {pendingBills.map((bill) => (
              <div
                key={bill._id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/dashboard/requests/${bill._id}`}
                      className="text-sm font-bold text-slate-900 hover:underline"
                    >
                      {bill.requestNumber}
                    </Link>
                    <PaymentStatusBadge status={bill.paymentStatus} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {bill.items
                      .map((i) => `${i.categoryName} (${i.actualWeightKg} kg)`)
                      .join(', ')}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-base font-extrabold text-indigo-800">
                    {formatCurrency(bill.finalTotalFee)}
                  </span>
                  <button
                    type="button"
                    disabled={payingId === bill._id}
                    onClick={() => handlePayNow(bill._id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-800 disabled:opacity-50"
                  >
                    {payingId === bill._id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CreditCard className="h-3.5 w-3.5" />
                    )}
                    {payingId === bill._id
                      ? 'Redirecting...'
                      : bill.paymentStatus === 'FAILED'
                        ? 'Retry Payment'
                        : 'Pay Now'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by request # or transaction ID..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-800 focus:border-indigo-600 focus:outline-none"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-600 focus:outline-none"
        >
          <option value="ALL">All Payment Statuses</option>
          <option value="PAID">PAID</option>
          <option value="PENDING">PENDING</option>
          <option value="FAILED">FAILED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            {items.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-500">
                No payment records found.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Request #</th>
                    <th className="px-4 py-3">Transaction ID</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {p.requestNumber}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">
                        {p.transactionId || p.stripeSessionId || '—'}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {formatCurrency(p.amount)}
                      </td>
                      <td className="px-4 py-3 uppercase text-xs text-slate-600">
                        {p.paymentMethod}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {formatDateTime(p.paidAt || p.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <PaymentStatusBadge status={p.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelected(p)}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Transaction Details"
        description={selected ? `Request ${selected.requestNumber}` : ''}
      >
        {selected && (
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Status</dt>
              <dd>
                <PaymentStatusBadge status={selected.status} />
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Amount</dt>
              <dd className="font-bold text-slate-900">
                {formatCurrency(selected.amount)} (
                {selected.currency.toUpperCase()})
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Payment Method</dt>
              <dd className="uppercase font-medium text-slate-800">
                {selected.paymentMethod}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Transaction ID</dt>
              <dd className="mt-0.5 break-all font-mono text-xs text-slate-800">
                {selected.transactionId || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Stripe Session ID</dt>
              <dd className="mt-0.5 break-all font-mono text-xs text-slate-800">
                {selected.stripeSessionId || '—'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Timestamp</dt>
              <dd className="text-slate-800">
                {formatDateTime(selected.paidAt || selected.createdAt)}
              </dd>
            </div>
            <div className="flex justify-end border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => printPaymentTransactionReceipt(selected)}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-800"
              >
                <Printer className="h-4 w-4" />
                Print / Save Receipt
              </button>
            </div>
          </dl>
        )}
      </Modal>
    </div>
  );
}
