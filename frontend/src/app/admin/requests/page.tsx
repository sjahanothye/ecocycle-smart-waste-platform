'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  ArrowUpDown,
  Eye,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import type { CollectionRequest, PaginationMeta } from '@/lib/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import { TableSkeleton } from '@/components/ui/Skeleton';
import {
  PaymentStatusBadge,
  RequestStatusBadge,
} from '@/components/ui/StatusBadge';
import { Pagination } from '@/components/ui/Pagination';
import { ConfirmDialog } from '@/components/ui/Modal';

const REQUEST_STATUSES = [
  'ALL',
  'REQUESTED',
  'APPROVED',
  'SCHEDULED',
  'COLLECTED',
  'AWAITING_PAYMENT',
  'PAID',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
];

export default function AdminRequestsPage() {
  const [items, setItems] = useState<CollectionRequest[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [paymentStatus, setPaymentStatus] = useState('ALL');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState<CollectionRequest | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
        sortBy: 'createdAt',
        sortOrder,
      });
      if (search.trim()) params.set('search', search.trim());
      if (status !== 'ALL') params.set('status', status);
      if (paymentStatus !== 'ALL') params.set('paymentStatus', paymentStatus);

      const res = await apiFetch<{
        success: boolean;
        data: { items: CollectionRequest[]; pagination: PaginationMeta };
      }>(`/api/admin/requests?${params.toString()}`);

      setItems(res.data.items);
      setPagination(res.data.pagination);
    } catch {
      toast.error('Failed to load collection requests');
    } finally {
      setLoading(false);
    }
  }, [page, search, status, paymentStatus, sortOrder]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/admin/requests/${deleteTarget._id}`, {
        method: 'DELETE',
      });
      toast.success('Request deleted');
      setDeleteTarget(null);
      await loadRequests();
    } catch (err) {
      toast.error((err as Error).message || 'Cannot delete this request');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Manage Collection Requests
        </h2>
        <p className="text-sm text-slate-500">
          Review, approve, assign operators, or reject waste collection requests
        </p>
      </div>

      {/* Advanced Search & Filter Bar (Challenge 1) */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search request # or customer..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm"
          />
        </div>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
        >
          {REQUEST_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s === 'ALL' ? 'All Request Statuses' : s.replace(/_/g, ' ')}
            </option>
          ))}
        </select>

        <select
          value={paymentStatus}
          onChange={(e) => {
            setPaymentStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
        >
          <option value="ALL">All Payment Statuses</option>
          <option value="UNPAID">UNPAID</option>
          <option value="PENDING">PENDING</option>
          <option value="PAID">PAID</option>
          <option value="FAILED">FAILED</option>
        </select>

        <button
          type="button"
          onClick={() => setSortOrder((o) => (o === 'desc' ? 'asc' : 'desc'))}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowUpDown className="h-4 w-4 text-emerald-700" />
          Date ({sortOrder === 'desc' ? 'Newest' : 'Oldest'})
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            {items.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-500">
                No collection requests match your filters.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Request #</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Area & Date</th>
                    <th className="px-4 py-3">Operator</th>
                    <th className="px-4 py-3">Fee</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((req) => (
                    <tr key={req._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {req.requestNumber}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">
                          {req.customerInfo.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {req.customerInfo.email}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <p>{req.cityOrArea}</p>
                        <p className="text-slate-400">
                          {formatDate(req.preferredPickupDate)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {req.assignedOperatorInfo?.name || 'Unassigned'}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-800">
                        {req.finalTotalFee !== undefined
                          ? formatCurrency(req.finalTotalFee)
                          : `Est. ${formatCurrency(req.estimatedTotalFee)}`}
                      </td>
                      <td className="px-4 py-3">
                        <RequestStatusBadge status={req.status} />
                      </td>
                      <td className="px-4 py-3">
                        <PaymentStatusBadge status={req.paymentStatus} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/admin/requests/${req._id}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Manage
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(req)}
                            className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                            title="Delete (only if no collection/payment records)"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Collection Request"
        message={`Delete request ${deleteTarget?.requestNumber}? Requests with collection or payment records cannot be deleted.`}
        confirmLabel="Delete Request"
      />
    </div>
  );
}
