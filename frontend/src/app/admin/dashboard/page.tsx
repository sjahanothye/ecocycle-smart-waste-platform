'use client';

import React, { useEffect, useState } from 'react';
import {
  Users,
  Truck,
  ClipboardList,
  Clock,
  CalendarCheck,
  CheckCircle2,
  Scale,
  Recycle,
  DollarSign,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { apiFetch } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { CardsGridSkeleton, Skeleton } from '@/components/ui/Skeleton';

interface AdminOverviewData {
  summary: {
    totalCustomers: number;
    totalOperators: number;
    totalRequests: number;
    pendingRequests: number;
    scheduledPickups: number;
    completedRequests: number;
    totalWasteCollectedKg: number;
    totalRecycledWasteKg: number;
    totalRevenue: number;
  };
  charts: {
    monthlyRequests: Array<{ month: string; requests: number; completed: number }>;
    monthlyRevenue: Array<{ month: string; revenue: number; transactions: number }>;
    categoryDistribution: Array<{
      category: string;
      estimatedWeightKg: number;
      collectedWeightKg: number;
      recyclableWeightKg: number;
    }>;
    recycledVsNonRecycled: Array<{ name: string; value: number }>;
    statusDistribution: Array<{ status: string; count: number }>;
    areaStats: Array<{
      area: string;
      totalRequests: number;
      completedRequests: number;
      totalCollectedKg: number;
      totalRevenue: number;
    }>;
    recyclingCenterPerformance: Array<{
      centerName: string;
      totalProcessedKg: number;
      recyclableKg: number;
      nonRecyclableKg: number;
      batchesCount: number;
    }>;
  };
}

const COLORS = [
  '#15803d',
  '#0284c7',
  '#d97706',
  '#7c3aed',
  '#0d9488',
  '#dc2626',
  '#475569',
];

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ success: boolean; data: AdminOverviewData }>(
      '/api/admin/overview'
    )
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <CardsGridSkeleton count={8} />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      </div>
    );
  }

  const s = data?.summary;
  const summaryCards = [
    { label: 'Total Customers', value: s?.totalCustomers ?? 0, icon: Users, color: 'bg-blue-100 text-blue-700' },
    { label: 'Total Operators', value: s?.totalOperators ?? 0, icon: Truck, color: 'bg-indigo-100 text-indigo-700' },
    { label: 'Total Collection Requests', value: s?.totalRequests ?? 0, icon: ClipboardList, color: 'bg-slate-100 text-slate-700' },
    { label: 'Pending Requests', value: s?.pendingRequests ?? 0, icon: Clock, color: 'bg-amber-100 text-amber-700' },
    { label: 'Scheduled Pickups', value: s?.scheduledPickups ?? 0, icon: CalendarCheck, color: 'bg-cyan-100 text-cyan-700' },
    { label: 'Completed Requests', value: s?.completedRequests ?? 0, icon: CheckCircle2, color: 'bg-emerald-100 text-emerald-700' },
    { label: 'Total Waste Collected', value: `${s?.totalWasteCollectedKg ?? 0} kg`, icon: Scale, color: 'bg-teal-100 text-teal-700' },
    { label: 'Total Recycled Waste', value: `${s?.totalRecycledWasteKg ?? 0} kg`, icon: Recycle, color: 'bg-green-100 text-green-700' },
    { label: 'Total Revenue', value: formatCurrency(s?.totalRevenue ?? 0), icon: DollarSign, color: 'bg-emerald-100 text-emerald-800' },
  ];

  const c = data?.charts;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Platform Overview & Analytics
        </h2>
        <p className="text-sm text-slate-500">
          Real-time statistics aggregated directly from MongoDB records
        </p>
      </div>

      {/* 9 Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {summaryCards.map((card) => {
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

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-base font-bold text-slate-900">
            Monthly Collection Requests
          </h3>
          <div className="mt-4 h-72 w-full">
            {c?.monthlyRequests?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={c.monthlyRequests}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="requests" name="Total" fill="#0284c7" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="completed" name="Completed" fill="#15803d" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No monthly request data yet.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-base font-bold text-slate-900">
            Monthly Revenue ($)
          </h3>
          <div className="mt-4 h-72 w-full">
            {c?.monthlyRevenue?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={c.monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    name="Revenue ($)"
                    stroke="#15803d"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No verified revenue records yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-base font-bold text-slate-900">
            Waste Category Distribution (kg)
          </h3>
          <div className="mt-4 h-72 w-full">
            {c?.categoryDistribution?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={c.categoryDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="category" fontSize={11} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Bar
                    dataKey="collectedWeightKg"
                    name="Collected (kg)"
                    fill="#0d9488"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No category data yet.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-base font-bold text-slate-900">
            Recycled vs Non-Recycled Waste
          </h3>
          <div className="mt-4 h-72 w-full">
            {c?.recycledVsNonRecycled?.some((x) => x.value > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={c.recycledVsNonRecycled}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    label
                  >
                    <Cell fill="#15803d" />
                    <Cell fill="#94a3b8" />
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No recycling data recorded yet.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-base font-bold text-slate-900">
            Request Status Distribution
          </h3>
          <div className="mt-4 h-72 w-full">
            {c?.statusDistribution?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={c.statusDistribution}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    label
                  >
                    {c.statusDistribution.map((_, idx) => (
                      <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No request statuses yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Area-wise & Recycling Center Performance (Challenge 3) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-100 px-5 py-4">
            <h3 className="text-base font-bold text-slate-900">
              Area-Wise Collection Statistics
            </h3>
          </div>
          <div className="overflow-x-auto">
            {!c?.areaStats?.length ? (
              <p className="p-6 text-sm text-slate-500">
                No area collection data yet.
              </p>
            ) : (
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Area</th>
                    <th className="px-4 py-2.5">Requests</th>
                    <th className="px-4 py-2.5">Collected</th>
                    <th className="px-4 py-2.5 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {c.areaStats.map((row) => (
                    <tr key={row.area}>
                      <td className="px-4 py-2.5 font-semibold text-slate-900">
                        {row.area}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">
                        {row.totalRequests} ({row.completedRequests} done)
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {row.totalCollectedKg} kg
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-emerald-700">
                        {formatCurrency(row.totalRevenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-100 px-5 py-4">
            <h3 className="text-base font-bold text-slate-900">
              Recycling Center Performance
            </h3>
          </div>
          <div className="overflow-x-auto">
            {!c?.recyclingCenterPerformance?.length ? (
              <p className="p-6 text-sm text-slate-500">
                No recycling center batches processed yet.
              </p>
            ) : (
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Recycling Center</th>
                    <th className="px-4 py-2.5">Batches</th>
                    <th className="px-4 py-2.5">Recycled</th>
                    <th className="px-4 py-2.5 text-right">Non-Recycled</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {c.recyclingCenterPerformance.map((row) => (
                    <tr key={row.centerName}>
                      <td className="px-4 py-2.5 font-semibold text-slate-900">
                        {row.centerName}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">
                        {row.batchesCount}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-emerald-700">
                        {row.recyclableKg} kg
                      </td>
                      <td className="px-4 py-2.5 text-right text-slate-600">
                        {row.nonRecyclableKg} kg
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
