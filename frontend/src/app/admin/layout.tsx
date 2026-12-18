'use client';

import React from 'react';
import {
  LayoutDashboard,
  Layers,
  Users,
  MapPin,
  Building2,
  ClipboardList,
  User,
} from 'lucide-react';
import { RoleGuard } from '@/components/shared/RoleGuard';
import {
  DashboardShell,
  type SidebarNavItem,
} from '@/components/layout/DashboardShell';

const ADMIN_NAV: SidebarNavItem[] = [
  { href: '/admin/dashboard', label: 'Overview & Analytics', icon: LayoutDashboard, exact: true },
  { href: '/admin/requests', label: 'Collection Requests', icon: ClipboardList },
  { href: '/admin/categories', label: 'Waste Categories', icon: Layers },
  { href: '/admin/operators', label: 'Manage Operators', icon: Users },
  { href: '/admin/areas', label: 'Service Areas', icon: MapPin },
  { href: '/admin/recycling-centers', label: 'Recycling Centers', icon: Building2 },
  { href: '/admin/profile', label: 'Profile', icon: User },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRoles={['admin']}>
      <DashboardShell
        title="Admin Dashboard"
        subtitle="Manage platform operations, operators, categories, and analytics"
        navItems={ADMIN_NAV}
      >
        {children}
      </DashboardShell>
    </RoleGuard>
  );
}
