import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderPlus } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useAuditLog } from '@/hooks/useAuditLog';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { getCTDProfile } from '@/lib/ctd-profiles';
import type { CTDType, RegulatoryAuthority } from '@/types';

interface ProjectForm {
  name: string;
  molecule_name: string;
  ctd_type: CTDType;
  regulatory_authority: RegulatoryAuthority;
}

const CTD_TYPE_OPTIONS: Array<{ value: CTDType; label: string; desc: string }> = [
  { value: 'M3', label: 'Module 3 — CMC', desc: 'Quality: Drug Substance & Drug Product' },
  { value: 'M4', label: 'Module 4 — Preclinical', desc: 'Nonclinical Study Reports' },
  { value: 'M5', label: 'Module 5 — Clinical', desc: 'Clinical Study Reports' },
];

const AUTHORITY_OPTIONS: Array<{ value: RegulatoryAuthority; label: string }> = [
  { value: 'EMA', label: 'EMA — European Medicines Agency' },
  { value: 'FDA', label: 'FDA — US Food & Drug Administration' },
  { value: 'ANSM', label: 'ANSM — Agence nationale de sécurité du médicament' },
  { value: 'ASDP', label: 'ASDP — Other national authority' },
  { value: 'other', label: 'Other' },
];

export function ProjectCreatePage() {
  const { user, tenantId } = useAuth();
  const navigate = useNavigate();
  const { log } = useAuditLog();

  const [form, setForm] = useState<ProjectForm>({
    name: '',
    molecule_name: '',
    ctd_type: 'M3',
    regulatory_authority: 'EMA',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof ProjectForm, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState('');

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof ProjectForm, string>> = {};

    if (!form.name.trim()) {
      newErrors.name = 'Project name is required.';
    }
    if (!form.molecule_name.trim()) {
      newErrors.molecule_name = 'Molecule / DCI name is required.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError('');

    if (!validate()) return;
    if (!tenantId || !user) {
      setGeneralError('Authentication error. Please log in again.');
      return;
    }

    setSubmitting(true);

    // Generate CTD profile
    const ctdProfile = getCTDProfile(form.ctd_type, form.regulatory_authority);

    const { data, error } = await supabase
      .from('projects')
      .insert({
        tenant_id: tenantId,
        name: form.name.trim(),
        molecule_name: form.molecule_name.trim(),
        ctd_type: form.ctd_type,
        regulatory_authority: form.regulatory_authority,
        ctd_profile: ctdProfile as unknown as Record<string, unknown>,
        status: 'draft',
        created_by: user.id,
      })
      .select('id')
      .single();

    if (error || !data) {
      setGeneralError(error?.message ?? 'Failed to create project.');
      setSubmitting(false);
      return;
    }

    // Audit
    await log({
      action: 'create',
      entityType: 'project',
      entityId: data.id,
      projectId: data.id,
      newValue: {
        name: form.name,
        molecule_name: form.molecule_name,
        ctd_type: form.ctd_type,
        regulatory_authority: form.regulatory_authority,
      },
    });

    setSubmitting(false);
    navigate(`/projects/${data.id}`);
  };

  return (
    <div className="mx-auto max-w-2xl animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100">
            <FolderPlus className="h-5 w-5 text-teal-600" />
          </div>
          <div>
            <h1 className="font-display text-3xl text-navy-900">New Project</h1>
            <p className="text-sm text-navy-500">
              Configure your CTD compilation project.
            </p>
          </div>
        </div>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-6">
          {generalError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {generalError}
            </div>
          )}

          {/* Project name */}
          <Input
            label="Project Name"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="e.g. Paracetamol 500mg — EMA Registration"
            error={errors.name}
          />

          {/* Molecule */}
          <Input
            label="Molecule / DCI"
            value={form.molecule_name}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, molecule_name: e.target.value }))
            }
            placeholder="e.g. Paracetamol (Acetaminophen)"
            error={errors.molecule_name}
          />

          {/* CTD Type selector */}
          <div>
            <label className="mb-2 block text-sm font-medium text-navy-700">
              CTD Module Type
            </label>
            <div className="grid gap-3 sm:grid-cols-3">
              {CTD_TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({ ...prev, ctd_type: opt.value }))
                  }
                  className={`
                    rounded-xl border-2 p-4 text-left transition-all duration-200
                    ${
                      form.ctd_type === opt.value
                        ? 'border-teal-500 bg-teal-50/50 shadow-sm'
                        : 'border-navy-100 bg-white hover:border-navy-200'
                    }
                  `}
                >
                  <p
                    className={`text-sm font-semibold ${
                      form.ctd_type === opt.value ? 'text-teal-700' : 'text-navy-700'
                    }`}
                  >
                    {opt.label}
                  </p>
                  <p className="mt-1 text-xs text-navy-400">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Authority selector */}
          <div>
            <label className="mb-2 block text-sm font-medium text-navy-700">
              Regulatory Authority
            </label>
            <select
              value={form.regulatory_authority}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  regulatory_authority: e.target.value as RegulatoryAuthority,
                }))
              }
              className="w-full rounded-lg border border-navy-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {AUTHORITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Preview sections */}
          <div className="rounded-lg border border-navy-100 bg-navy-50/30 p-4">
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-navy-500">
              Sections to be generated
            </h4>
            <div className="flex flex-wrap gap-2">
              {getCTDProfile(form.ctd_type, form.regulatory_authority).sections.map(
                (section) => (
                  <span
                    key={section.code}
                    className="rounded-md bg-white px-2.5 py-1 text-xs font-medium text-navy-600 shadow-sm"
                  >
                    {section.code} — {section.title}
                  </span>
                )
              )}
            </div>
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => navigate('/projects')}
            >
              Cancel
            </Button>
            <Button type="submit" loading={submitting} size="lg">
              Create Project
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
