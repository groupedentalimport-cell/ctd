import { describe, it, expect } from 'vitest';
import {
  getCTDProfile,
  flattenSections,
  getRequiredFields,
  getAllFields,
} from '../../src/lib/ctd-profiles';

describe('CTD Profiles [M02]', () => {
  describe('getCTDProfile', () => {
    it('should return M3 sections for M3 + EMA', () => {
      const profile = getCTDProfile('M3', 'EMA');
      expect(profile.ctd_type).toBe('M3');
      expect(profile.authority).toBe('EMA');
      expect(profile.sections.length).toBeGreaterThan(0);

      const sectionCodes = profile.sections.map((s) => s.code);
      expect(sectionCodes).toContain('3.2.S');
      expect(sectionCodes).toContain('3.2.P');
    });

    it('should return M4 sections for M4 + FDA', () => {
      const profile = getCTDProfile('M4', 'FDA');
      expect(profile.ctd_type).toBe('M4');
      expect(profile.sections.length).toBeGreaterThan(0);

      const sectionCodes = profile.sections.map((s) => s.code);
      expect(sectionCodes).toContain('4.2');
    });

    it('should return M5 sections for M5 + EMA', () => {
      const profile = getCTDProfile('M5', 'EMA');
      expect(profile.ctd_type).toBe('M5');
      expect(profile.sections.length).toBeGreaterThan(0);

      const sectionCodes = profile.sections.map((s) => s.code);
      expect(sectionCodes).toContain('5.3');
    });
  });

  describe('flattenSections', () => {
    it('should flatten nested sections', () => {
      const profile = getCTDProfile('M3', 'EMA');
      const flat = flattenSections(profile.sections);

      // Should contain both parent and child sections
      const codes = flat.map((s) => s.code);
      expect(codes).toContain('3.2.S'); // parent
      expect(codes).toContain('3.2.S.1'); // child
      expect(codes).toContain('3.2.S.7'); // child
    });
  });

  describe('getRequiredFields', () => {
    it('should return field keys for required fields', () => {
      const profile = getCTDProfile('M3', 'EMA');
      const required = getRequiredFields(profile);

      expect(required.length).toBeGreaterThan(0);
      expect(required).toContain('3.2.S.1.nomenclature');
      expect(required).toContain('3.2.S.2.manufacturer_name');
    });
  });

  describe('getAllFields', () => {
    it('should return all fields with correct structure', () => {
      const profile = getCTDProfile('M3', 'EMA');
      const fields = getAllFields(profile);

      expect(fields.length).toBeGreaterThan(0);

      for (const field of fields) {
        expect(field.sectionCode).toBeTruthy();
        expect(field.fieldKey).toBeTruthy();
        expect(field.fullKey).toBe(`${field.sectionCode}.${field.fieldKey}`);
        expect(field.label).toBeTruthy();
        expect(typeof field.required).toBe('boolean');
      }
    });
  });
});
