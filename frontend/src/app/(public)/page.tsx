'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Leaf,
  MapPin,
  Recycle,
  ShieldCheck,
  Sparkles,
  Truck,
  ChevronDown,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { ServiceArea, WasteCategory } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { Skeleton } from '@/components/ui/Skeleton';
import { Modal } from '@/components/ui/Modal';

interface PublicStats {
  activeCategories: number;
  activeAreas: number;
  totalCollectedKg: number;
  totalRecycledKg: number;
  completedRequests: number;
}

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Submit Collection Request',
    desc: 'Select waste categories, enter estimated weights, choose your active service area, and pick a preferred date.',
    icon: ClipboardList,
  },
  {
    step: '02',
    title: 'Admin Approves Request',
    desc: 'Our operations admin reviews your request and assigns a verified field operator in your area.',
    icon: ShieldCheck,
  },
  {
    step: '03',
    title: 'Operator Collects Waste',
    desc: 'Your assigned operator confirms the pickup slot, collects the waste, and weighs each category accurately.',
    icon: Truck,
  },
  {
    step: '04',
    title: 'Pay Collection Fee',
    desc: 'Review the backend-calculated final fee based on actual weight and pay securely online via Stripe.',
    icon: CreditCard,
  },
  {
    step: '05',
    title: 'Sorted & Recycled',
    desc: 'Waste is sorted into recyclable and non-recyclable streams at partner centers, with full transparency.',
    icon: Recycle,
  },
];

const FAQS = [
  {
    q: 'How is the final collection fee calculated?',
    a: 'When you submit a request, an estimated fee is shown using current Admin-defined per-kg prices. After pickup, the Operator records the actual collected weight and our backend computes Final Fee = Sum of (Actual Weight x Saved Unit Price).',
  },
  {
    q: 'Can I cancel my waste pickup request?',
    a: 'Yes. Customers can cancel any request while its status is REQUESTED, APPROVED, or SCHEDULED. Once waste collection starts, direct cancellation is disabled.',
  },
  {
    q: 'How do I know my waste was actually recycled?',
    a: 'After payment, the Operator records recyclable vs non-recyclable quantities and the destination recycling center for every category, visible in your Request Details page.',
  },
  {
    q: 'Do you support both households and businesses?',
    a: 'Yes! Both households and commercial organizations can register as Customers and schedule multi-category pickups in any active service area.',
  },
];

