import React from 'react';
import { CheckCircle2, Circle, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { RequestStatus } from '@/lib/types';

const NORMAL_STEPS: { key: RequestStatus; label: string }[] = [
  { key: 'REQUESTED', label: 'Requested' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'SCHEDULED', label: 'Scheduled' },
  { key: 'COLLECTED', label: 'Collected' },
  { key: 'AWAITING_PAYMENT', label: 'Awaiting Payment' },
  { key: 'PAID', label: 'Paid' },
  { key: 'COMPLETED', label: 'Completed' },
];

export function RequestTimeline({ status }: { status: RequestStatus }) {
  if (status === 'REJECTED' || status === 'CANCELLED') {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
        <XCircle className="h-5 w-5 shrink-0 text-red-600" />
        <span>
          This collection request was{' '}
          <strong className="font-semibold">{status.toLowerCase()}</strong>.
        </span>
      </div>
    );
  }

  const currentIdx = NORMAL_STEPS.findIndex((s) => s.key === status);

  return (
    <div className="overflow-x-auto pb-2">
      <div className="flex min-w-[640px] items-center justify-between gap-2">
        {NORMAL_STEPS.map((step, idx) => {
          const isCompleted = idx <= currentIdx;
          const isCurrent = idx === currentIdx;
          return (
            <React.Fragment key={step.key}>
              <div className="flex flex-col items-center text-center">
                <div
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-full border transition',
                    isCompleted
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-300 bg-white text-slate-400',
                    isCurrent && 'ring-4 ring-emerald-100'
                  )}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <Circle className="h-4 w-4" />
                  )}
                </div>
                <span
                  className={cn(
                    'mt-1.5 text-[11px] font-medium whitespace-nowrap',
                    isCompleted ? 'text-emerald-800' : 'text-slate-400'
                  )}
                >
                  {step.label}
                </span>
              </div>
              {idx < NORMAL_STEPS.length - 1 && (
                <div
                  className={cn(
                    'h-0.5 flex-1 rounded-full',
                    idx < currentIdx ? 'bg-emerald-500' : 'bg-slate-200'
                  )}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
