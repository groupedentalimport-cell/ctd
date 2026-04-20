import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoginPage } from '@/pages/LoginPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { SuperAdminDashboard } from '@/pages/SuperAdminDashboard';
import { TenantManagement } from '@/pages/TenantManagement';

export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Super Admin routes */}
      <Route
        path="/super-admin"
        element={
          <ProtectedRoute roles={['super_admin']}>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<SuperAdminDashboard />} />
        <Route path="tenants" element={<TenantManagement />} />
      </Route>

      {/* Tenant routes (placeholder for Sprint 2+) */}
      <Route
        path="/projects"
        element={
          <ProtectedRoute roles={['admin', 'approver', 'reviewer', 'redactor']}>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route
          index
          element={
            <div className="flex h-full items-center justify-center">
              <div className="text-center">
                <h2 className="font-display text-2xl text-navy-300">Projects</h2>
                <p className="mt-2 text-navy-400">Sprint 2 — Coming soon</p>
              </div>
            </div>
          }
        />
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}