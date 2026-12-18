'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldAlert, LayoutDashboard, Home } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getDashboardPathByRole } from '@/lib/utils';

export default function AccessDeniedPage() {
  const { user } = useAuth();
  const dashboardHref = getDashboardPathByRole(user?.role);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100 text-red-600">
        <ShieldAlert className="h-8 w-8" />
      </div>
      <p className="mt-5 text-sm font-bold uppercase tracking-widest text-red-600">
        403 Access Denied
      </p>
      <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
        Permission Restricted
      </h1>
      <p className="mt-3 max-w-md text-sm text-slate-600">
        Your account role does not have permission to access this dashboard or
        administrative section.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {user ? (
          <Link
            href={dashboardHref}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            <LayoutDashboard className="h-4 w-4" />
            Go to My Dashboard
          </Link>
        ) : (
          <Link
            href="/login"
            className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            Login
          </Link>
        )}
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <Home className="h-4 w-4" />
          Back to Home
        </Link>
      </div>
    </div>
  );
}
