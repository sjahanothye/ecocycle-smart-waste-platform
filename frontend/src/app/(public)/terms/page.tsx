import React from 'react';

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <h1 className="text-3xl font-extrabold text-slate-900">
          Terms & Conditions
        </h1>
        <p className="mt-2 text-xs text-slate-500">
          Effective Date: December 2026
        </p>
        <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-600">
          <p>
            By creating an account or requesting a waste pickup on EcoCycle, you
            agree to provide accurate pickup location details and segregate
            acceptable waste materials responsibly.
          </p>
          <h2 className="text-base font-bold text-slate-900">
            1. Pricing & Weighing
          </h2>
          <p>
            Initial fees shown during submission are estimates based on your
            input weights. The final payable fee is calculated strictly from the
            actual collected weight recorded by the assigned operator multiplied
            by the saved unit price per kilogram.
          </p>
          <h2 className="text-base font-bold text-slate-900">
            2. Cancellation Policy
          </h2>
          <p>
            Requests may be cancelled by the customer while in REQUESTED,
            APPROVED, or SCHEDULED status prior to waste collection.
          </p>
        </div>
      </div>
    </div>
  );
}
