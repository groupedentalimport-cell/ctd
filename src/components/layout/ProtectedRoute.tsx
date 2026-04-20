import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import type { UserRole } from '@/types';

interface ProtectedRouteProps {
  children: React.ReactNode;
  roles?: UserRole[]; // ← AJOUT : prop pour filtrage par rôle
}

export function ProtectedRoute({ children, roles }: ProtectedRouteProps) {
  const { user, profile, loading, initialized } = useAuth();
  const location = useLocation();

  // 1. Attendre l'initialisation complète de l'auth
  if (!initialized || loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-warm-50">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-navy-200 border-t-teal-600" />
          <p className="text-sm text-navy-500">Chargement...</p>
        </div>
      </div>
    );
  }

  // 2. Rediriger vers login si non authentifié
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 3. ← NOUVEAU : Vérification stricte des rôles autorisés
  if (roles && profile && !roles.includes(profile.role as UserRole)) {
    const fallbackPath = profile.role === 'super_admin' 
      ? '/super-admin' 
      : '/projects';
    return <Navigate to={fallbackPath} replace />;
  }

  return <>{children}</>;
}