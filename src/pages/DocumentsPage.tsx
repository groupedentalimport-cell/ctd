import React, { useState, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Upload, Search, Filter, Trash2, RefreshCw, Eye, MoreVertical,
  FileText, AlertTriangle,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useDocuments } from '@/hooks/useDocuments';
import { useAuditLog } from '@/hooks/useAuditLog';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { DocCategoryBadge } from '@/components/documents/DocCategoryBadge';
import { DocStatusBadge } from '@/components/documents/DocStatusBadge';
import { getSignedUrl } from '@/lib/storage';
import type { DocCategory } from '@/types';

const CATEGORY_OPTIONS: Array<{ value: DocCategory; label: string }> = [
  { value: 'dmf', label: 'Drug Master File (DMF)' },
  { value: 'stability', label: 'Stability Study' },
  { value: 'coa', label: 'Certificate of Analysis (CoA)' },
  { value: 'protocol', label: 'Protocol' },
  { value: 'preclinical', label: 'Preclinical Report' },
  { value: 'csr', label: 'Clinical Study Report (CSR)' },
  { value: 'other', label: 'Other' },
];

export function DocumentsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { role } = useAuth();
  const { log } = useAuditLog();
  const { documents, loading, fetchDocuments, updateCategory, deleteDocument } = useDocuments(projectId);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [qualifyingDoc, setQualifyingDoc] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('other');
  const [qualifying, setQualifying] = useState(false);
  const [deletingDoc, setDeletingDoc] = useState<{ id: string; name: string; path: string } | null>(null);

  const filtered = useMemo(() => {
    let result = documents;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((d) => d.file_name.toLowerCase().includes(q));
    }
    if (filterCategory !== 'all') result = result.filter((d) => d.doc_category === filterCategory);
    if (filterStatus !== 'all') result = result.filter((d) => d.status === filterStatus);
    return result;
  }, [documents, searchQuery, filterCategory, filterStatus]);

  const hashGroups = useMemo(() => {
    const groups: Record<string, number> = {};
    for (const doc of documents) {
      if (doc.file_hash) groups[doc.file_hash] = (groups[doc.file_hash] ?? 0) + 1;
    }
    return groups;
  }, [documents]);

  const handleQualify = async () => {
    if (!qualifyingDoc) return;
    setQualifying(true);
    const success = await updateCategory(qualifyingDoc, selectedCategory, true);
    if (success) {
      await log({ action: 'update', entityType: 'document', entityId: qualifyingDoc, projectId, newValue: { doc_category: selectedCategory, doc_category_confirmed: true } });
    }
    setQualifying(false);
    setQualifyingDoc(null);
  };

  const handleDelete = async () => {
    if (!deletingDoc) return;
    const success = await deleteDocument(deletingDoc.id, deletingDoc.path);
    if (success) {
      await log({ action: 'delete', entityType: 'document', entityId: deletingDoc.id, projectId, oldValue: { file_name: deletingDoc.name } });
    }
    setDeletingDoc(null);
  };

  const handleView = async (doc: typeof documents[0]) => {
    const url = await getSignedUrl(doc.file_path);
    if (url) window.open(url, '_blank');
  };

  const handleReExtract = async (docId: string) => {
    await supabase.from('documents').update({ status: 'uploaded' }).eq('id', docId);
    await log({ action: 'update', entityType: 'document', entityId: docId, projectId, newValue: { status: 'uploaded', reason: 're-extraction requested' } });
    fetchDocuments();
  };

  const canManage = role === 'redactor' || role === 'admin';

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-navy-200 border-t-teal-600" /></div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <Link to={`/projects/${projectId}`} className="mb-3 inline-flex items-center gap-1 text-sm text-navy-400 hover:text-navy-600">
          <ArrowLeft className="h-4 w-4" /> Back to project
        </Link>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="font-display text-3xl text-navy-900">Documents</h1>
            <p className="mt-1 text-sm text-navy-500">{documents.length} document{documents.length !== 1 ? 's' : ''} in this project</p>
          </div>
          {canManage && (
            <Button onClick={() => navigate(`/projects/${projectId}/upload`)}>
              <Upload className="h-4 w-4" /> Upload
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
          <input type="text" placeholder="Search documents..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full rounded-lg border border-navy-200 bg-white py-2.5 pl-10 pr-4 text-sm text-navy-900 placeholder:text-navy-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500" />
        </div>
        <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-sm text-navy-700 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="all">All categories</option>
          {CATEGORY_OPTIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-sm text-navy-700 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="all">All statuses</option>
          <option value="uploaded">Uploaded</option>
          <option value="parsed">Parsed</option>
          <option value="extracted">Extracted</option>
          <option value="error">Error</option>
        </select>
      </div>

      {/* Duplicate warnings */}
      {Object.values(hashGroups).some((count) => count > 1) && (
        <div className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
          <AlertTriangle className="h-5 w-5 flex-shrink-0 text-amber-500" />
          <p className="text-sm text-amber-700"><strong>Duplicate files detected.</strong> Some documents share the same content hash.</p>
        </div>
      )}

      {/* Document table */}
      {filtered.length === 0 ? (
        <Card className="py-16 text-center">
          <FileText className="mx-auto h-12 w-12 text-navy-300" />
          <p className="mt-4 text-navy-500">{searchQuery || filterCategory !== 'all' || filterStatus !== 'all' ? 'No documents match your filters.' : 'No documents uploaded yet.'}</p>
          {canManage && !searchQuery && filterCategory === 'all' && filterStatus === 'all' && (
            <Button className="mt-4" onClick={() => navigate(`/projects/${projectId}/upload`)}><Upload className="h-4 w-4" /> Upload first document</Button>
          )}
        </Card>
      ) : (
        <Card padding="none">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-navy-100 bg-navy-50/30">
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-navy-500">File</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-navy-500">Category</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-navy-500">Status</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-navy-500">Size</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-navy-500">Uploaded</th>
                  <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-navy-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-50">
                {filtered.map((doc) => {
                  const isDuplicate = doc.file_hash && (hashGroups[doc.file_hash] ?? 0) > 1;
                  return (
                    <tr key={doc.id} className={`transition-colors hover:bg-teal-50/20 ${isDuplicate ? 'bg-amber-50/30' : ''}`}>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <FileText className="h-4 w-4 flex-shrink-0 text-navy-400" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-navy-800">{doc.file_name}</p>
                            {isDuplicate && <p className="text-xs text-amber-600">Duplicate detected</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4"><DocCategoryBadge category={doc.doc_category} confirmed={doc.doc_category_confirmed} /></td>
                      <td className="px-5 py-4"><DocStatusBadge status={doc.status} /></td>
                      <td className="px-5 py-4 text-sm text-navy-500 font-mono">{doc.file_type?.toUpperCase()}</td>
                      <td className="px-5 py-4 text-sm text-navy-500">{new Date(doc.uploaded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                      <td className="px-5 py-4 text-right">
                        <div className="relative inline-block">
                          <button onClick={() => setMenuOpenId(menuOpenId === doc.id ? null : doc.id)} className="rounded-lg p-1.5 text-navy-400 transition-colors hover:bg-navy-100 hover:text-navy-700"><MoreVertical className="h-4 w-4" /></button>
                          {menuOpenId === doc.id && (
                            <div className="absolute right-0 top-full z-20 mt-1 w-52 rounded-lg border border-navy-100 bg-white py-1 shadow-lg animate-scale-in">
                              <button onClick={() => { handleView(doc); setMenuOpenId(null); }} className="flex w-full items-center gap-2 px-4 py-2 text-sm text-navy-700 hover:bg-navy-50"><Eye className="h-3.5 w-3.5" /> View file</button>
                              {canManage && !doc.doc_category_confirmed && (
                                <button onClick={() => { setQualifyingDoc(doc.id); setSelectedCategory(doc.doc_category ?? 'other'); setMenuOpenId(null); }} className="flex w-full items-center gap-2 px-4 py-2 text-sm text-navy-700 hover:bg-navy-50"><Filter className="h-3.5 w-3.5" /> Qualify document</button>
                              )}
                              {canManage && doc.status === 'error' && (
                                <button onClick={() => { handleReExtract(doc.id); setMenuOpenId(null); }} className="flex w-full items-center gap-2 px-4 py-2 text-sm text-navy-700 hover:bg-navy-50"><RefreshCw className="h-3.5 w-3.5" /> Re-run extraction</button>
                              )}
                              {canManage && (
                                <button onClick={() => { setDeletingDoc({ id: doc.id, name: doc.file_name, path: doc.file_path }); setMenuOpenId(null); }} className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"><Trash2 className="h-3.5 w-3.5" /> Delete</button>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Qualification Modal */}
      <Modal open={!!qualifyingDoc} onClose={() => setQualifyingDoc(null)} title="Qualify Document">
        <div className="space-y-5">
          <p className="text-sm text-navy-600">Confirm or change the document category before launching extraction.</p>
          <div>
            <label className="mb-2 block text-sm font-medium text-navy-700">Document Category</label>
            <div className="grid gap-2 sm:grid-cols-2">
              {CATEGORY_OPTIONS.map((opt) => (
                <button key={opt.value} type="button" onClick={() => setSelectedCategory(opt.value)} className={`rounded-lg border px-4 py-2.5 text-left text-sm transition-all ${selectedCategory === opt.value ? 'border-teal-500 bg-teal-50 font-medium text-teal-700' : 'border-navy-100 text-navy-600 hover:border-navy-200'}`}>{opt.label}</button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setQualifyingDoc(null)}>Cancel</Button>
            <Button onClick={handleQualify} loading={qualifying}>Confirm Category</Button>
          </div>
        </div>
      </Modal>

      {/* Delete confirmation */}
      <Modal open={!!deletingDoc} onClose={() => setDeletingDoc(null)} title="Delete Document">
        <div className="space-y-4">
          <p className="text-sm text-navy-600">Are you sure you want to delete <strong>{deletingDoc?.name}</strong>? This action cannot be undone.</p>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setDeletingDoc(null)}>Cancel</Button>
            <Button variant="danger" onClick={handleDelete}>Delete</Button>
          </div>
        </div>
      </Modal>

      {menuOpenId && <div className="fixed inset-0 z-10" onClick={() => setMenuOpenId(null)} />}
    </div>
  );
}