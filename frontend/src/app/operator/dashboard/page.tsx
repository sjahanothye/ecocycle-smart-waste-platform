'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ClipboardList,
  BellRing,
  CalendarCheck,
  PackageCheck,
  CheckCircle2,
  Scale,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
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
import { CardsGridSkeleton, Skeleton } from '@/components/ui/Skeleton';

interface OperatorOverviewData {
  summary: {
    totalAssigned: number;
    newAssigned: number;
    scheduledPickups: number;
    collectedRequests: number;
    completedRequests: number;
    totalCollectedWeightKg: number;
    totalRecycledWeightKg: number;
  };
  charts: {
    collectionStats: Array<{
      month: string;
      assignedCount: number;
      completedCount: number;
    }>;
    categoryDistribution: Array<{
      category: string;
      totalWeightKg: number;
    }>;
  };
}

const CHART_COLORS = [
  '#15803d',
  '#0d9488',
  '#0284c7',
  '#d97706',
  '#7c3aed',
  '#dc2626',
];

export default function OperatorDashboardPage() {
  const [data, setData] = useState<OperatorOverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ success: boolean; data: OperatorOverviewData }>(
      '/api/operator/overview'
    )
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <CardsGridSkeleton count={6} />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      </div>
    );
  }

  const s = data?.summary;
  const cards = [
    {
      label: 'Total Assigned Requests',
      value: s?.totalAssigned ?? 0,
      icon: ClipboardList,
      color: 'bg-slate-100 text-slate-700',
    },
    {
      label: 'New Assigned Requests',
      value: s?.newAssigned ?? 0,
      icon: BellRing,
      color: 'bg-blue-100 text-blue-700',
    },
    {
      label: 'Scheduled Pickups',
      value: s?.scheduledPickups ?? 0,
      icon: CalendarCheck,
      color: 'bg-indigo-100 text-indigo-700',
    },
    {
      label: 'Collected Requests',
      value: s?.collectedRequests ?? 0,
      icon: PackageCheck,
      color: 'bg-cyan-100 text-cyan-700',
    },
    {
      label: 'Completed Requests',
      value: s?.completedRequests ?? 0,
      icon: CheckCircle2,
      color: 'bg-emerald-100 text-emerald-700',
    },
    {
      label: 'Total Collected Waste',
      value: `${s?.totalCollectedWeightKg ?? 0} kg`,
      icon: Scale,
      color: 'bg-teal-100 text-teal-700',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Operator Overview
          </h2>
          <p className="text-sm text-slate-500">
            Your assigned pickups, collected weight, and recycling progress
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/operator/requests"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            Assigned Requests <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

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

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-base font-bold text-slate-900">
            Monthly Collection Statistics
          </h3>
          <p className="text-xs text-slate-500">
            Assigned vs completed requests per month
          </p>
          <div className="mt-4 h-72 w-full">
            {data?.charts.collectionStats?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.charts.collectionStats}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="assignedCount"
                    name="Assigned"
                    fill="#0284c7"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="completedCount"
                    name="Completed"
                    fill="#15803d"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No monthly collection data yet.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-base font-bold text-slate-900">
            Waste Category Distribution (kg)
          </h3>
          <p className="text-xs text-slate-500">
            Actual collected weight across waste streams
          </p>
          <div className="mt-4 h-72 w-full">
            {data?.charts.categoryDistribution?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.charts.categoryDistribution}
                    dataKey="totalWeightKg"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label
                  >
                    {data.charts.categoryDistribution.map((_, idx) => (
                      <Cell
                        key={idx}
                        fill={CHART_COLORS[idx % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No collected weight recorded yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
