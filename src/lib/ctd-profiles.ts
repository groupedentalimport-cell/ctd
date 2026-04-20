// =============================================================================
// CTD Section Profiles [M02]
// Mapping: ctd_type + regulatory_authority → active sections
// =============================================================================

import type { CTDType, RegulatoryAuthority, CTDSectionProfile, CTDSection } from '@/types';

// =============================================================================
// Section Definitions
// =============================================================================

const M3_SECTIONS: CTDSection[] = [
  {
    code: '3.2.S',
    title: 'Drug Substance',
    fields: [],
    subsections: [
      {
        code: '3.2.S.1',
        title: 'General Information',
        fields: [
          { key: 'nomenclature', label: 'Nomenclature', type: 'text', required: true },
          { key: 'structure', label: 'Structure', type: 'text', required: true },
          { key: 'general_properties', label: 'General Properties', type: 'textarea', required: true },
        ],
      },
      {
        code: '3.2.S.2',
        title: 'Manufacture',
        fields: [
          { key: 'manufacturer_name', label: 'Manufacturer Name', type: 'text', required: true },
          { key: 'manufacturer_address', label: 'Manufacturer Address', type: 'text', required: true },
          { key: 'manufacturing_process', label: 'Manufacturing Process Description', type: 'textarea', required: true },
          { key: 'batch_formula', label: 'Batch Formula', type: 'textarea', required: false },
        ],
      },
      {
        code: '3.2.S.3',
        title: 'Characterisation',
        fields: [
          { key: 'elucidation_of_structure', label: 'Elucidation of Structure', type: 'textarea', required: true },
          { key: 'impurities', label: 'Impurities', type: 'textarea', required: true },
        ],
      },
      {
        code: '3.2.S.4',
        title: 'Control of Drug Substance',
        fields: [
          { key: 'specification', label: 'Specification', type: 'textarea', required: true },
          { key: 'analytical_procedures', label: 'Analytical Procedures', type: 'textarea', required: true },
          { key: 'validation_of_analytical_procedures', label: 'Validation of Analytical Procedures', type: 'textarea', required: true },
          { key: 'batch_analyses', label: 'Batch Analyses', type: 'textarea', required: true },
          { key: 'justification_of_specification', label: 'Justification of Specification', type: 'textarea', required: false },
        ],
      },
      {
        code: '3.2.S.5',
        title: 'Reference Standards',
        fields: [
          { key: 'reference_standards_info', label: 'Reference Standards Information', type: 'textarea', required: true },
        ],
      },
      {
        code: '3.2.S.6',
        title: 'Container Closure System',
        fields: [
          { key: 'container_closure_description', label: 'Container Closure Description', type: 'textarea', required: true },
        ],
      },
      {
        code: '3.2.S.7',
        title: 'Stability',
        fields: [
          { key: 'stability_protocol', label: 'Stability Protocol Summary', type: 'textarea', required: true },
          { key: 'stability_data', label: 'Stability Data Summary', type: 'textarea', required: true },
          { key: 'storage_conditions', label: 'Storage Conditions', type: 'text', required: true },
          { key: 'retest_period', label: 'Retest Period / Shelf Life', type: 'text', required: true },
        ],
      },
    ],
  },
  {
    code: '3.2.P',
    title: 'Drug Product',
    fields: [],
    subsections: [
      {
        code: '3.2.P.1',
        title: 'Description and Composition',
        fields: [
          { key: 'dosage_form', label: 'Dosage Form', type: 'text', required: true },
          { key: 'composition', label: 'Composition', type: 'textarea', required: true },
        ],
      },
      {
        code: '3.2.P.2',
        title: 'Pharmaceutical Development',
        fields: [
          { key: 'formulation_development', label: 'Formulation Development', type: 'textarea', required: true },
          { key: 'overages', label: 'Overages', type: 'text', required: false },
        ],
      },
      {
        code: '3.2.P.3',
        title: 'Manufacture',
        fields: [
          { key: 'product_manufacturer', label: 'Product Manufacturer', type: 'text', required: true },
          { key: 'batch_formula_product', label: 'Batch Formula', type: 'textarea', required: true },
          { key: 'manufacturing_process_product', label: 'Manufacturing Process', type: 'textarea', required: true },
        ],
      },
      {
        code: '3.2.P.4',
        title: 'Control of Excipients',
        fields: [
          { key: 'excipient_specifications', label: 'Excipient Specifications', type: 'textarea', required: true },
        ],
      },
      {
        code: '3.2.P.5',
        title: 'Control of Drug Product',
        fields: [
          { key: 'product_specification', label: 'Product Specification', type: 'textarea', required: true },
          { key: 'product_analytical_procedures', label: 'Analytical Procedures', type: 'textarea', required: true },
          { key: 'product_batch_analyses', label: 'Batch Analyses', type: 'textarea', required: true },
        ],
      },
      {
        code: '3.2.P.6',
        title: 'Reference Standards',
        fields: [
          { key: 'product_reference_standards', label: 'Reference Standards', type: 'textarea', required: false },
        ],
      },
      {
        code: '3.2.P.7',
        title: 'Container Closure System',
        fields: [
          { key: 'product_container_closure', label: 'Container Closure Description', type: 'textarea', required: true },
        ],
      },
      {
        code: '3.2.P.8',
        title: 'Stability',
        fields: [
          { key: 'product_stability_protocol', label: 'Stability Protocol', type: 'textarea', required: true },
          { key: 'product_stability_data', label: 'Stability Data', type: 'textarea', required: true },
          { key: 'product_storage_conditions', label: 'Storage Conditions', type: 'text', required: true },
          { key: 'product_shelf_life', label: 'Shelf Life', type: 'text', required: true },
        ],
      },
    ],
  },
  {
    code: '3.2.A',
    title: 'Appendices',
    fields: [
      { key: 'facilities_equipment', label: 'Facilities and Equipment', type: 'textarea', required: false },
      { key: 'adventitious_agents', label: 'Adventitious Agents Safety', type: 'textarea', required: false },
    ],
  },
  {
    code: '3.2.R',
    title: 'Regional Information',
    fields: [
      { key: 'regional_specific', label: 'Regional Specific Information', type: 'textarea', required: false },
    ],
  },
];

