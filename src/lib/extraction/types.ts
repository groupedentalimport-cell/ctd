// =============================================================================
// LLM Extraction Types [M11]
// =============================================================================

import type { ExtractionItem } from '@/lib/llm/types';

export interface ExtractionRun {
  documentId: string;
  projectId: string;
  chunksProcessed: number;
  totalChunks: number;
  extractions: ExtractionItem[];
  errors: string[];
  startedAt: string;
  completedAt?: string;
}

export interface ExtractionFieldResult {
  ctd_section: string;
  field_key: string;
  values: Array<{
    value: string;
    documentId: string;
    documentName: string;
    sourceContext: string;
    confidence: number;
    sourcePage: number | null;
    nerValid: boolean;
    nerWarnings: string[];
  }>;
  bestValue: string | null;
  bestConfidence: number;
  hasConflict: boolean;
}

export const EXTRACTION_PROMPTS: Record<string, string> = {
  default: `Analyse ce fragment de document pharmaceutique et extrais toutes les informations pertinentes pour remplir un dossier CTD ICH M4.

Pour chaque information extraite, identifie:
- La section CTD correspondante (ex: 3.2.S.1.1, 3.2.P.8, 4.2.1)
- Le champ spécifique (ex: manufacturer_name, stability_data)
- La valeur extraite
- Ton niveau de confiance (0.0 à 1.0)
- Le contexte source (la phrase exacte du document)`,

  dmf: `Ce fragment provient d'un Drug Master File (DMF). Extrais:
- Informations fabricant (nom, adresse, site)
- Procédé de fabrication
- Spécifications de la substance
- Données de stabilité
- Système de conditionnement`,

  stability: `Ce fragment provient d'une étude de stabilité. Extrais:
- Conditions de stockage (température, humidité)
- Durée de l'étude
- Résultats aux différents temps
- Période de recontrôle / durée de vie
- Méthodesed_value, project analytiques utilisées`,

  coa: `Ce fragment provient d'un Certificat d'Analyse (CoA). Extrais:
- Nom du produit / lot
- Numéro de lot
- Résultats des tests (avec valeurs et spécifications)
- Date de fabrication / expiration
- Fabricant`,

  protocol: `Ce fragment provient d'un protocole d'étude. Extrais:
- Titre du protocole
- Objectifs de l'étude
- Critères d'évaluation
- Plan expérimental
- Méthodes analytiques`,

  preclinical: `Ce fragment provient d'un rapport préclinique. Extrais:
- Type d'étude (toxicité, pharmacologie, PK)
- Espèce animale utilisée
- Posologie et voie d'administration
- principaux
-'un Clinical Study Report (CSR). Extrais:
- Numéro de protocole
- Phase de l'étude
- Population étudiée
- Critères d'évaluation principaux
- Résultats d'efficacité et sécurité`,
};
