'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Recycle, Truck } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { WasteCategory } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { Skeleton } from '@/components/ui/Skeleton';

export default function ServicesPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ success: boolean; data: WasteCategory[] }>(
      '/api/public/categories',
      { authRequired: false }
    )
      .then((res) => setCategories(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const pickupHref =
    user?.role === 'customer' ? '/dashboard/request-pickup' : '/login';

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-indigo-100 px-3.5 py-1 text-xs font-semibold text-indigo-800">
            <Truck className="h-3.5 w-3.5" />
            Our Collection Services
          </span>
          <h1 className="mt-3 text-3xl font-extrabold text-slate-900 sm:text-4xl">
            Smart Waste Collection Services
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Our collection services are powered directly by the active waste
            categories managed by our Admin team. Select one or multiple streams
            in a single pickup request.
          </p>
        </div>
        <Link
          href={pickupHref}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"
        >
          Request Pickup
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {loading ? (
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <Skeleton className="h-44 w-full rounded-xl" />
              <Skeleton className="mt-4 h-6 w-48" />
              <Skeleton className="mt-2 h-16 w-full" />
            </div>
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          No active collection services available at the moment.
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <div
              key={cat._id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md"
            >
              <div className="relative h-48 bg-slate-100">
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-indigo-700 px-3 py-1 text-xs font-semibold text-white">
                  <Recycle className="h-3.5 w-3.5" />
                  {formatCurrency(cat.pricePerKg)}/kg
                </div>
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h2 className="text-lg font-bold text-slate-900">
                  {cat.name} Collection
                </h2>
                <p className="mt-2 text-sm text-slate-600">{cat.description}</p>
                {cat.acceptedItems?.length > 0 && (
                  <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-3">
                    {cat.acceptedItems.slice(0, 3).map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-2 text-xs text-slate-600"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                        {item}
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-6 pt-2">
                  <Link
                    href={
                      user?.role === 'customer'
                        ? `/dashboard/request-pickup?category=${cat._id}`
                        : pickupHref
                    }
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-800 transition hover:bg-indigo-700 hover:text-white"
                  >
                    Request Pickup
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
