import type {
  LLMProvider,
  ExtractionResult,
  ConflictResult,
  ExtractionItem,
} from '@/types/llm-provider';
import { fetchWithRetry, safeJsonParse } from '@/lib/llm/utils';
import { validateExtractionResponse, validateConflictResponse } from '@/lib/llm/schemas';

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

export class GeminiProvider implements LLMProvider {
  readonly name = 'gemini-1.5-flash';
  private apiKey: string;

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error('Gemini API key is required');
    }
    this.apiKey = apiKey;
  }

  async extractFromDocument(
    content: string,
    prompt: string
  ): Promise<ExtractionResult> {
    const url = `${GEMINI_API_URL}/gemini-1.5-flash:generateContent?key=${this.apiKey}`;

    const systemPrompt = `Tu es un expert en dossiers réglementaires pharmaceutiques CTD ICH M4.
Analyse ce fragment de document et extrais toutes les informations pertinentes pour remplir un dossier CTD.
Retourne UNIQUEMENT un JSON valide avec la structure suivante :
{
  "extractions": [
    {
      "ctd_section": "3.2.S.1.1",
      "field_key": "manufacturer_name",
      "extracted_value": "valeur extraite",
      "confidence": 0.95,
      "source_context": "phrase source dans le document"
    }
  ]
}
Ne retourne rien d'autre que ce JSON.`;

    const body = {
      contents: [
        {
          parts: [
            {
              text: `${systemPrompt}\n\n${prompt}\n\n---DOCUMENT---\n${content}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 8192,
        responseMimeType: 'application/json',
      },
    };

    // ← CORRECTION : Utiliser fetchWithRetry
    const response = await fetchWithRetry(
      () => fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
      { 
        maxRetries: 3, 
        baseDelay: 1000,
        onRetry: (attempt, error) => console.warn(`Gemini retry ${attempt}/3:`, error.message)
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini API error ${response.status}: ${errorText}`);
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
      usageMetadata?: { totalTokenCount?: number };
    };

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error('Empty response from Gemini');
    }

    // ← CORRECTION : Parsing sécurisé avec validation
    const parsed = validateExtractionResponse(
      safeJsonParse<{ extractions: ExtractionItem[] }>(text, { extractions: [] })
    );

    return {
      extractions: parsed.extractions ?? [],
      model: this.name,
      tokens_used: data.usageMetadata?.totalTokenCount,
    };
  }

  async detectConflicts(
    extractions: ExtractionItem[]
  ): Promise<ConflictResult> {
    if (extractions.length < 2) {
      return { conflicts: [] };
    }

    const url = `${GEMINI_API_URL}/gemini-1.5-flash:generateContent?key=${this.apiKey}`;

    const body = {
      contents: [
        {
          parts: [
            {
              text: `Tu es un expert en détection d'incohérences dans les dossiers réglementaires CTD.
Analyse ces extractions et identifie les conflits de données.
Retourne UNIQUEMENT un JSON valide :
{
  "conflicts": [
    {
      "field_key": "nom_du_champ",
      "ctd_section": "section",
      "values": [
        { "value": "valeur1", "source_document": "doc1", "confidence": 0.9 },
        { "value": "valeur2", "source_document": "doc2", "confidence": 0.8 }
      ],
      "severity": "warning"
    }
  ]
}
severity: "identical" si concordance, "warning" si divergence mineure, "blocking" si contradiction.

Extractions:
${JSON.stringify(extractions, null, 2)}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 8192,
        responseMimeType: 'application/json',
      },
    };

    const response = await fetchWithRetry(
      () => fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
      { maxRetries: 3, baseDelay: 1000 }
    );

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      return { conflicts: [] };
    }

    // ← CORRECTION : Parsing sécurisé
    return validateConflictResponse(
      safeJsonParse<ConflictResult>(text, { conflicts: [] })
    );
  }
}