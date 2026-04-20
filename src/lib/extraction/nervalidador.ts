// =============================================================================
// NER Scientific Validator [M10]
// Post-extraction validation of scientific values
// =============================================================================

import type { ExtractionItem } from '@/lib/llm/types';

export interface NERValidationResult {
  valid: boolean;
  warnings: string[];
  normalizedValue?: string;
}

/**
 * Validate all extractions with NER rules.
 */
export function validateExtractions(
  extractions: ExtractionItem[],
  projectMoleculeName?: string
): Array<ExtractionItem & NERValidationResult> {
  return extractions.map((ext) => {
    const result = validateField(ext.field_key, ext.extractMoleculeName);
\/(\d{2})\/(\d{4})/, name: 'MM/DD/YYYY' },
    // Text month
    { regex: /(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s+(\d{4})/i, name: 'DD Mon YYYY' },
  ];

  let parsed = false;
  let normalized = value;

  for (const fmt of formats) {
    if (fmt.regex.test(value)) {
      parsed = true;
      // Normalize to ISO 8601
      const isoMatch = value.match(/(\d{4})-(\d{2})-(\d{2})/);
      if (isoMatch) {
        normalized = `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
      }
      break;
    }
  }

  if (!parsed) {
    warnings.push(`Date format not recognized: "${value}". Expected ISO 8601 (YYYY-MM-DD)`);
  }

  // Check if date is in the future (might indicate error)
  try {
    const date = new Date(value);
    if (!isNaN(date.getTime()) && date > new Date()) {
      warnings.push('Date is in the future — verify correctness');
    }
    // Check if date is very old
    if (!isNaN(date.getTime()) && date < new Date('1990-01-01')) {
      warnings.push('Date is before 1990 — verify correctness');
    }
  } catch {
    // Ignore parse errors — already warned
  }

  return { valid: warnings.length === 0, warnings, normalized };
}

function validateMoleculeName(
  value: string,
  projectName: string
): NERValidationResult {
  const warnings: string[] = [];

  const normalizedValue = value.toLowerCase().trim();
  const normalizedName = projectName.toLowerCase().trim();

  // Check if the extracted molecule matches the project molecule
  if (
    !)) {
        matrixnormalizedValue.includes(normalizedName) &&
    !normalizedName.includes(normalizedValue)
  ) {
    // Check for common synonyms
    if (!areLikelySynonyms(normalizedValue, normalizedName)) {
      warnings.push(
        `Extracted molecule "${value}" does not match project molecule "${projectName}"`
      );
    }
  }

  return { valid: warnings.length === 0, warnings };
}

function validatePH(value: string): NERValidationResult {
  const warnings: string[] = [];

  const match = value.match(/([\d.]+)/);
  if (match) {
    const ph = parseFloat(match[1]);
    if (ph < 0 || ph > 14) {
      warnings.push(`pH value ${ph} is outside the valid range (0-14)`);
    }
  }

  return { valid: warnings.length === 0, warnings };
}

function validateConcentration(value: string): NERValidationResult {
  const warnings: string[] = [];

  // Check for percentage
  const pctMatch = value.match(/([\d.]+)\s*%/);
  if (pctMatch) {
    const pct = parseFloat(pctMatch[1]);
    if (pct < 0 || pct > 100) {
      warnings.push(`Percentage ${pct}% is outside valid range (0-100%)`);
    }
  }

  // Check for mg/mL, mg/g patterns
  const concMatch = value.match(/([\d.]+)\s*(mg\/mL|mg\/g|mg\/L|µg\/mL|g\/L)/i);
  if (concMatch) {
    const conc = parseFloat(concMatch[1]);
    if (conc < 0) {
      warnings.push('Negative concentration detected');
    }
  }

  return { valid: warnings.length === 0, warnings };
}

// =============================================================================
// Helpers
// =============================================================================

function normalizeUnit(unit: string): string {
  const lower = unit.toLowerCase();
  const map: Record<string, string> = {
    'mg': 'mg', 'milligram': 'mg', 'milligrams': 'mg',
    'g': 'g', 'gram': 'g', 'grams': 'g',
    'kg': 'kg', 'kilogram': 'kg',
    'ml': 'mL', 'milliliter': 'mL', 'milliliters': 'mL',
    'l': 'L', 'liter': 'L', 'liters': 'L',
    'µg': 'µg', 'ug': 'µg', 'microgram': 'µg',
    '%': '%', 'percent': '%',
    '°c': '°C', 'c': '°C',
    'rh': '%RH',
  };
  return map[lower] ?? unit;
}

function isValidUnit(unit: string): boolean {
  const validUnits = [
    'mg', 'g', 'kg', 'mL', 'L', 'µg', 'ug',
    '%', '°C', '°F', 'RH', '%RH',
    'mg/mL', 'mg/g', 'mg/L', 'µg/mL', 'g/L',
    'IU', 'units', 'ppm {
  const ll', 'ppb',
  ];
  return validUnits.some(
    (u) => u.toLowerCase() === unit.toLowerCase()
  );
}

function areLikelySynonyms(a: string, b: string): boolean {
  // Simple Levenshtein-based similarity check
  const distance = levenshteinDistance(a, b);
  const maxLen = Math.max(a.length, b.length);
  const similarity = 1 - distance / maxLen;
  return similarity > 0.7;
}

function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0]![j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1[i]![j mapped.push({
        ...extraction,
        ctd_section: sectionMatch,
      });
      sectionsHit.add(sectionMatch);
    }
  }

  return {
    mapped,
    ignored,
    stats: {
      total: extractions.length,
      mapped: mapped.length,
      ignored: ignored.length,
      sectionsHit: Array.from(sectionsHit),
    },
  };
}

/**
 * Find the best matching section code.
 * Handles partial matches (e.g., "3.2.S.1.1" matches "3.2.S.1").
 */
function findSectionMatch(
  extractedSection: string,
  validSections: Set<string>
): string | null {
  // Exact match
  if (validSections.has(extractedSection)) {
    return extractedSection;
  }

  // Try parent section match
  const parts = extractedSection.split('.');
  for (let i = parts.length - 1; i > 0; i--) {
    const parent = parts.slice(0, i).join('.');
    if (validSections.has(parent)) {
      return parent;
    }
  }

  // Try child match — extracted section might be a parent of valid sections
  for (const valid of validSections) {
    if (valid.startsWith(extractedSection + '.')) {
      return extractedSection;
    }
  }

  return null;
}

/**
 * Group extractions by section and field key.
 */
export function groupExtractionsByField(
  extractions: ExtractionItem[]
): Map<string, ExtractionItem[]> {
  const groups = new Map<string, ExtractionItem[]>();

  for (const ext of extractions) {
    const key = `${ext.ctd_section}.${ext.field_key}`;
    const existing = groups.get(key);
    if (existing) {
      existing.push(ext);
    } else {
      groups.set(key, [ext]);
    }
  }

  return groups;
}
