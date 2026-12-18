import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { PaymentStatus, RequestStatus, UserRole } from './types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number | undefined | null): string {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(num);
}

export function formatDate(dateString?: string | Date): string {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(dateString?: string | Date): string {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getDashboardPathByRole(role?: UserRole | string): string {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'operator') return '/operator/dashboard';
  return '/dashboard';
}

export function getProfilePathByRole(role?: UserRole | string): string {
  if (role === 'admin') return '/admin/profile';
  if (role === 'operator') return '/operator/profile';
  return '/dashboard/profile';
}

export const REQUEST_STATUS_STYLES: Record<RequestStatus, string> = {
  REQUESTED: 'bg-amber-100 text-amber-800 border-amber-200',
  APPROVED: 'bg-blue-100 text-blue-800 border-blue-200',
  REJECTED: 'bg-red-100 text-red-800 border-red-200',
  SCHEDULED: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  COLLECTED: 'bg-cyan-100 text-cyan-800 border-cyan-200',
  AWAITING_PAYMENT: 'bg-orange-100 text-orange-800 border-orange-200',
  PAID: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  COMPLETED: 'bg-green-100 text-green-800 border-green-200',
  CANCELLED: 'bg-slate-200 text-slate-700 border-slate-300',
};

export const PAYMENT_STATUS_STYLES: Record<PaymentStatus, string> = {
  UNPAID: 'bg-slate-100 text-slate-700 border-slate-200',
  PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
  PAID: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  FAILED: 'bg-red-100 text-red-800 border-red-200',
};
