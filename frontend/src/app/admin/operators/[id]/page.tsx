'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { AppUser, CollectionRequest } from '@/lib/types';
import { formatDate } from '@/lib/utils';
import { RequestStatusBadge } from '@/components/ui/StatusBadge';
import { Skeleton } from '@/components/ui/Skeleton';

export default function AdminOperatorDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [operator, setOperator] = useState<AppUser | null>(null);
  const [requests, setRequests] = useState<CollectionRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{
      success: boolean;
      data: { operator: AppUser; assignedRequests: CollectionRequest[] };
    }>(`/api/admin/operators/${id}`)
      .then((res) => {
        setOperator(res.data.operator);
        setRequests(res.data.assignedRequests);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Skeleton className="h-64 w-full" />;

  if (!operator) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        Operator not found.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/operators"
          className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h2 className="text-xl font-bold text-slate-900">{operator.name}</h2>
          <p className="text-xs text-slate-500">
            {operator.email} • {operator.phone || 'No phone'}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-bold text-slate-900">
            Assigned Collection Requests ({requests.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          {requests.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              No requests assigned to this operator yet.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Request #</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Area</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((r) => (
                  <tr key={r._id}>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {r.requestNumber}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {r.customerInfo.name}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {r.cityOrArea}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {formatDate(r.preferredPickupDate)}
                    </td>
                    <td className="px-4 py-3">
                      <RequestStatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/requests/${r._id}`}
                        className="text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
