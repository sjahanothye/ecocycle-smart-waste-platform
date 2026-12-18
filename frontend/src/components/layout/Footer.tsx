'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Leaf, Mail, Phone, MapPin, Facebook, Linkedin, Instagram } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { WasteCategory } from '@/lib/types';

export function Footer() {
  const [categories, setCategories] = useState<WasteCategory[]>([]);

  useEffect(() => {
    apiFetch<{ success: boolean; data: WasteCategory[] }>(
      '/api/public/categories',
      { authRequired: false }
    )
      .then((res) => setCategories(res.data.slice(0, 6)))
      .catch(() => {});
  }, []);

  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand & Description */}
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <Leaf className="h-5 w-5" />
              </div>
              <span className="text-xl font-bold text-white">
                Eco<span className="text-emerald-400">Cycle</span>
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-slate-400">
              A smart waste collection and recycling platform empowering
              households and businesses to schedule pickups, reduce landfill
              waste, and track real recycling impact.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-slate-300 transition hover:bg-emerald-600 hover:text-white"
              >
                <Facebook className="h-4 w-4" />
              </a>
              {/* Latest X Logo */}
              <a
                href="https://x.com"
                target="_blank"
                rel="noreferrer"
                aria-label="X"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-slate-300 transition hover:bg-emerald-600 hover:text-white"
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="h-4 w-4 fill-current"
                >
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-slate-300 transition hover:bg-emerald-600 hover:text-white"
              >
                <Linkedin className="h-4 w-4" />
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-slate-300 transition hover:bg-emerald-600 hover:text-white"
              >
                <Instagram className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Quick Navigation */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">
              Quick Links
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/" className="transition hover:text-emerald-400">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/about" className="transition hover:text-emerald-400">
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/services"
                  className="transition hover:text-emerald-400"
                >
                  Our Services
                </Link>
              </li>
              <li>
                <Link
                  href="/waste-categories"
                  className="transition hover:text-emerald-400"
                >
                  Waste Categories
                </Link>
              </li>
              <li>
                <Link href="/login" className="transition hover:text-emerald-400">
                  Login / Request Pickup
                </Link>
              </li>
            </ul>
          </div>

          {/* Waste Categories */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">
              Waste Categories
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              {categories.length > 0 ? (
                categories.map((cat) => (
                  <li key={cat._id}>
                    <Link
                      href="/waste-categories"
                      className="transition hover:text-emerald-400"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))
              ) : (
                <li>
                  <Link
                    href="/waste-categories"
                    className="transition hover:text-emerald-400"
                  >
                    Browse All Categories
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">
              Contact Us
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>Green Innovation Hub, Road 12, Dhaka 1212</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-emerald-400" />
                <a
                  href="mailto:support@ecocycle.com"
                  className="transition hover:text-emerald-400"
                >
                  support@ecocycle.com
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-emerald-400" />
                <a
                  href="tel:+8801700000000"
                  className="transition hover:text-emerald-400"
                >
                  +880 1700-000000
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>
            © {new Date().getFullYear()} EcoCycle Smart Waste Management. All
            rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <Link
              href="/privacy-policy"
              className="transition hover:text-emerald-400"
            >
              Privacy Policy
            </Link>
            <Link href="/terms" className="transition hover:text-emerald-400">
              Terms & Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
