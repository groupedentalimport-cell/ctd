import type {
  LLMProvider,
  ExtractionResult,
  ConflictResult,
  ExtractionItem,
} from '@/types/llm-provider';
import { fetchWithRetry, safeJsonParse } from '@/lib/llm/utils';
import { validateExtractionResponse, validateConflictResponse } from '@/lib/llm/schemas';

export class OllamaProvider implements LLMProvider {
  readonly name = 'ollama';
  private baseUrl: string;
  private model: string;

  constructor(baseUrl: string, model: string) {
    this.baseUrl = baseUrl;
    this.model = model;
  }

  async extractFromDocument(
    content: string,
    prompt: string
  ): Promise<ExtractionResult> {
    const url = `${this.baseUrl}/api/generate`;

    const systemPrompt = `Tu es un expert en dossiers réglementaires pharmaceutiques CTD ICH M4.
Analyse ce fragment de document et extrais toutes les informations pertinentes.
Retourne UNIQUEMENT un JSON valide.`;

    // ← CORRECTION : Utiliser fetchWithRetry
    const response = await fetchWithRetry(
      () => fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.model,
          system: systemPrompt,
          prompt: `${prompt}\n\n---DOCUMENT---\n${content}`,
          stream: false,
          format: 'json',
        }),
      }),
      { maxRetries: 3, baseDelay: 1000 }
    );

    if (!response.ok) {
      throw new Error(`Ollama error: ${response.status}`);
    }

    const data = (await response.json()) as {
      response: string;
      eval_count?: number;
    };

    // ← CORRECTION : Parsing sécurisé
    const parsed = validateExtractionResponse(
      safeJsonParse<{ extractions: ExtractionItem[] }>(data.response, { extractions: [] })
    );

    return {
      extractions: parsed.extractions ?? [],
      model: `${this.name}:${this.model}`,
      tokens_used: data.eval_count,
    };
  }

  async detectConflicts(
    extractions: ExtractionItem[]
  ): Promise<ConflictResult> {
    if (extractions.length < 2) {
      return { conflicts: [] };
    }

    const url = `${this.baseUrl}/api/generate`;

    const response = await fetchWithRetry(
      () => fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.model,
          system: 'Tu es un expert en détection d\'incohérences CTD. Retourne UNIQUEMENT un JSON.',
          prompt: `Identifie les conflits dans ces extractions:\n${JSON.stringify(extractions)}`,
          stream: false,
          format: 'json',
        }),
      }),
      { maxRetries: 3, baseDelay: 1000 }
    );

    if (!response.ok) {
      throw new Error(`Ollama error: ${response.status}`);
    }

    const data = (await response.json()) as { response: string };

    // ← CORRECTION : Parsing sécurisé avec fallback
    return validateConflictResponse(
      safeJsonParse<ConflictResult>(data.response, { conflicts: [] })
    );
  }
}