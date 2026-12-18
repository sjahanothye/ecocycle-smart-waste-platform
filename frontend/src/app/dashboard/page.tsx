'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ClipboardList,
  Clock,
  CalendarCheck,
  CheckCircle2,
  Scale,
  DollarSign,
  PlusCircle,
  ArrowRight,
  Recycle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { apiFetch } from '@/lib/api';
import type { CollectionRequest } from '@/lib/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import { CardsGridSkeleton, TableSkeleton } from '@/components/ui/Skeleton';
import {
  PaymentStatusBadge,
  RequestStatusBadge,
} from '@/components/ui/StatusBadge';

interface CustomerOverviewData {
  summary: {
    totalRequests: number;
    pendingRequests: number;
    scheduledPickups: number;
    completedCollections: number;
    totalWasteCollectedKg: number;
    totalAmountPaid: number;
  };
  statusOverview: Array<{ status: string; count: number }>;
  recentRequests: CollectionRequest[];
}

export default function CustomerOverviewPage() {
  const [data, setData] = useState<CustomerOverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ success: boolean; data: CustomerOverviewData }>(
      '/api/customer/overview'
    )
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <CardsGridSkeleton count={6} />
        <TableSkeleton rows={4} />
      </div>
    );
  }

  const s = data?.summary;
  const cards = [
    {
      label: 'Total Requests',
      value: s?.totalRequests ?? 0,
      icon: ClipboardList,
      color: 'bg-slate-100 text-slate-700',
    },
    {
      label: 'Pending Requests',
      value: s?.pendingRequests ?? 0,
      icon: Clock,
      color: 'bg-amber-100 text-amber-700',
    },
    {
      label: 'Scheduled Pickups',
      value: s?.scheduledPickups ?? 0,
      icon: CalendarCheck,
      color: 'bg-indigo-100 text-indigo-700',
    },
    {
      label: 'Completed Collections',
      value: s?.completedCollections ?? 0,
      icon: CheckCircle2,
      color: 'bg-indigo-100 text-indigo-700',
    },
    {
      label: 'Total Waste Collected',
      value: `${s?.totalWasteCollectedKg ?? 0} kg`,
      icon: Scale,
      color: 'bg-teal-100 text-teal-700',
    },
    {
      label: 'Total Amount Paid',
      value: formatCurrency(s?.totalAmountPaid ?? 0),
      icon: DollarSign,
      color: 'bg-green-100 text-green-700',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Overview</h2>
          <p className="text-sm text-slate-500">
            Your waste collection activity and environmental contribution
          </p>
        </div>
        <Link
          href="/dashboard/request-pickup"
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"
        >
          <PlusCircle className="h-4 w-4" />
          Request Waste Pickup
        </Link>
      </div>

      {/* 6 Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {card.label}
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                  {card.value}
                </p>
              </div>
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.color}`}
              >
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Status Overview + Recent Requests */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-base font-bold text-slate-900">
            Request Status Overview
          </h3>
          {!data?.statusOverview?.length ? (
            <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-10 text-center">
              <Recycle className="h-8 w-8 text-indigo-400" />
              <p className="mt-2 text-xs text-slate-500">No requests yet.</p>
            </div>
          ) : (
            <>
              <div className="mt-4 h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.statusOverview.map((r) => ({
                      name: r.status.replace(/_/g, ' '),
                      count: r.count,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" fontSize={10} />
                    <YAxis fontSize={11} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 space-y-2">
                {data.statusOverview.map((row) => (
                  <div
                    key={row.status}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2"
                  >
                    <span className="text-xs font-semibold text-slate-700">
                      {row.status.replace(/_/g, ' ')}
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-indigo-700 shadow-2xs">
                      {row.count}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">
              Recent Collection Requests
            </h3>
            <Link
              href="/dashboard/requests"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 overflow-x-auto">
            {!data?.recentRequests?.length ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/40 p-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
                  <PlusCircle className="h-6 w-6" />
                </div>
                <h4 className="mt-3 text-sm font-bold text-slate-900">
                  No collection requests yet
                </h4>
                <p className="mt-1 max-w-sm text-xs text-slate-500">
                  Schedule your first waste pickup in under two minutes and
                  track its recycling impact.
                </p>
                <Link
                  href="/dashboard/request-pickup"
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-800"
                >
                  Request Your First Pickup
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2.5 pr-3">Request #</th>
                    <th className="py-2.5 pr-3">Date</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 pr-3">Payment</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recentRequests.map((req) => (
                    <tr key={req._id}>
                      <td className="py-3 pr-3 font-semibold text-slate-900">
                        {req.requestNumber}
                      </td>
                      <td className="py-3 pr-3 text-xs text-slate-600">
                        {formatDate(req.preferredPickupDate)}
                      </td>
                      <td className="py-3 pr-3">
                        <RequestStatusBadge status={req.status} />
                      </td>
                      <td className="py-3 pr-3">
                        <PaymentStatusBadge status={req.paymentStatus} />
                      </td>
                      <td className="py-3 text-right">
                        <Link
                          href={`/dashboard/requests/${req._id}`}
                          className="text-xs font-semibold text-indigo-700 hover:underline"
                        >
                          Details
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
    </div>
  );
}
