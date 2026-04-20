import { describe, it, expect } from 'vitest';
import {
  buildGraphFromData,
  calculateReliabilityScore,
  serializeGraph,
  deserializeGraph,
} from '../../src/lib/knowledge/graphBuilder';
import type { Extraction, Conflict } from '../../src/types';

describe('Knowledge Graph Builder [M12]', () => {
  describe('calculateReliabilityScore', () => {
    it('should score high for DMF with high confidence', () => {
      const score = calculateReliabilityScore(0.95, 'dmf', '2024-01-01', true);
      expect(score).toBeGreaterThan(80);
    });

    it('should score low for other category with low confidence', () => {
      const score = calculateReliabilityScore(0.3, 'other', null, false);
      expect(score).toBeLessThan(40);
    });

    it('should weight DMF higher than other', () => {
      const dmfScore = calculateReliabilityScore(0.8, 'dmf', '2024-01-01', true);
      const otherScore = calculateReliabilityScore(0.8, 'other', '2024-01-01', true);
      expect(dmfScore).toBeGreaterThan(otherScore);
    });

    it('should weight recent documents higher', () => {
      const recentScore = calculateReliabilityScore(0.8, 'coa', '2024-06-01', true);
      const oldScore = calculateReliabilityScore(0.8, 'coa', '2019-01-01', true);
      expect(recentScore).toBeGreaterThan(oldScore);
    });
  });

  describe('buildGraphFromData', () => {
    it('should build a graph from extractions', () => {
      const extractions: Extraction[] = [
        {
          id: 'ext-1',
          tenant_id: 't-1',
          document_id: 'doc-1',
          project_id: 'proj-1',
          ctd_section: '3.2.S.1',
          field_key: 'nomenclature',
          extracted_value: 'Paracetamol',
          source_page: null,
          confidence_score: 0.95,
          llm_model: 'gemini',
          extracted_at: '2024-01-01',
        },
        {
          id: 'ext-2',
          tenant_id: 't-1',
          document_id: 'doc-2',
          project_id: 'proj-1',
          ctd_section: '3.2.S.1',
          field_key: 'nomenclature',
          extracted_value: 'Acetaminophen',
          source_page: null,
          confidence_score: 0.85,
          llm_model: 'gemini',
          extracted_at: '2024-01-02',
        },
      ];

      const docMap = new Map([
        ['doc-1', { id: 'doc-1', file_name: 'dmf.pdf', doc_category: 'dmf', uploaded_at: '2024-01-01' }],
        ['doc-2', { id: 'doc-2', file_name: 'coa.pdf', doc_category: 'coa', uploaded_at: '2024-01-02' }],
      ]);

      const graph = buildGraphFromData('proj-1', extractions, [], [], docMap);

      expect(graph.projectId).toBe('proj-1');
      expect(graph.stats.totalExtractions).toBe(2);
      expect(graph.stats.fieldsWithValues).toBe(1);
      expect(graph.stats.sectionsCovered).toContain('3.2.S.1');

      const node = graph.nodes.get('3.2.S.1.nomenclature');
      expect(node).toBeDefined();
      expect(node!.values).toHaveLength(2);
      expect(node!.bestValue).toBe('Paracetamol'); // DMF has higher category score
    });

    it('should apply conflict status', () => {
      const extractions: Extraction[] = [
        {
          id: 'ext-1',
          tenant_id: 't-1',
          document_id: 'doc-1',
          project_id: 'proj-1',
          ctd_section: '3.2.S.1',
          field_key: 'name',
          extracted_value: 'A',
          source_page: null,
          confidence_score: 0.9,
          llm_model: 'gemini',
          extracted_at: '2024-01-01',
        },
      ];

      const conflicts: Conflict[] = [
        {
          id: 'conf-1',
          tenant_id: 't-1',
          project_id: 'proj-1',
          ctd_section: '3.2.S.1',
          field_key: 'name',
          conflict_type: 'warning',
          extraction_ids: ['ext-1'],
          resolved: false,
          resolved_by: null,
          resolved_at: null,
          chosen_extraction_id: null,
        },
      ];

      const docMap = new Map([
        ['doc-1', { id: 'doc-1', file_name: 'test.pdf', doc_category: 'other', uploaded_at: '2024-01-01' }],
      ]);

      const graph = buildGraphFromData('proj-1', extractions, conflicts, [], docMap);

      const node = graph.nodes.get('3.2.S.1.name');
      expect(node!.conflictStatus).toBe('warning');
      expect(graph.stats.fieldsWithConflicts).toBe(1);
    });
  });

  describe('serializeGraph / deserializeGraph', () => {
    it('should round-trip a graph', () => {
      const extractions: Extraction[] = [
        {
          id: 'ext-1',
          tenant_id: 't-1',
          document_id: 'doc-1',
          project_id: 'proj-1',
          ctd_section: '3.2.S.1',
          field_key: 'test',
          extracted_value: 'hello',
          source_page: null,
          confidence_score: 0.9,
          llm_model: 'gemini',
          extracted_at: '2024-01-01',
        },
      ];

      const docMap = new Map([
        ['doc-1', { id: 'doc-1', file_name: 'test.pdf', doc_category: 'other', uploaded_at: '2024-01-01' }],
      ]);

      const original = buildGraphFromData('proj-1', extractions, [], [], docMap);
      const json = serializeGraph(original);
      const restored = deserializeGraph(json);

      expect(restored.projectId).toBe(original.projectId);
      expect(restored.stats.totalExtractions).toBe(original.stats.totalExtractions);
      expect(restored.nodes.size).toBe(original.nodes.size);

      const originalNode = original.nodes.get('3.2.S.1.test');
      const restoredNode = restored.nodes.get('3.2.S.1.test');
      expect(restoredNode!.bestValue).toBe(originalNode!.bestValue);
    });
  });
});
