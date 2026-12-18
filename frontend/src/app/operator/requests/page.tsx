'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, ArrowUpDown, Eye } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { CollectionRequest, PaginationMeta } from '@/lib/types';
import { formatDate } from '@/lib/utils';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { RequestStatusBadge } from '@/components/ui/StatusBadge';
import { Pagination } from '@/components/ui/Pagination';

const OPERATOR_STATUS_FILTERS = [
  'ALL',
  'APPROVED',
  'SCHEDULED',
  'COLLECTED',
  'AWAITING_PAYMENT',
  'PAID',
  'COMPLETED',
];

export default function OperatorRequestsPage() {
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

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
        sortBy: 'preferredPickupDate',
        sortOrder,
      });
      if (search.trim()) params.set('search', search.trim());
      if (status !== 'ALL') params.set('status', status);

      const res = await apiFetch<{
        success: boolean;
        data: { items: CollectionRequest[]; pagination: PaginationMeta };
      }>(`/api/operator/requests?${params.toString()}`);

      setItems(res.data.items);
      setPagination(res.data.pagination);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  }, [page, search, status, sortOrder]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          My Assigned Requests
        </h2>
        <p className="text-sm text-slate-500">
          Confirm pickup schedules and record collected waste weights
        </p>
      </div>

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
            placeholder="Search request #, customer, or area..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none"
          />
        </div>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none"
        >
          {OPERATOR_STATUS_FILTERS.map((s) => (
            <option key={s} value={s}>
              {s === 'ALL' ? 'All Assigned Statuses' : s.replace(/_/g, ' ')}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setSortOrder((o) => (o === 'desc' ? 'asc' : 'desc'))}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowUpDown className="h-4 w-4 text-emerald-700" />
          Pickup Date ({sortOrder === 'desc' ? 'Latest' : 'Earliest'})
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            {items.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-500">
                No assigned collection requests found.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Request #</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Pickup Address</th>
                    <th className="px-4 py-3">Preferred Date</th>
                    <th className="px-4 py-3">Categories & Est. Wt</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((req) => {
                    const estWeight = req.items.reduce(
                      (s, i) => s + i.estimatedWeightKg,
                      0
                    );
                    return (
                      <tr key={req._id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-bold text-slate-900">
                          {req.requestNumber}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-900">
                            {req.customerInfo.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {req.customerInfo.phone || req.customerInfo.email}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          <p className="max-w-[200px] truncate">
                            {req.pickupAddress}
                          </p>
                          <p className="text-slate-400">{req.cityOrArea}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {formatDate(req.preferredPickupDate)}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">
                          <p>{req.items.map((i) => i.categoryName).join(', ')}</p>
                          <p className="font-semibold text-emerald-700">
                            {estWeight.toFixed(1)} kg est.
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <RequestStatusBadge status={req.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            href={`/operator/requests/${req._id}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Manage
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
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
