import { describe, it, expect } from 'vitest';
import {
  buildExtractionPrompt,
  buildSystemPrompt,
  buildFullPrompt,
} from '../../src/lib/extraction/prompts';

describe('Extraction Prompts [M11]', () => {
  describe('buildSystemPrompt', () => {
    it('should return a system prompt containing JSON structure', () => {
      const prompt = buildSystemPrompt();
      expect(prompt).toContain('ctd_section');
      expect(prompt).toContain('field_key');
      expect(prompt).toContain('extracted_value');
      expect(prompt).toContain('confidence');
      expect(prompt).toContain('source_context');
    });
  });

  describe('buildExtractionPrompt', () => {
    it('should return category-specific prompt for dmf', () => {
      const prompt = buildExtractionPrompt('dmf');
      expect(prompt).toContain('Drug Master File');
    });

    it('should return category-specific prompt for stability', () => {
      const prompt = buildExtractionPrompt('stability');
      expect(prompt).toContain('stabilité');
    });

    it('should return default prompt for null category', () => {
      const prompt = buildExtractionPrompt(null);
      expect(prompt).toContain('CTD');
    });

    it('should return default prompt for unknown category', () => {
      const prompt = buildExtractionPrompt('unknown' as 'dmf');
      expect(prompt).toContain('CTD');
    });
  });

  describe('buildFullPrompt', () => {
    it('should combine category prompt and document content', () => {
      const full = buildFullPrompt('coa', 'Test document content here');
      expect(full).toContain('Certificat d\'Analyse');
      expect(full).toContain('---DOCUMENT---');
      expect(full).toContain('Test document content here');
    });
  });
});
