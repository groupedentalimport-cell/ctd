import { describe, it, expect } from 'vitest';
import { formatFileSize, getFileExtension, extensionToFileType } from '../../src/lib/crypto';

describe('Crypto Utilities [M04]', () => {
  describe('formatFileSize', () => {
    it('should format 0 bytes', () => {
      expect(formatFileSize(0)).toBe('0 B');
    });

    it('should format kilobytes', () => {
      expect(formatFileSize(1024)).toBe('1 KB');
    });

    it('should format megabytes', () => {
      expect(formatFileSize(5 * 1024 * 1024)).toBe('5 MB');
    });

    it('should format gigabytes', () => {
      expect(formatFileSize(1.5 * 1024 * 1024 * 1024)).toBe('1.5 GB');
    });
  });

  describe('getFileExtension', () => {
    it('should extract extension', () => {
      expect(getFileExtension('report.pdf')).toBe('pdf');
      expect(getFileExtension('data.CSV')).toBe('csv');
      expect(getFileExtension('noext')).toBe('noext');
    });
  });

  describe('extensionToFileType', () => {
    it('should map known extensions', () => {
      expect(extensionToFileType('pdf')).toBe('pdf');
      expect(extensionToFileType('docx')).toBe('docx');
      expect(extensionToFileType('xlsx')).toBe('xlsx');
      expect(extensionToFileType('csv')).toBe('csv');
      expect(extensionToFileType('txt')).toBe('txt');
    });

    it('should return null for unknown extensions', () => {
      expect(extensionToFileType('exe')).toBeNull();
      expect(extensionToFileType('zip')).toBeNull();
      expect(extensionToFileType('')).toBeNull();
    });
  });
});
