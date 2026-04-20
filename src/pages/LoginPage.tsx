import { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Shield, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { UserRole } from '@/types';

export function LoginPage() {
  const { signIn, loading, profile, initialized } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ← NOUVEAU : Redirect rôle-aware après authentification
  useEffect(() => {
    if (initialized && profile?.role) {
      const from = location.state?.from?.pathname;
      if (from && from !== '/login') {
        navigate(from, { replace: true });
      } else {
        const path = profile.role === 'super_admin' ? '/super-admin' : '/projects';
        navigate(path, { replace: true });
      }
    }
  }, [initialized, profile, navigate, location.state?.from?.pathname]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError('Veuillez remplir tous les champs.');
      return;
    }

    const { error: signInError } = await signIn(email, password);
    
    if (signInError) {
      // ← CORRECTION : signIn retourne { error: string | null }
      setError(signInError);
      return;
    }
    // La navigation est gérée par useEffect + ProtectedRoute
  };

  return (
    <div className="flex min-h-screen">
      {/* Left — Branding */}
      <div className="hidden w-1/2 flex-col justify-between bg-navy-950 p-12 lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-600">
            <Shield className="h-6 w-6 text-white" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-2xl text-white">CTD Compiler</h1>
            <p className="text-xs uppercase tracking-[0.2em] text-teal-400">Pro</p>
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="font-display text-4xl leading-tight text-white">
            Build regulatory dossiers
            <br />
            <span className="text-teal-400">with confidence.</span>
          </h2>
          <p className="max-w-md text-lg text-navy-300">
            Automated CTD compilation powered by AI. Extract, validate, and
            export ICH M4 dossiers with full audit trail and multi-source
            conflict detection.
          </p>

          <div className="flex gap-8 pt-4">
            {[
              { label: 'ICH M4 Compliant', value: '100%' },
              { label: '21 CFR Part 11', value: 'Ready' },
              { label: 'Multi-tenant', value: 'Secure' },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="font-display text-2xl text-teal-400">
                  {stat.value}
                </p>
                <p className="text-sm text-navy-400">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-navy-600">
          &copy; {new Date().getFullYear()} CTD Compiler Pro. All rights reserved.
        </p>
      </div>

      {/* Right — Form */}
      <div className="flex w-full items-center justify-center p-8 lg:w-1/2">
        <div className="w-full max-w-md animate-slide-up">
          {/* Mobile logo */}
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600">
              <Shield className="h-5 w-5 text-white" aria-hidden="true" />
            </div>
            <h1 className="font-display text-xl text-navy-900">CTD Compiler Pro</h1>
          </div>

          <h2 className="font-display text-3xl text-navy-900">Welcome back</h2>
          <p className="mt-2 text-navy-500">
            Sign in to your account to continue.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                {error}
              </div>
            )}

            <Input
              label="Email address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              autoComplete="email"
              id="email"
            />

            <div className="relative">
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                id="password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-[38px] text-navy-400 hover:text-navy-600"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm text-navy-600">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-navy-300 text-teal-600 focus:ring-teal-500"
                  id="remember"
                />
                <span htmlFor="remember">Remember me</span>
              </label>
              <Link
                to="/forgot-password"
                className="text-sm font-medium text-teal-600 hover:text-teal-700"
              >
                Forgot password?
              </Link>
            </div>

            <Button type="submit" loading={loading} className="w-full" size="lg">
              Sign in
            </Button>
          </form>

          <p className="mt-8 text-center text-xs text-navy-400">
            Protected by enterprise-grade security. Your data is isolated and encrypted.
          </p>
        </div>
      </div>
    </div>
  );
}