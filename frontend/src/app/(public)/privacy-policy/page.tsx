import React from 'react';

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <h1 className="text-3xl font-extrabold text-slate-900">
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs text-slate-500">
          Effective Date: December 2026
        </p>
        <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-600">
          <p>
            EcoCycle collects only the information needed to coordinate waste
            collection requests, assign verified operators, process Stripe
            payments, and provide recycling analytics.
          </p>
          <h2 className="text-base font-bold text-slate-900">
            1. Information We Collect
          </h2>
          <p>
            We store your name, email address, phone number, pickup address,
            waste category selections, optional waste photos, and payment
            transaction references.
          </p>
          <h2 className="text-base font-bold text-slate-900">
            2. Security & Payment Data
          </h2>
          <p>
            Authentication tokens are signed and verified using Better Auth JWT.
            Card details are handled exclusively by Stripe and never stored on
            EcoCycle servers.
          </p>
        </div>
      </div>
    </div>
  );
}
