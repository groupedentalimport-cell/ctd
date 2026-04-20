import { describe, it, expect } from 'vitest';
import type { ExtractionItem } from '../../src/lib/llm/types';

describe('Extractor Types [M11]', () => {
  it('should have correct ExtractionItem shape', () => {
    const item: ExtractionItem = {
      ctd_section: '3.2.S.1',
      field_key: 'test',
      extracted_value: 'value',
      confidence: 0.95,
      source_context: 'context',
    };

    expect(item.ctd_section).toBe('3.2.S.1');
    expect(item.confidence).toBeGreaterThan(0);
    expect(item.confidence).toBeLessThanOrEqual(1);
  });
});
