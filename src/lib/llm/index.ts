import type { LLMProvider } from './types';
import { GeminiProvider } from './GeminiProvider';
import { OllamaProvider } from './OllamaProvider';

export type { LLMProvider, ExtractionResult, ConflictResult, ExtractionItem } from './types';

let cachedProvider: LLMProvider | null = null;

export function getLLMProvider(): LLMProvider {
  if (cachedProvider) return cachedProvider;

  const providerName = (import.meta.env.VITE_LLM_PROVIDER as string) ?? 'gemini';

  switch (providerName) {
    case 'gemini': {
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string;
      if (!apiKey) {
        throw new Error('VITE_GEMINI_API_KEY is required for Gemini provider');
      }
      cachedProvider = new GeminiProvider(apiKey);
      break;
    }
    case 'ollama': {
      const baseUrl = (import.meta.env.VITE_OLLAMA_BASE_URL as string) ?? 'http://localhost:11434';
      const model = (import.meta.env.VITE_OLLAMA_MODEL as string) ?? 'llama3';
      cachedProvider = new OllamaProvider(baseUrl, model);
      break;
    }
    default:
      throw new Error(`Unknown LLM provider: ${providerName}`);
  }

  return cachedProvider;
}

export function resetLLMProvider(): void {
  cachedProvider = null;
}
