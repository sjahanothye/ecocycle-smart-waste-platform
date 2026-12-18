import React from 'react';
import { Leaf } from 'lucide-react';

export default function Loading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50">
      <div className="flex h-14 w-14 animate-bounce items-center justify-center rounded-2xl bg-emerald-700 text-white shadow-lg">
        <Leaf className="h-7 w-7" />
      </div>
      <p className="mt-4 text-sm font-semibold text-slate-700">
        Loading EcoCycle...
      </p>
    </div>
  );
}
