import React from 'react';
import { LogOut, Bell, ChevronDown } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';

export function Header() {
  const { profile, signOut } = useAuth();

  return (
    <header className="flex h-16 items-center justify-between border-b border-navy-100 bg-white px-6">
      {/* Breadcrumb / Page title area — populated by pages */}
      <div />

      {/* Right actions */}
      <div className="flex items-center gap-4">
        {/* Notifications */}
        <button className="relative rounded-lg p-2 text-navy-400 transition-colors hover:bg-navy-50 hover:text-navy-700">
          <Bell className="h-5 w-5" />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-teal-500" />
        </button>

        {/* User menu */}
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-sm font-medium text-navy-800">
              {profile?.full_name || 'User'}
            </p>
            <p className="text-xs capitalize text-navy-400">
              {profile?.role?.replace('_', ' ')}
            </p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-100 text-sm font-semibold text-navy-600">
            {(profile?.full_name || 'U').charAt(0).toUpperCase()}
          </div>
          <Button variant="ghost" size="sm" onClick={signOut} title="Sign out">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}
