'use client';

import React, { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { XCircle, Loader2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';

function PaymentCancelContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const requestId = searchParams.get('request_id');

  useEffect(() => {
    if (sessionId || requestId) {
      apiFetch('/api/payments/mark-cancelled', {
        method: 'POST',
        body: JSON.stringify({ sessionId, requestId }),
      }).catch(() => {});
    }
  }, [sessionId, requestId]);

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <XCircle className="mx-auto h-12 w-12 text-amber-600" />
      <h2 className="mt-4 text-xl font-bold text-slate-900">
        Payment Cancelled
      </h2>
      <p className="mt-2 text-sm text-slate-600">
        Your Stripe checkout session was cancelled and no charges were made. You
        can retry payment anytime from your collection request details.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        {requestId && (
          <Link
            href={`/dashboard/requests/${requestId}`}
            className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            Back to Request & Retry
          </Link>
        )}
        <Link
          href="/dashboard/requests"
          className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          My Requests
        </Link>
      </div>
    </div>
  );
}

export default function PaymentCancelPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-700" />
        </div>
      }
    >
      <PaymentCancelContent />
    </Suspense>
  );
}