const M4_SECTIONS: CTDSection[] = [
  {
    code: '4.2',
    title: 'Study Reports',
    fields: [],
    subsections: [
      {
        code: '4.2.1',
        title: 'Pharmacology',
        fields: [
          { key: 'primary_pharmacodynamics', label: 'Primary Pharmacodynamics', type: 'textarea', required: true },
          { key: 'secondary_pharmacodynamics', label: 'Secondary Pharmacodynamics', type: 'textarea', required: false },
          { key: 'safety_pharmacology', label: 'Safety Pharmacology', type: 'textarea', required: true },
        ],
      },
      {
        code: '4.2.2',
        title: 'Pharmacokinetics',
        fields: [
          { key: 'absorption', label: 'Absorption', type: 'textarea', required: true },
          { key: 'distribution', label: 'Distribution', type: 'textarea', required: true },
          { key: 'metabolism', label: 'Metabolism', type: 'textarea', required: true },
          { key: 'excretion', label: 'Excretion', type: 'textarea', required: true },
        ],
      },
      {
        code: '4.2.3',
        title: 'Toxicology',
        fields: [
          { key: 'single_dose_toxicity', label: 'Single Dose Toxicity', type: 'textarea', required: true },
          { key: 'repeat_dose_toxicity', label: 'Repeat Dose Toxicity', type: 'textarea', required: true },
          { key: 'genotoxicity', label: 'Genotoxicity', type: 'textarea', required: true },
          { key: 'carcinogenicity', label: 'Carcinogenicity', type: 'textarea', required: false },
          { key: 'reproductive_toxicity', label: 'Reproductive Toxicity', type: 'textarea', required: false },
        ],
      },
    ],
  },
];

const M5_SECTIONS: CTDSection[] = [
  {
    code: '5.3',
    title: 'Clinical Study Reports',
    fields: [],
    subsections: [
      {
        code: '5.3.1',
        title: 'Biopharmaceutic Studies',
        fields: [
          { key: 'bioequivalence_studies', label: 'Bioequivalence Studies', type: 'textarea', required: true },
          { key: 'comparative_bioavailability', label: 'Comparative Bioavailability', type: 'textarea', required: false },
        ],
      },
      {
        code: '5.3.2',
        title: 'Study Reports in Patients',
        fields: [
          { key: 'controlled_studies', label: 'Controlled Efficacy Studies', type: 'textarea', required: true },
          { key: 'uncontrolled_studies', label: 'Uncontrolled Studies', type: 'textarea', required: false },
          { key: 'other_studies', label: 'Other Clinical Studies', type: 'textarea', required: false },
        ],
      },
      {
        code: '5.3.3',
        title: 'Study Reports in Special Populations',
        fields: [
          { key: 'geriatric_studies', label: 'Geriatric Studies', type: 'textarea', required: false },
          { key: 'pediatric_studies', label: 'Pediatric Studies', type: 'textarea', required: false },
          { key: 'renal_impairment', label: 'Renal Impairment Studies', type: 'textarea', required: false },
          { key: 'hepatic_impairment', label: 'Hepatic Impairment Studies', type: 'textarea', required: false },
        ],
      },
      {
        code: '5.3.4',
        title: 'Reports of Post-marketing Experience',
        fields: [
          { key: 'post_marketing_data', label: 'Post-marketing Data', type: 'textarea', required: false },
        ],
      },
      {
        code: '5.3.5',
        title: 'Case Report Forms',
        fields: [
          { key: 'case_report_forms_info', label: 'Case Report Forms Information', type: 'textarea', required: false },
        ],
      },
      {
        code: '5.3.6',
        title: 'Literature References',
        fields: [
          { key: 'literature_references', label: 'Literature References', type: 'textarea', required: false },
        ],
      },
      {
        code: '5.3.7',
        title: 'Synopses of Individual Studies',
        fields: [
          { key: 'synopses', label: 'Study Synopses', type: 'textarea', required: true },
        ],
      },
    ],
  },
];

