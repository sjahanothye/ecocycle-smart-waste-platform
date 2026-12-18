'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { apiFetch } from '@/lib/api';

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const requestId = searchParams.get('request_id');
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>(
    'verifying'
  );
  const [message, setMessage] = useState(
    'Verifying your payment directly with Stripe...'
  );

  useEffect(() => {
    if (!sessionId) {
      setStatus('error');
      setMessage('Missing Stripe session ID.');
      return;
    }

    apiFetch<{ success: boolean; message: string }>(
      '/api/payments/verify-session',
      {
        method: 'POST',
        body: JSON.stringify({ sessionId }),
      }
    )
      .then((res) => {
        setStatus('success');
        setMessage(res.message || 'Payment verified successfully!');
      })
      .catch((err) => {
        setStatus('error');
        setMessage(
          (err as Error).message || 'Could not verify payment with Stripe.'
        );
      });
  }, [sessionId]);

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      {status === 'verifying' && (
        <>
          <Loader2 className="mx-auto h-12 w-12 animate-spin text-emerald-700" />
          <h2 className="mt-4 text-xl font-bold text-slate-900">
            Verifying Payment
          </h2>
          <p className="mt-2 text-sm text-slate-600">{message}</p>
        </>
      )}

      {status === 'success' && (
        <>
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h2 className="mt-4 text-xl font-bold text-slate-900">
            Payment Verified!
          </h2>
          <p className="mt-2 text-sm text-slate-600">{message}</p>
          <div className="mt-6 flex justify-center gap-3">
            {requestId && (
              <Link
                href={`/dashboard/requests/${requestId}`}
                className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                View Request
              </Link>
            )}
            <Link
              href="/dashboard/payments"
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Payment History
            </Link>
          </div>
        </>
      )}

      {status === 'error' && (
        <>
          <XCircle className="mx-auto h-12 w-12 text-red-600" />
          <h2 className="mt-4 text-xl font-bold text-slate-900">
            Verification Failed
          </h2>
          <p className="mt-2 text-sm text-slate-600">{message}</p>
          <div className="mt-6 flex justify-center gap-3">
            {requestId && (
              <Link
                href={`/dashboard/requests/${requestId}`}
                className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                Retry Payment
              </Link>
            )}
            <Link
              href="/dashboard/requests"
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700"
            >
              My Requests
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-700" />
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
