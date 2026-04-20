import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Users,
  FolderKanban,
  TrendingUp,
  ArrowRight,
  Activity,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import type { Tenant } from '@/types';

interface DashboardStats {
  totalTenants: number;
  activeTenants: number;
  totalUsers: number;
  totalProjects: number;
}

interface TenantRow extends Tenant {
  user_count: number;
  project_count: number;
}

export function SuperAdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalTenants: 0,
    activeTenants: 0,
    totalUsers: 0,
    totalProjects: 0,
  });
  const [tenants, setTenants] = useState<TenantRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);

      // Fetch all tenants
      const { data: tenantsData } = await supabase
        .from('tenants')
        .select('*')
        .order('created_at', { ascending: false });

      if (!tenantsData) {
        setLoading(false);
        return;
      }

      // For each tenant, count users and projects
      const tenantRows: TenantRow[] = await Promise.all(
        tenantsData.map(async (tenant) => {
          const { count: userCount } = await supabase
            .from('profiles')
            .select('*', { count: 'exact', head: true })
            .eq('tenant_id', tenant.id);

          const { count: projectCount } = await supabase
            .from('projects')
            .select('*', { count: 'exact', head: true })
            .eq('tenant_id', tenant.id);

          return {
            ...(tenant as Tenant),
            user_count: userCount ?? 0,
            project_count: projectCount ?? 0,
          };
        })
      );

      setTenants(tenantRows);

      // Calculate stats
      const totalUsers = tenantRows.reduce((sum, t) => sum + t.user_count, 0);
      const totalProjects = tenantRows.reduce((sum, t) => sum + t.project_count, 0);

      setStats({
        totalTenants: tenantsData.length,
        activeTenants: tenantsData.filter((t) => t.status === 'active').length,
        totalUsers,
        totalProjects,
      });

      setLoading(false);
    }

    loadDashboard();
  }, []);

  const statCards = [
    {
      label: 'Total Tenants',
      value: stats.totalTenants,
      icon: Building2,
      color: 'text-teal-600',
      bg: 'bg-teal-50',
    },
    {
      label: 'Active Tenants',
      value: stats.activeTenants,
      icon: Activity,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      label: 'Total Users',
      value: stats.totalUsers,
      icon: Users,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      label: 'Total Projects',
      value: stats.totalProjects,
      icon: FolderKanban,
      color: 'text-violet-600',
      bg: 'bg-violet-50',
    },
  ];

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-navy-200 border-t-teal-600" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Page header */}
      <div>
        <h1 className="font-display text-3xl text-navy-900">
          Platform Overview
        </h1>
        <p className="mt-1 text-navy-500">
          Monitor and manage all tenant organizations.
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat, i) => (
          <Card key={stat.label} hover className="animate-slide-up" padding="md">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-navy-500">{stat.label}</p>
                <p className="mt-2 font-display text-3xl text-navy-900">
                  {stat.value}
                </p>
              </div>
              <div className={`rounded-lg p-2.5 ${stat.bg}`}>
                <stat.icon className={`h-5 w-5 ${stat.color}`} />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Recent tenants table */}
      <Card padding="none">
        <div className="flex items-center justify-between border-b border-navy-100 px-6 py-4">
          <div>
            <h3 className="font-display text-lg text-navy-900">
              Tenant Organizations
            </h3>
            <p className="text-sm text-navy-500">
              All registered companies on the platform.
            </p>
          </div>
          <Link
            to="/super-admin/tenants"
            className="inline-flex items-center gap-1 text-sm font-medium text-teal-600 hover:text-teal-700"
          >
            Manage all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-navy-50 bg-navy-50/30">
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-navy-500">
                  Organization
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-navy-500">
                  Slug
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-navy-500">
                  Status
                </th>
                <th className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-wider text-navy-500">
                  Users
                </th>
                <th className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-wider text-navy-500">
                  Projects
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-navy-500">
                  Created
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-50">
              {tenants.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-12 text-center text-sm text-navy-400"
                  >
                    No tenants registered yet. Create one to get started.
                  </td>
                </tr>
              ) : (
                tenants.map((tenant) => (
                  <tr
                    key={tenant.id}
                    className="transition-colors hover:bg-teal-50/20"
                  >
                    <td className="whitespace-nowrap px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-100 text-sm font-semibold text-navy-600">
                          {tenant.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium text-navy-800">
                          {tenant.name}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <code className="rounded bg-navy-50 px-2 py-0.5 text-xs text-navy-600">
                        {tenant.slug}
                      </code>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <Badge
                        variant={
                          tenant.status === 'active' ? 'success' : 'danger'
                        }
                      >
                        {tenant.status}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-center font-mono text-sm text-navy-700">
                      {tenant.user_count}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-center font-mono text-sm text-navy-700">
                      {tenant.project_count}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-navy-500">
                      {new Date(tenant.created_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
