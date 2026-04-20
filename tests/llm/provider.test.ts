import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GeminiProvider } from '../../src/lib/llm/GeminiProvider';
import { OllamaProvider } from '../../src/lib/llm/OllamaProvider';
import { resetLLMProvider } from '../../src/lib/llm';

describe('LLMProvider Abstraction [M24]', () => {
  beforeEach(() => {
    resetLLMProvider();
  });

  describe('GeminiProvider', () => {
    it('should instantiate with valid API key', () => {
      const provider = new GeminiProvider('test-key');
      expect(provider.name).toBe('gemini-1.5-flash');
    });

    it('should throw without API key', () => {
      expect(() => new GeminiProvider('')).toThrow('Gemini API key is required');
    });

    it('should return empty conflicts for less than 2 extractions', async () => {
      const provider = new GeminiProvider('test-key');
      const result = await provider.detectConflicts([]);
      expect(result.conflicts).toHaveLength(0);
    });
  });

  describe('OllamaProvider', () => {
    it('should instantiate with base URL and model', () => {
      const provider = new OllamaProvider('http://localhost:11434', 'llama3');
      expect(provider.name).toBe('ollama');
    });

    it('should return empty conflicts for less than 2 extractions', async () => {
      const provider = new OllamaProvider('http://localhost:11434', 'llama3');
      const result = await provider.detectConflicts([]);
      expect(result.conflicts).toHaveLength(0);
    });
  });

  describe('Factory', () => {
    it('should throw for unknown provider', async () => {
      vi.stubEnv('VITE_LLM_PROVIDER', 'unknown');
      const { getLLMProvider } = await import('../../src/lib/llm');
      expect(() => getLLMProvider()).toThrow('Unknown LLM provider');
    });
  });
});
