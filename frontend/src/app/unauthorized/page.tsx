import React from 'react';
import Link from 'next/link';
import { Lock, LogIn } from 'lucide-react';

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
        <Lock className="h-8 w-8" />
      </div>
      <p className="mt-5 text-sm font-bold uppercase tracking-widest text-amber-700">
        401 Unauthorized
      </p>
      <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
        Authentication Required
      </h1>
      <p className="mt-3 max-w-md text-sm text-slate-600">
        You need to sign in to your account to view this protected page.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
        >
          <LogIn className="h-4 w-4" />
          Go to Login
        </Link>
        <Link
          href="/"
          className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Home
        </Link>
      </div>
    </div>
  );
}
