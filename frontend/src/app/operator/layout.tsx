'use client';

import React from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  Recycle,
  User,
} from 'lucide-react';
import { RoleGuard } from '@/components/shared/RoleGuard';
import {
  DashboardShell,
  type SidebarNavItem,
} from '@/components/layout/DashboardShell';

const OPERATOR_NAV: SidebarNavItem[] = [
  { href: '/operator/dashboard', label: 'Overview', icon: LayoutDashboard, exact: true },
  { href: '/operator/requests', label: 'My Assigned Requests', icon: ClipboardList },
  { href: '/operator/recycling', label: 'Sorting & Recycling', icon: Recycle },
  { href: '/operator/profile', label: 'Profile', icon: User },
];

export default function OperatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRoles={['operator']}>
      <DashboardShell
        title="Operator Dashboard"
        subtitle="Schedule pickups, record collected weights, and log recycling"
        navItems={OPERATOR_NAV}
      >
        {children}
      </DashboardShell>
    </RoleGuard>
  );
}
