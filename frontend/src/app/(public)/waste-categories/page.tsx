'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Info, Search } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { WasteCategory } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { Skeleton } from '@/components/ui/Skeleton';
import { Modal } from '@/components/ui/Modal';

export default function WasteCategoriesPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<WasteCategory | null>(
    null
  );

  useEffect(() => {
    apiFetch<{ success: boolean; data: WasteCategory[] }>(
      '/api/public/categories',
      { authRequired: false }
    )
      .then((res) => setCategories(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = categories.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase()) ||
      c.acceptedItems?.some((i) =>
        i.toLowerCase().includes(search.toLowerCase())
      )
  );

  const pickupHref =
    user?.role === 'customer' ? '/dashboard/request-pickup' : '/login';

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-700">
            Accepted Materials & Rates
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900 sm:text-4xl">
            Waste Categories
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Browse all active waste categories, accepted examples, and live
            per-kilogram collection rates.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search categories or items..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-800 focus:border-indigo-600 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <Skeleton className="h-44 w-full rounded-xl" />
              <Skeleton className="mt-4 h-6 w-40" />
              <Skeleton className="mt-2 h-20 w-full" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          No waste categories match your search.
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((cat) => (
            <div
              key={cat._id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
            >
              <div className="relative h-48 bg-slate-100">
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="h-full w-full object-cover"
                />
                <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-indigo-800 shadow-xs">
                  {formatCurrency(cat.pricePerKg)} / kg
                </span>
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h2 className="text-lg font-bold text-slate-900">{cat.name}</h2>
                <p className="mt-2 text-sm text-slate-600">{cat.description}</p>

                <div className="mt-4 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Examples of Accepted Waste
                  </p>
                  <ul className="mt-2 space-y-1">
                    {(cat.acceptedItems?.length
                      ? cat.acceptedItems
                      : ['Clean & sorted items in this category']
                    ).map((ex) => (
                      <li
                        key={ex}
                        className="flex items-center gap-2 text-xs text-slate-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                        {ex}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 flex items-center gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <Info className="h-3.5 w-3.5" />
                    Details
                  </button>
                  <Link
                    href={
                      user?.role === 'customer'
                        ? `/dashboard/request-pickup?category=${cat._id}`
                        : pickupHref
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-800"
                  >
                    Request Pickup
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(activeCategory)}
        onClose={() => setActiveCategory(null)}
        title={activeCategory?.name || ''}
        description={
          activeCategory
            ? `Collection price: ${formatCurrency(activeCategory.pricePerKg)} per kilogram`
            : ''
        }
      >
        {activeCategory && (
          <div className="space-y-4">
            <img
              src={activeCategory.image}
              alt={activeCategory.name}
              className="h-52 w-full rounded-xl object-cover"
            />
            <p className="text-sm text-slate-600">
              {activeCategory.description}
            </p>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Accepted Items
              </h4>
              <ul className="mt-2 space-y-1.5">
                {activeCategory.acceptedItems?.map((ex) => (
                  <li
                    key={ex}
                    className="flex items-center gap-2 text-sm text-slate-700"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600" />
                    {ex}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveCategory(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Close
              </button>
              <Link
                href={
                  user?.role === 'customer'
                    ? `/dashboard/request-pickup?category=${activeCategory._id}`
                    : pickupHref
                }
                className="rounded-xl bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800"
              >
                Request Pickup
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
