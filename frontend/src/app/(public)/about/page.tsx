import React from 'react';
import Link from 'next/link';
import { Leaf, Recycle, Users, ShieldCheck, ArrowRight } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-semibold text-emerald-800">
          <Leaf className="h-3.5 w-3.5" />
          About EcoCycle
        </span>
        <h1 className="mt-4 text-4xl font-extrabold text-slate-900">
          Building Cleaner Cities Through Smart Waste Recovery
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600">
          EcoCycle bridges households, commercial establishments, trained field
          operators, and certified recycling centers on one unified digital
          platform. Our mission is to eliminate improper waste disposal and
          make recycling effortless and verifiable.
        </p>
      </div>

      <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
        {[
          {
            title: 'Customer-First Convenience',
            desc: 'Schedule multi-category pickups in minutes, upload optional photos, track every milestone, and pay online only after actual weighing.',
            icon: Users,
          },
          {
            title: 'Verified Operations',
            desc: 'Admins oversee active service areas and assign trained field operators who weigh collected waste transparently on-site.',
            icon: ShieldCheck,
          },
          {
            title: 'Circular Recycling Tracking',
            desc: 'Every kilogram collected is categorized into recyclable and non-recyclable streams so communities see real environmental impact.',
            icon: Recycle,
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                {card.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {card.desc}
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-14 flex flex-col items-center justify-between gap-6 rounded-3xl bg-emerald-900 p-8 text-white sm:flex-row sm:p-10">
        <div>
          <h3 className="text-2xl font-bold">Ready to recycle responsibly?</h3>
          <p className="mt-1 text-sm text-emerald-100">
            Explore our active waste categories or request a pickup today.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/waste-categories"
            className="rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
          >
            View Categories
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
          >
            Get Started <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
