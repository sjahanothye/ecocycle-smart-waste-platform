import React from 'react';
import {
  cn,
  PAYMENT_STATUS_STYLES,
  REQUEST_STATUS_STYLES,
} from '@/lib/utils';
import type { PaymentStatus, RequestStatus } from '@/lib/types';

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide',
        REQUEST_STATUS_STYLES[status] ||
          'bg-slate-100 text-slate-700 border-slate-200'
      )}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}

export function PaymentStatusBadge({
  status,
}: {
  status: PaymentStatus | 'CANCELLED';
}) {
  const style =
    status === 'CANCELLED'
      ? 'bg-slate-200 text-slate-700 border-slate-300'
      : PAYMENT_STATUS_STYLES[status];

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide',
        style || 'bg-slate-100 text-slate-700 border-slate-200'
      )}
    >
      {status}
    </span>
  );
}
