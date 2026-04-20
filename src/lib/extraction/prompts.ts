// =============================================================================
// Extraction Prompt Builder [M11]
// =============================================================================

import type { DocCategory } from '@/types';
import { EXTRACTION_PROMPTS } from './types';

/**
 * Build the extraction prompt for a specific document category.
 */
export function buildExtractionPrompt(category: DocCategory | null): string {
  if (category && category in EXTRACTION_PROMPTS) {
    return EXTRACTION_PROMPTS[category];
  }
  return EXTRACTION_PROMPTS.default;
}

/**
 * Build the system instruction for structured JSON extraction.
 */
export function buildSystemPrompt(): string {
  return `Tu es un expert en dossiers réglementaires pharmaceutiques CTD ICH M4.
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
Règles:
- ctd_section doit être un code CTD valide (ex: 3.2.S.1, 3.2.P.8, 4.2.1, 5.3.1)
- field_key doit décrire précisément le type d'information
- extracted_value doit être la valeur exacte trouvée
- confidence entre 0.0 et 1.0
- source_context est la phrase ou le passage source
- Ne retourne rien d'autre que ce JSON`;
}

/**
 * Build the full prompt combining system + category-specific + document content.
 */
export function buildFullPrompt(
  category: DocCategory | null,
  documentContent: string
): string {
  const categoryPrompt = buildExtractionPrompt(category);
  return `${categoryPrompt}

---DOCUMENT---
${documentContent}`;
}