// =============================================================================
// Authority-specific adjustments
// =============================================================================

const AUTHORITY_OVERRIDES: Record<string, Partial<Record<CTDType, string[]>>> = {
  EMA: {},
  FDA: {
    M3: ['3.2.S.1', '3.2.S.2', '3.2.S.3', '3.2.S.4', '3.2.S.5', '3.2.S.6', '3.2.S.7',
         '3.2.P.1', '3.2.P.2', '3.2.P.3', '3.2.P.4', '3.2.P.5', '3.2.P.6', '3.2.P.7', '3.2.P.8',
         '3.2.A', '3.2.R'],
  },
  ANSM: {},
  ASDP: {},
  other: {},
};

// =============================================================================
// Profile Generator
// =============================================================================

export function getCTDProfile(
  ctdType: CTDType,
  authority: RegulatoryAuthority
): CTDSectionProfile {
  let sections: CTDSection[];

  switch (ctdType) {
    case 'M3':
      sections = M3_SECTIONS;
      break;
    case 'M4':
      sections = M4_SECTIONS;
      break;
    case 'M5':
      sections = M5_SECTIONS;
      break;
    default:
      sections = M3_SECTIONS;
  }

  // Filter by authority-specific overrides if defined
  const overrides = AUTHORITY_OVERRIDES[authority]?.[ctdType];
  if (overrides && overrides.length > 0) {
    sections = filterSectionsByCodes(sections, overrides);
  }

  return {
    ctd_type: ctdType,
    authority,
    sections,
  };
}

function filterSectionsByCodes(
  sections: CTDSection[],
  allowedCodes: string[]
): CTDSection[] {
  return sections
    .map((section) => {
      const filteredSubsections = section.subsections?.filter((sub) =>
        allowedCodes.includes(sub.code)
      );

      const isAllowed =
        allowedCodes.includes(section.code) ||
        (filteredSubsections && filteredSubsections.length > 0);

      if (!isAllowed) return null;

      return {
        ...section,
        subsections: filteredSubsections,
      };
    })
    .filter((s): s is CTDSection => s !== null);
}

// =============================================================================
// Flatten sections for easy iteration
// =============================================================================

export function flattenSections(sections: CTDSection[]): CTDSection[] {
  const flat: CTDSection[] = [];

  for (const section of sections) {
    flat.push(section);
    if (section.subsections) {
      flat.push(...section.subsections);
    }
  }

  return flat;
}

// =============================================================================
// Get all required field keys for a profile
// =============================================================================

export function getRequiredFields(profile: CTDSectionProfile): string[] {
  const flat = flattenSections(profile.sections);
  const keys: string[] = [];

  for (const section of flat) {
    for (const field of section.fields) {
      if (field.required) {
        keys.push(`${section.code}.${field.key}`);
      }
    }
  }

  return keys;
}

// =============================================================================
// Get all field keys for a profile
// =============================================================================

export function getAllFields(profile: CTDSectionProfile): Array<{
  sectionCode: string;
  fieldKey: string;
  fullKey: string;
  label: string;
  required: boolean;
  type: string;
}> {
  const flat = flattenSections(profile.sections);
  const fields: Array<{
    sectionCode: string;
    fieldKey: string;
    fullKey: string;
    label: string;
    required: boolean;
    type: string;
  }> = [];

  for (const section of flat) {
    for (const field of section.fields) {
      fields.push({
        sectionCode: section.code,
        fieldKey: field.key,
        fullKey: `${section.code}.${field.key}`,
        label: field.label,
        required: field.required,
        type: field.type,
      });
    }
  }

  return fields;
}
