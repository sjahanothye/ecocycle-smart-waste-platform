'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  Leaf,
  MapPin,
  Recycle,
  ShieldCheck,
  Sparkles,
  Star,
  Trees,
  Truck,
  Wind,
  XCircle,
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

const TESTIMONIALS = [
  {
    name: 'Farhana Yasmin',
    role: 'Household Member • Dhanmondi',
    quote:
      'Booking a pickup took less than two minutes. The operator weighed our plastics and cardboard right in front of us and the invoice matched to the exact Taka.',
  },
  {
    name: 'Mahmudul Hasan',
    role: 'Operations Lead • Gulshan Tech Office',
    quote:
      'Our office generates heaps of e-waste and packaging boxes every month. EcoCycle gave us full visibility on how many kilograms were actually recycled.',
  },
  {
    name: 'Tasnim Chowdhury',
    role: 'Apartment Committee • Uttara',
    quote:
      'The AI assistant immediately helped our residents understand how to separate glass and organic waste before pickup day.',
  },
];

const PARTNERS = [
  'Dhaka Green Society',
  'CleanTech Hub BD',
  'Metro Housing Co-op',
  'EcoHub Industrial',
  'Urban Circular Alliance',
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

  // Interactive Waste Fee Estimator state
  const [calcCatId, setCalcCatId] = useState<string>('');
  const [calcWeight, setCalcWeight] = useState<number>(10);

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
        if (catRes.data.length > 0) {
          setCalcCatId(catRes.data[0]._id);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const getPickupHref = (categoryId?: string, areaId?: string) => {
    if (user?.role === 'customer') {
      const params = new URLSearchParams();
      if (categoryId) params.set('category', categoryId);
      if (areaId) params.set('area', areaId);
      const q = params.toString();
      return `/dashboard/request-pickup${q ? `?${q}` : ''}`;
    }
    return user ? '/services' : '/login';
  };

  const pickupHref = getPickupHref();

  const activeCalcCat = useMemo(
    () => categories.find((c) => c._id === calcCatId) || categories[0],
    [categories, calcCatId]
  );

  const estimatedCalcFee = useMemo(() => {
    if (!activeCalcCat) return 0;
    return Math.max(0, calcWeight) * activeCalcCat.pricePerKg;
  }, [activeCalcCat, calcWeight]);

  const estimatedCo2Saved = useMemo(
    () => Number((Math.max(0, calcWeight) * 1.8).toFixed(1)),
    [calcWeight]
  );

  const liveRecycledKg = stats?.totalRecycledKg ?? 0;
  const liveCo2SavedKg = Number((liveRecycledKg * 1.8).toFixed(1));
  const liveTreesSaved = Math.max(0, Math.round(liveRecycledKg * 0.017));

  return (
    <div className="overflow-x-hidden">
      {/* SECTION 1: HERO */}
      <section className="relative bg-gradient-to-br from-slate-950 via-indigo-950 to-cyan-950 text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-6"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/15 px-3.5 py-1.5 text-xs font-semibold text-cyan-200">
              <Sparkles className="h-3.5 w-3.5" />
              Smart Waste Collection & Recycling Platform
            </span>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Turn Everyday Waste Into{' '}
              <span className="text-cyan-300">Measurable Impact</span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-indigo-100/90 sm:text-lg">
              Request doorstep waste pickups in minutes, get accurate per-kg
              weighing by verified operators, pay transparently in ৳, and track
              how much of your waste gets recycled.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href={pickupHref}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-cyan-300"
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
                <p className="text-2xl font-extrabold text-cyan-300">
                  {stats?.activeCategories ?? categories.length}
                </p>
                <p className="text-xs text-indigo-100/80">Active Categories</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-cyan-300">
                  {stats?.activeAreas ?? areas.length}
                </p>
                <p className="text-xs text-indigo-100/80">Service Areas</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-cyan-300">
                  {liveRecycledKg} kg
                </p>
                <p className="text-xs text-indigo-100/80">Waste Recycled</p>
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
          </motion.div>
        </div>
      </section>

      {/* LIVE ENVIRONMENTAL IMPACT BAR */}
      <section className="border-b border-indigo-100 bg-white py-8">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-700 text-white">
              <Recycle className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Landfill Diverted
              </p>
              <p className="text-2xl font-extrabold text-slate-900">
                {stats?.totalCollectedKg ?? 0} kg
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cyan-600 text-white">
              <Wind className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Estimated CO₂ Saved
              </p>
              <p className="text-2xl font-extrabold text-slate-900">
                {liveCo2SavedKg} kg
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Trees className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Equivalent Trees Saved
              </p>
              <p className="text-2xl font-extrabold text-slate-900">
                {liveTreesSaved}+ Trees
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: DYNAMIC WASTE CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-700">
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
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:underline"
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
            {categories.map((cat, idx) => (
              <motion.div
                key={cat._id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-indigo-300 hover:shadow-lg"
              >
                <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="h-full w-full object-cover transition duration-300 hover:scale-105"
                  />
                  <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-indigo-800 shadow-xs">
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
                      className="text-sm font-semibold text-indigo-700 hover:underline"
                    >
                      Learn More
                    </button>
                    <Link
                      href={getPickupHref(cat._id)}
                      className="rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-700 hover:text-white"
                    >
                      Request Pickup
                    </Link>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* INTERACTIVE WASTE FEE ESTIMATOR WIDGET */}
      {categories.length > 0 && (
        <section className="border-y border-indigo-100 bg-indigo-50/50 py-16">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4 }}
              className="rounded-3xl border border-indigo-200 bg-white p-6 shadow-md sm:p-8"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-700 text-white">
                    <Calculator className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900">
                      Instant Pickup Fee Estimator
                    </h2>
                    <p className="text-xs text-slate-500">
                      Select a category and weight to estimate your cost and CO₂
                      savings
                    </p>
                  </div>
                </div>
                <span className="inline-flex w-fit items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
                  Live Database Rates
                </span>
              </div>

              <div className="mt-6 grid grid-cols-1 items-center gap-6 md:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Waste Category
                  </label>
                  <select
                    value={calcCatId}
                    onChange={(e) => setCalcCatId(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 focus:border-indigo-600 focus:outline-none"
                  >
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name} ({formatCurrency(cat.pricePerKg)}/kg)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Estimated Weight (kg)
                  </label>
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      max="1000"
                      value={calcWeight}
                      onChange={(e) =>
                        setCalcWeight(Math.max(0, Number(e.target.value)))
                      }
                      className="w-24 rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-900 focus:border-indigo-600 focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {[5, 10, 25].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setCalcWeight(preset)}
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                            calcWeight === preset
                              ? 'bg-indigo-700 text-white'
                              : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-indigo-50'
                          }`}
                        >
                          {preset} kg
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 sm:flex-row sm:items-center md:flex-col md:items-start">
                  <div>
                    <p className="text-xs font-semibold text-indigo-800">
                      Estimated Collection Fee
                    </p>
                    <p className="mt-0.5 text-2xl font-extrabold text-indigo-950">
                      {formatCurrency(estimatedCalcFee)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      Saves ~{estimatedCo2Saved} kg CO₂ emissions
                    </p>
                  </div>
                  <Link
                    href={getPickupHref(activeCalcCat?._id)}
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-800"
                  >
                    Book This Pickup <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        </section>
      )}

      {/* SECTION 3: WHY CHOOSE US */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-700">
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
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: idx * 0.06 }}
                  className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-xs transition hover:border-indigo-300 hover:shadow-md"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.desc}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4: HOW IT WORKS (5 STEPS) */}
      <section className="border-y border-slate-200 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-700">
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
            {HOW_IT_WORKS_STEPS.map((s, idx) => {
              const Icon = s.icon;
              return (
                <motion.div
                  key={s.step}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: idx * 0.06 }}
                  className="relative flex flex-col rounded-2xl border border-slate-200 bg-slate-50/70 p-5 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-indigo-700">
                      STEP {s.step}
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">
                    {s.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {s.desc}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 5: RECYCLING AWARENESS + DO'S & DON'TS */}
      <section className="bg-slate-950 py-20 text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="overflow-hidden rounded-3xl border border-slate-800">
            <img
              src="https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=1000&q=80"
              alt="Recycling and environmental awareness"
              className="h-80 w-full object-cover sm:h-[420px]"
            />
          </div>
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-300">
              <Leaf className="h-3.5 w-3.5" />
              Recycling Awareness
            </span>
            <h2 className="text-3xl font-extrabold leading-tight">
              Sorting Waste Today Protects Tomorrow&apos;s Ecosystems
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              Unsegregated waste contaminates recoverable paper, plastics, and
              metals, sending reusable materials straight to landfills. Simple
              household sorting dramatically increases recycling yield.
            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/40 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Do&apos;s (Best Practice)
                </p>
                <ul className="mt-2.5 space-y-2 text-xs text-slate-200">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    Rinse bottles & keep cardboard dry.
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    Separate e-waste & cables from food waste.
                  </li>
                </ul>
              </div>
              <div className="rounded-2xl border border-red-500/30 bg-red-950/30 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-red-300">
                  Don&apos;ts (Avoid)
                </p>
                <ul className="mt-2.5 space-y-2 text-xs text-slate-200">
                  <li className="flex items-start gap-2">
                    <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
                    Don&apos;t mix wet kitchen scraps with paper.
                  </li>
                  <li className="flex items-start gap-2">
                    <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
                    Don&apos;t crush glass jars inside plastic bags.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6A (ADDITIONAL SECTION 1): ACTIVE COVERAGE AREAS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-indigo-100 bg-white p-8 shadow-sm sm:p-10">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-indigo-700">
                Service Coverage
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Active Waste Collection Zones
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Currently operating across the following Admin-verified areas
                with flexible pickup slots.
              </p>
            </div>
            <Link
              href={pickupHref}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800"
            >
              Schedule Pickup
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {areas.map((area) => (
              <div
                key={area._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/60 p-4 transition hover:border-indigo-300"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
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
                <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-3 text-[11px]">
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Clock className="h-3 w-3 text-indigo-600" />
                    8 AM – 8 PM Slots
                  </span>
                  <Link
                    href={getPickupHref(undefined, area._id)}
                    className="font-semibold text-indigo-700 hover:underline"
                  >
                    Book Here →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS & COMMUNITY PARTNERS */}
      <section className="border-y border-indigo-100 bg-indigo-50/50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-700">
              Trusted by Residents & Businesses
            </p>
            <h2 className="mt-1 text-3xl font-extrabold text-slate-900">
              What Our Community Says
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="flex flex-col justify-between rounded-2xl border border-indigo-100 bg-white p-6 shadow-xs"
              >
                <div>
                  <div className="flex items-center gap-1 text-amber-400">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>
                <div className="mt-5 border-t border-slate-100 pt-3">
                  <p className="text-sm font-bold text-slate-900">{t.name}</p>
                  <p className="text-xs text-indigo-700">{t.role}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-center gap-3">
            {PARTNERS.map((partner) => (
              <span
                key={partner}
                className="rounded-full border border-indigo-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-600 shadow-2xs"
              >
                {partner}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6B (ADDITIONAL SECTION 2): FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-700">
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
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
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
                href={getPickupHref(selectedCategory._id)}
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
