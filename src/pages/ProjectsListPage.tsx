import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FolderKanban, Search } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProjectCard } from '@/components/project/ProjectCard';
import type { Project } from '@/types';

interface ProjectWithStats extends Project {
  document_count: number;
  conflict_count: number;
  completion_pct: number;
}

export function ProjectsListPage() {
  const { tenantId, role } = useAuth();
  const navigate = useNavigate();

  const [projects, setProjects] = useState<ProjectWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function loadProjects() {
      if (!tenantId) return;

      setLoading(true);

      const { data: projectsData } = await supabase
        .from('projects')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false });

      if (!projectsData) {
        setLoading(false);
        return;
      }

      const withStats: ProjectWithStats[] = await Promise.all(
        projectsData.map(async (proj) => {
          // Count documents
          const { count: docCount } = await supabase
            .from('documents')
            .select('*', { count: 'exact', head: true })
            .eq('project_id', proj.id);

          // Count unresolved conflicts
          const { count: conflictCount } = await supabase
            .from('conflicts')
            .select('*', { count: 'exact', head: true })
            .eq('project_id', proj.id)
            .eq('resolved', false);

          // Calculate completion
          const { count: totalEntries } = await supabase
            .from('ctd_form_entries')
            .select('*', { count: 'exact', head: true })
            .eq('project_id', proj.id);

          const { count: completedEntries } = await supabase
            .from('ctd_form_entries')
            .select('*', { count: 'exact', head: true })
            .eq('project_id', proj.id)
            .in('entry_status', ['accepted', 'modified']);

          // Count total fields from profile
          const profile = proj.ctd_profile as Record<string, unknown> | null;
          let totalFields = 0;
          if (profile && typeof profile === 'object' && 'sections' in profile) {
            const sections = profile.sections as Array<{
              fields?: unknown[];
              subsections?: Array<{ fields?: unknown[] }>;
            }>;
            for (const section of sections) {
              totalFields += section.fields?.length ?? 0;
              for (const sub of section.subsections ?? []) {
                totalFields += sub.fields?.length ?? 0;
              }
            }
          }

          const pct =
            totalFields > 0
              ? Math.round(((completedEntries ?? 0) / totalFields) * 100)
              : 0;

          return {
            ...(proj as unknown as Project),
            document_count: docCount ?? 0,
            conflict_count: conflictCount ?? 0,
            completion_pct: pct,
          };
        })
      );

      setProjects(withStats);
      setLoading(false);
    }

    loadProjects();
  }, [tenantId]);

  const filtered = searchQuery.trim()
    ? projects.filter(
        (p) =>
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (p.molecule_name?.toLowerCase().includes(searchQuery.toLowerCase()) ??
            false)
      )
    : projects;

  const canCreate = role === 'redactor' || role === 'admin';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl text-navy-900">Projects</h1>
          <p className="mt-1 text-sm text-navy-500">
            {projects.length} project{projects.length !== 1 ? 's' : ''}
          </p>
        </div>
        {canCreate && (
          <Button onClick={() => navigate('/projects/new')}>
            <Plus className="h-4 w-4" />
            New Project
          </Button>
        )}
      </div>

      {/* Search */}
      {projects.length > 0 && (
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
          <input
            type="text"
            placeholder="Search projects..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-navy-200 bg-white py-2.5 pl-10 pr-4 text-sm text-navy-900 placeholder:text-navy-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
      )}

      {/* Project grid */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-navy-200 border-t-teal-600" />
        </div>
      ) : filtered.length === 0 ? (
        <Card className="py-16 text-center">
          <FolderKanban className="mx-auto h-12 w-12 text-navy-300" />
          <p className="mt-4 text-navy-500">
            {searchQuery
              ? 'No projects match your search.'
              : 'No projects yet.'}
          </p>
          {canCreate && !searchQuery && (
            <Button className="mt-4" onClick={() => navigate('/projects/new')}>
              <Plus className="h-4 w-4" />
              Create your first project
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((project, i) => (
            <div
              key={project.id}
              className="animate-slide-up"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <ProjectCard
                project={project}
                documentCount={project.document_count}
                conflictCount={project.conflict_count}
                completionPct={project.completion_pct}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
