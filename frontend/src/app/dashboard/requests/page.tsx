'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, ArrowUpDown, Eye, CreditCard } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { CollectionRequest, PaginationMeta } from '@/lib/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import { TableSkeleton } from '@/components/ui/Skeleton';
import {
  PaymentStatusBadge,
  RequestStatusBadge,
} from '@/components/ui/StatusBadge';
import { Pagination } from '@/components/ui/Pagination';

const STATUS_FILTERS = [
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

export default function CustomerRequestsPage() {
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
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(1);

  const fetchRequests = useCallback(async () => {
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

      const res = await apiFetch<{
        success: boolean;
        data: { items: CollectionRequest[]; pagination: PaginationMeta };
      }>(`/api/customer/requests?${params.toString()}`);

      setItems(res.data.items);
      setPagination(res.data.pagination);
    } catch {
      // handled silently
    } finally {
      setLoading(false);
    }
  }, [page, search, status, sortOrder]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            My Collection Requests
          </h2>
          <p className="text-sm text-slate-500">
            Search, filter, and track every waste pickup request
          </p>
        </div>
        <Link
          href="/dashboard/request-pickup"
          className="rounded-xl bg-indigo-700 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-indigo-800"
        >
          + New Pickup Request
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by request number..."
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
          {STATUS_FILTERS.map((s) => (
            <option key={s} value={s}>
              {s === 'ALL' ? 'All Statuses' : s.replace(/_/g, ' ')}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setSortOrder((o) => (o === 'desc' ? 'asc' : 'desc'))}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowUpDown className="h-4 w-4 text-indigo-700" />
          Sort by Date ({sortOrder === 'desc' ? 'Newest First' : 'Oldest First'})
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            {items.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-500">
                No collection requests found.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Request #</th>
                    <th className="px-4 py-3">Categories</th>
                    <th className="px-4 py-3">Preferred Date</th>
                    <th className="px-4 py-3">Est. / Final Fee</th>
                    <th className="px-4 py-3">Request Status</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((req) => (
                    <tr key={req._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {req.requestNumber}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {req.items.map((i) => i.categoryName).join(', ')}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {formatDate(req.preferredPickupDate)}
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
                        <div className="inline-flex items-center gap-1.5">
                          {req.status === 'AWAITING_PAYMENT' &&
                            req.paymentStatus !== 'PAID' && (
                              <Link
                                href={`/dashboard/requests/${req._id}`}
                                className="inline-flex items-center gap-1 rounded-lg bg-indigo-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800"
                              >
                                <CreditCard className="h-3.5 w-3.5" />
                                Pay
                              </Link>
                            )}
                          <Link
                            href={`/dashboard/requests/${req._id}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Link>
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
    </div>
  );
}
