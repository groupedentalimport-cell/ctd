import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Pause, Play, UserPlus, Building2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import type { Tenant } from '@/types';

interface TenantWithCounts extends Tenant {
  user_count: number;
  project_count: number;
}

interface NewTenantForm {
  name: string;
  slug: string;
}

interface NewAdminForm {
  email: string;
  fullName: string;
  tenantId: string;
}

export function TenantManagement() {
  const { user, session } = useAuth();
  const [tenants, setTenants] = useState<TenantWithCounts[]>([]);
  const [filteredTenants, setFilteredTenants] = useState<TenantWithCounts[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Modals
  const [showCreateTenant, setShowCreateTenant] = useState(false);
  const [showCreateAdmin, setShowCreateAdmin] = useState(false);
  const [createForm, setCreateForm] = useState<NewTenantForm>({ name: '', slug: '' });
  const [adminForm, setAdminForm] = useState<NewAdminForm>({
    email: '',
    fullName: '',
    tenantId: '',
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadTenants = useCallback(async () => {
    setLoading(true);

    const { data: tenantsData } = await supabase
      .from('tenants')
      .select('*')
      .order('created_at', { ascending: false });

    if (!tenantsData) {
      setLoading(false);
      return;
    }

    const withCounts: TenantWithCounts[] = await Promise.all(
      tenantsData.map(async (t) => {
        const { count: uc } = await supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .eq('tenant_id', t.id);

        const { count: pc } = await supabase
          .from('projects')
          .select('*', { count: 'exact', head: true })
          .eq('tenant_id', t.id);

        return { ...(t as Tenant), user_count: uc ?? 0, project_count: pc ?? 0 };
      })
    );

    setTenants(withCounts);
    setFilteredTenants(withCounts);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadTenants();
  }, [loadTenants]);

  // Filter
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredTenants(tenants);
    } else {
      const q = searchQuery.toLowerCase();
      setFilteredTenants(
        tenants.filter(
          (t) =>
            t.name.toLowerCase().includes(q) ||
            t.slug.toLowerCase().includes(q)
        )
      );
    }
  }, [searchQuery, tenants]);

  // Auto-generate slug from name
  const handleNameChange = (name: string) => {
    setCreateForm({
      name,
      slug: name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, ''),
    });
  };

  // Refresh session to get updated JWT claims (tenant_id, user_role)
  const refreshUserSession = async () => {
    if (session) {
      const { error } = await supabase.auth.refreshSession();
      if (error) console.error('Session refresh failed:', error);
      else console.log('Session refreshed successfully');
    }
  };

  // Create tenant
  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    if (!createForm.name || !createForm.slug) {
      setFormError('Name and slug are required.');
      setSubmitting(false);
      return;
    }

    // Check slug uniqueness
    const { data: existing } = await supabase
      .from('tenants')
      .select('id')
      .eq('slug', createForm.slug)
      .maybeSingle();

    if (existing) {
      setFormError('This slug is already taken. Choose a different one.');
      setSubmitting(false);
      return;
    }

    const { error } = await supabase.from('tenants').insert({
      name: createForm.name,
      slug: createForm.slug,
      status: 'active',
      created_by: user?.id,
    });

    if (error) {
      setFormError(error.message);
      setSubmitting(false);
      return;
    }

    // Log audit
    await supabase.from('audit_log').insert({
      action: 'create',
      entity_type: 'tenant',
      user_id: user?.id,
      new_value: { name: createForm.name, slug: createForm.slug },
    });

    // Force session refresh to get the new tenant_id claim (if using custom access token hook)
    await refreshUserSession();

    setCreateForm({ name: '', slug: '' });
    setShowCreateTenant(false);
    setSubmitting(false);
    loadTenants();
  };

  // Create admin user
  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    if (!adminForm.email || !adminForm.fullName || !adminForm.tenantId) {
      setFormError('All fields are required.');
      setSubmitting(false);
      return;
    }

    // Invite user via Supabase (simplified for dev)
    const { error: authError } = await supabase.auth.signUp({
      email: adminForm.email,
      password: crypto.randomUUID(),
      options: {
        data: {
          full_name: adminForm.fullName,
          role: 'admin',
          tenant_id: adminForm.tenantId,
        },
      },
    });

    if (authError) {
      setFormError(authError.message);
      setSubmitting(false);
      return;
    }

    // Log audit
    await supabase.from('audit_log').insert({
      action: 'create',
      entity_type: 'user',
      tenant_id: adminForm.tenantId,
      user_id: user?.id,
      new_value: {
        email: adminForm.email,
        full_name: adminForm.fullName,
        role: 'admin',
      },
    });

    setAdminForm({ email: '', fullName: '', tenantId: '' });
    setShowCreateAdmin(false);
    setSubmitting(false);
    loadTenants();
  };

  // Toggle tenant status
  const toggleTenantStatus = async (tenant: TenantWithCounts) => {
    const newStatus = tenant.status === 'active' ? 'suspended' : 'active';

    const { error } = await supabase
      .from('tenants')
      .update({ status: newStatus })
      .eq('id', tenant.id);

    if (!error) {
      await supabase.from('audit_log').insert({
        action: 'update',
        entity_type: 'tenant',
        entity_id: tenant.id,
        user_id: user?.id,
        old_value: { status: tenant.status },
        new_value: { status: newStatus },
      });
      loadTenants();
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl text-navy-900">
            Tenant Management
          </h1>
          <p className="mt-1 text-navy-500">
            Create, suspend, and manage tenant organizations.
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => setShowCreateAdmin(true)}>
            <UserPlus className="h-4 w-4" />
            New Admin
          </Button>
          <Button onClick={() => setShowCreateTenant(true)}>
            <Plus className="h-4 w-4" />
            New Tenant
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
        <input
          type="text"
          placeholder="Search tenants..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full rounded-lg border border-navy-200 bg-white py-2.5 pl-10 pr-4 text-sm text-navy-900 placeholder:text-navy-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
      </div>

      {/* Tenant cards */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-navy-200 border-t-teal-600" />
        </div>
      ) : filteredTenants.length === 0 ? (
        <Card className="py-16 text-center">
          <Building2 className="mx-auto h-12 w-12 text-navy-300" />
          <p className="mt-4 text-navy-500">
            {searchQuery ? 'No tenants match your search.' : 'No tenants yet.'}
          </p>
          {!searchQuery && (
            <Button className="mt-4" onClick={() => setShowCreateTenant(true)}>
              <Plus className="h-4 w-4" />
              Create first tenant
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredTenants.map((tenant, i) => (
            <Card
              key={tenant.id}
              hover
              className="animate-slide-up"
              style={{ animationDelay: `${i * 50}ms` } as React.CSSProperties}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-navy-100 to-navy-200 text-lg font-bold text-navy-600">
                    {tenant.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-semibold text-navy-800">
                      {tenant.name}
                    </h3>
                    <code className="text-xs text-navy-400">
                      {tenant.slug}
                    </code>
                  </div>
                </div>
                <Badge
                  variant={tenant.status === 'active' ? 'success' : 'danger'}
                >
                  {tenant.status}
                </Badge>
              </div>

              <div className="mt-5 flex items-center gap-6 text-sm">
                <div>
                  <span className="text-navy-400">Users</span>
                  <p className="font-mono text-lg font-semibold text-navy-800">
                    {tenant.user_count}
                  </p>
                </div>
                <div>
                  <span className="text-navy-400">Projects</span>
                  <p className="font-mono text-lg font-semibold text-navy-800">
                    {tenant.project_count}
                  </p>
                </div>
                <div className="ml-auto">
                  <span className="text-navy-400">Created</span>
                  <p className="text-sm text-navy-600">
                    {new Date(tenant.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex gap-2 border-t border-navy-50 pt-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleTenantStatus(tenant)}
                  className="flex-1"
                >
                  {tenant.status === 'active' ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      Suspend
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      Reactivate
                    </>
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setAdminForm((prev) => ({ ...prev, tenantId: tenant.id }));
                    setShowCreateAdmin(true);
                  }}
                  className="flex-1"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Add Admin
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Tenant Modal */}
      <Modal
        open={showCreateTenant}
        onClose={() => {
          setShowCreateTenant(false);
          setFormError('');
        }}
        title="Create New Tenant"
      >
        <form onSubmit={handleCreateTenant} className="space-y-5">
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {formError}
            </div>
          )}

          <Input
            label="Organization Name"
            value={createForm.name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="Acme Pharmaceuticals"
          />

          <Input
            label="Slug (unique identifier)"
            value={createForm.slug}
            onChange={(e) =>
              setCreateForm((prev) => ({ ...prev, slug: e.target.value }))
            }
            placeholder="acme-pharma"
            helperText="Used in URLs and database isolation. Lowercase, hyphens only."
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setShowCreateTenant(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Create Tenant
            </Button>
          </div>
        </form>
      </Modal>

      {/* Create Admin Modal */}
      <Modal
        open={showCreateAdmin}
        onClose={() => {
          setShowCreateAdmin(false);
          setFormError('');
        }}
        title="Create Company Admin"
      >
        <form onSubmit={handleCreateAdmin} className="space-y-5">
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {formError}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-navy-700">
              Assign to Tenant
            </label>
            <select
              value={adminForm.tenantId}
              onChange={(e) =>
                setAdminForm((prev) => ({ ...prev, tenantId: e.target.value }))
              }
              className="w-full rounded-lg border border-navy-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="">Select a tenant...</option>
              {tenants
                .filter((t) => t.status === 'active')
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
            </select>
          </div>

          <Input
            label="Full Name"
            value={adminForm.fullName}
            onChange={(e) =>
              setAdminForm((prev) => ({ ...prev, fullName: e.target.value }))
            }
            placeholder="Jane Smith"
          />

          <Input
            label="Email Address"
            type="email"
            value={adminForm.email}
            onChange={(e) =>
              setAdminForm((prev) => ({ ...prev, email: e.target.value }))
            }
            placeholder="jane@acme-pharma.com"
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setShowCreateAdmin(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Create Admin
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}