import React, { useMemo } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  FolderKanban,
  FileText,
  ClipboardCheck,
  Shield,
  Settings,
  Users,
  Activity,
  Upload,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import type { UserRole } from '@/types';

interface NavItem {
  label: string;
  icon: React.ElementType;
  to: string;
  end?: boolean;
  roles?: UserRole[]; // ← AJOUT : filtrage par rôle
}

export function Sidebar() {
  const { isSuperAdmin, role } = useAuth();
  const location = useLocation();

  const superAdminNav: NavItem[] = [
    { label: 'Dashboard', icon: LayoutDashboard, to: '/super-admin', end: true },
    { label: 'Tenants', icon: Building2, to: '/super-admin/tenants' },
  ];

  // ← MODIFICATION : tenantNav avec filtrage par rôle
  const tenantNav: NavItem[] = [
    { label: 'Projects', icon: FolderKanban, to: '/projects', end: true },
    { label: 'Documents', icon: FileText, to: '/documents' },
    { label: 'CTD Forms', icon: ClipboardCheck, to: '/ctd' },
    // ← Audit Trail : accessible uniquement à reviewer/approver/admin
    { 
      label: 'Audit Trail', 
      icon: Activity, 
      to: '/audit',
      roles: ['reviewer', 'approver', 'admin'] 
    },
  ];

  const adminNav: NavItem[] = [
    { label: 'Team', icon: Users, to: '/team', roles: ['admin'] },
    { label: 'Settings', icon: Settings, to: '/settings', roles: ['admin'] },
  ];

  // ← NOUVEAU : Filtrage dynamique des items par rôle
  const navItems = useMemo(() => {
    if (isSuperAdmin) return superAdminNav;
    
    return tenantNav.filter(item => 
      !item.roles || (role && item.roles.includes(role))
    );
  }, [isSuperAdmin, role]);

  const bottomNav = useMemo(() => {
    if (isSuperAdmin) return [];
    return adminNav.filter(item => 
      !item.roles || (role && item.roles.includes(role))
    );
  }, [isSuperAdmin, role]);

  return (
    <aside className="flex w-64 flex-col border-r border-navy-800 bg-navy-950">
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 border-b border-navy-800 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-600">
          <Shield className="h-5 w-5 text-white" aria-hidden="true" />
        </div>
        <div>
          <h1 className="font-display text-lg leading-tight text-white">
            CTD Compiler
          </h1>
          <p className="text-[10px] uppercase tracking-widest text-teal-400">
            Pro
          </p>
        </div>
      </div>

      {/* Main navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main navigation">
        {navItems.map((item) => {
          const isActive = item.end
            ? location.pathname === item.to
            : location.pathname.startsWith(item.to);

          return (
            <NavLink
              key={item.to}
              to={item.to}
              aria-current={isActive ? 'page' : undefined}
              className={`
                flex items-center gap-3 rounded-lg px-3 py-2.5
                text-sm font-medium transition-all duration-200
                ${
                  isActive
                    ? 'bg-teal-600/15 text-teal-400'
                    : 'text-navy-400 hover:bg-navy-800/60 hover:text-navy-200'
                }
              `}
            >
              <item.icon className="h-[18px] w-[18px]" aria-hidden="true" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom admin nav */}
      {bottomNav.length > 0 && (
        <nav className="space-y-1 border-t border-navy-800 px-3 py-4" aria-label="Admin navigation">
          {bottomNav.map((item) => {
            const isActive = location.pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                aria-current={isActive ? 'page' : undefined}
                className={`
                  flex items-center gap-3 rounded-lg px-3 py-2.5
                  text-sm font-medium transition-all duration-200
                  ${
                    isActive
                      ? 'bg-teal-600/15 text-teal-400'
                      : 'text-navy-400 hover:bg-navy-800/60 hover:text-navy-200'
                  }
                `}
              >
                <item.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
      )}

      {/* Footer */}
      <div className="border-t border-navy-800 px-5 py-4">
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
          <span className="text-xs text-navy-500">
            {isSuperAdmin ? 'Super Admin' : role?.replace('_', ' ')}
          </span>
        </div>
      </div>
    </aside>
  );
}