export default function HomePage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [areas, setAreas] = useState<ServiceArea[]>([]);
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] =
    useState<WasteCategory | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    Promise.all([
      apiFetch<{ success: boolean; data: WasteCategory[] }>(
        '/api/public/categories',
        { authRequired: false }
      ),
      apiFetch<{ success: boolean; data: ServiceArea[] }>('/api/public/areas', {
        authRequired: false,
      }),
      apiFetch<{ success: boolean; data: PublicStats }>('/api/public/stats', {
        authRequired: false,
      }),
    ])
      .then(([catRes, areaRes, statsRes]) => {
        setCategories(catRes.data);
        setAreas(areaRes.data);
        setStats(statsRes.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const pickupHref =
    user?.role === 'customer'
      ? '/dashboard/request-pickup'
      : user
        ? '/services'
        : '/login';

  return (
    <div className="overflow-x-hidden">
      {/* SECTION 1: HERO */}
      <section className="relative bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-6"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-semibold text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" />
              Smart Waste Collection & Recycling Platform
            </span>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Turn Everyday Waste Into{' '}
              <span className="text-emerald-300">Measurable Impact</span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-emerald-100/90 sm:text-lg">
              Request doorstep waste pickups in minutes, get accurate per-kg
              weighing by verified operators, pay transparently, and track how
              much of your waste gets recycled.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href={pickupHref}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-emerald-400"
              >
                Request Waste Pickup
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/services"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                Explore Services
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-4 border-t border-white/15 pt-6">
              <div>
                <p className="text-2xl font-extrabold text-emerald-300">
                  {stats?.activeCategories ?? categories.length}
                </p>
                <p className="text-xs text-emerald-100/80">Active Categories</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-emerald-300">
                  {stats?.activeAreas ?? areas.length}
                </p>
                <p className="text-xs text-emerald-100/80">Service Areas</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-emerald-300">
                  {stats?.totalRecycledKg ?? 0} kg
                </p>
                <p className="text-xs text-emerald-100/80">Waste Recycled</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="relative"
          >
            <div className="overflow-hidden rounded-3xl border border-white/15 bg-white/5 p-2 shadow-2xl">
              <img
                src="https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=1200&q=80"
                alt="Smart waste sorting and recycling banner"
                className="h-[340px] w-full rounded-2xl object-cover sm:h-[420px]"
              />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:absolute sm:-bottom-5 sm:left-6 sm:right-6 sm:mt-0">
              <div className="rounded-2xl border border-emerald-100 bg-white p-4 text-slate-900 shadow-xl">
                <p className="text-xs font-medium text-slate-500">
                  Transparent Pricing
                </p>
                <p className="mt-0.5 text-sm font-bold text-emerald-800">
                  Exact Actual-Weight Billing
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-100 bg-white p-4 text-slate-900 shadow-xl">
                <p className="text-xs font-medium text-slate-500">
                  AI Recycling Guide
                </p>
                <p className="mt-0.5 text-sm font-bold text-emerald-800">
                  Powered by Gemini AI
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 2: DYNAMIC WASTE CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
              What We Collect
            </p>
            <h2 className="mt-1 text-3xl font-extrabold text-slate-900">
              Active Waste Categories
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              All categories and per-kilogram rates below are dynamically loaded
              from our operations database.
            </p>
          </div>
          <Link
            href="/waste-categories"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline"
          >
            View All Categories <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl border border-slate-200 bg-white p-4"
              >
                <Skeleton className="h-44 w-full rounded-xl" />
                <Skeleton className="mt-4 h-5 w-40" />
                <Skeleton className="mt-2 h-12 w-full" />
              </div>
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No active waste categories found yet. Run the database seed or add
            categories from the Admin Dashboard.
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <div
                key={cat._id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-emerald-800 shadow-xs">
                    {formatCurrency(cat.pricePerKg)} / kg
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-lg font-bold text-slate-900">
                    {cat.name}
                  </h3>
                  <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-600">
                    {cat.description}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className="text-sm font-semibold text-emerald-700 hover:underline"
                    >
                      Learn More
                    </button>
                    <Link
                      href={pickupHref}
                      className="rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
                    >
                      Request Pickup
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 3: WHY CHOOSE US */}
      <section className="border-y border-emerald-100 bg-emerald-50/50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
              Platform Benefits
            </p>
            <h2 className="mt-1 text-3xl font-extrabold text-slate-900">
              Why Choose EcoCycle?
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">
              Built for reliability, transparent weighing, and measurable
              environmental responsibility.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: 'Verified Field Operators',
                desc: 'Every pickup is approved by Admin and handled by trained, verified collection operators.',
                icon: ShieldCheck,
              },
              {
                title: 'Fair Actual-Weight Fees',
                desc: 'Pay strictly for what gets collected—calculated automatically from actual weighed kg.',
                icon: CreditCard,
              },
              {
                title: 'End-to-End Traceability',
                desc: 'Track status timelines from request submission to recycling center processing.',
                icon: Recycle,
              },
              {
                title: 'Smart AI Guidance',
                desc: 'Instant Gemini-powered waste sorting advice and category suggestions 24/7.',
                icon: Sparkles,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4: HOW IT WORKS (5 STEPS) */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            Simple 5-Step Process
          </p>
          <h2 className="mt-1 text-3xl font-extrabold text-slate-900">
            How It Works
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">
            From submitting a pickup request to verified recycling at partner
            centers.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-5">
          {HOW_IT_WORKS_STEPS.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.step}
                className="relative flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-emerald-700">
                    STEP {s.step}
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">
                  {s.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {s.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 5: RECYCLING AWARENESS */}
      <section className="bg-slate-950 py-20 text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="overflow-hidden rounded-3xl border border-slate-800">
            <img
              src="https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=1000&q=80"
              alt="Recycling and environmental awareness"
              className="h-80 w-full object-cover sm:h-96"
            />
          </div>
          <div className="space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Leaf className="h-3.5 w-3.5" />
              Recycling Awareness
            </span>
            <h2 className="text-3xl font-extrabold leading-tight">
              Sorting Waste Today Protects Tomorrow&apos;s Ecosystems
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              Unsegregated waste contaminates recoverable paper, plastics, and
              metals, sending reusable materials straight to landfills. Simple
              household sorting dramatically increases recycling yield and
              reduces methane emissions.
            </p>
            <ul className="space-y-3 text-sm text-slate-200">
              {[
                'Rinse plastic bottles and containers to prevent organic contamination.',
                'Keep cardboard and paper dry for high-grade pulp recovery.',
                'Separate e-waste and batteries so toxic heavy metals never enter soil.',
              ].map((tip) => (
                <li key={tip} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* SECTION 6A (ADDITIONAL SECTION 1): ACTIVE COVERAGE AREAS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-emerald-100 bg-white p-8 shadow-sm sm:p-10">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                Service Coverage
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Active Waste Collection Zones
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Currently operating across the following Admin-verified areas.
              </p>
            </div>
            <Link
              href={pickupHref}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
            >
              Schedule Pickup
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {areas.map((area) => (
              <div
                key={area._id}
                className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <MapPin className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {area.name}, {area.city}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    {area.description || 'Active pickup & recycling coverage'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6B (ADDITIONAL SECTION 2): FAQ & FINAL CTA */}
      <section className="mx-auto max-w-4xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            Common Questions
          </p>
          <h2 className="mt-1 text-3xl font-extrabold text-slate-900">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="mt-8 space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-slate-900"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100 px-5 py-3.5 text-sm leading-relaxed text-slate-600">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Category Details Modal */}
      <Modal
        open={Boolean(selectedCategory)}
        onClose={() => setSelectedCategory(null)}
        title={selectedCategory?.name || ''}
        description={
          selectedCategory
            ? `Collection rate: ${formatCurrency(selectedCategory.pricePerKg)} per kg`
            : ''
        }
      >
        {selectedCategory && (
          <div className="space-y-4">
            <img
              src={selectedCategory.image}
              alt={selectedCategory.name}
              className="h-52 w-full rounded-xl object-cover"
            />
            <p className="text-sm leading-relaxed text-slate-600">
              {selectedCategory.description}
            </p>
            {selectedCategory.acceptedItems?.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Examples of Accepted Waste
                </h4>
                <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {selectedCategory.acceptedItems.map((ex) => (
                    <li
                      key={ex}
                      className="flex items-center gap-2 text-xs text-slate-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      {ex}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Close
              </button>
              <Link
                href={pickupHref}
                className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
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
