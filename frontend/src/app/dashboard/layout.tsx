'use client';

import React from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  ClipboardList,
  CreditCard,
  User,
} from 'lucide-react';
import { RoleGuard } from '@/components/shared/RoleGuard';
import {
  DashboardShell,
  type SidebarNavItem,
} from '@/components/layout/DashboardShell';
import { EcoChatbot } from '@/components/ai/EcoChatbot';

const CUSTOMER_NAV: SidebarNavItem[] = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard, exact: true },
  { href: '/dashboard/request-pickup', label: 'Request Pickup', icon: PlusCircle },
  { href: '/dashboard/requests', label: 'My Requests', icon: ClipboardList },
  { href: '/dashboard/payments', label: 'Payment History', icon: CreditCard },
  { href: '/dashboard/profile', label: 'Profile', icon: User },
];

export default function CustomerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRoles={['customer']}>
      <DashboardShell
        title="Customer Dashboard"
        subtitle="Request waste pickups, monitor status, and manage payments"
        navItems={CUSTOMER_NAV}
      >
        {children}
      </DashboardShell>
      <EcoChatbot />
    </RoleGuard>
  );
}
