/**
 * Lab Reference Ranges for Common Tests
 * Medical-grade reference values for standardization and classification
 * Based on standard adult reference ranges
 */

export type LabPanel = "blood_count" | "metabolic_panel" | "lipid_profile" | "thyroid" | "liver" | "kidney" | "cardiac" | "other"

export interface LabRange {
  /** Lower limit of normal range */
  low: number
  /** Upper limit of normal range */
  high: number
  /** Critical low threshold */
  criticalLow?: number
  /** Critical high threshold */
  criticalHigh?: number
  /** Default unit for display */
  defaultUnit: string
  /** Alternative units (for conversion) */
  altUnits?: string[]
  /** Panel this test belongs to */
  panel: LabPanel
  /** Age/gender specific? */
  ageGenderSpecific?: boolean
}

/**
 * Comprehensive lab reference ranges
 * Key format: lowercase test name with underscores (e.g., "white_blood_cells")
 */
export const LAB_REFERENCE_RANGES: Record<string, LabRange> = {
  // ==================== COMPLETE BLOOD COUNT (CBC) ====================
  hemoglobin: {
    low: 12.0,
    high: 17.0,
    criticalLow: 7,
    criticalHigh: 20,
    defaultUnit: "g/dL",
    altUnits: ["g/L", "mmol/L"],
    panel: "blood_count",
    ageGenderSpecific: true,
  },
  hematocrit: {
    low: 36,
    high: 46,
    criticalLow: 20,
    criticalHigh: 60,
    defaultUnit: "%",
    panel: "blood_count",
    ageGenderSpecific: true,
  },
  white_blood_cells: {
    low: 4.5,
    high: 11.0,
    criticalLow: 2.0,
    criticalHigh: 30,
    defaultUnit: "K/uL",
    altUnits: ["10^9/L", "cells/mcL"],
    panel: "blood_count",
  },
  red_blood_cells: {
    low: 4.5,
    high: 5.9,
    criticalLow: 2,
    criticalHigh: 10,
    defaultUnit: "M/uL",
    altUnits: ["10^12/L", "cells/mcL"],
    panel: "blood_count",
    ageGenderSpecific: true,
  },
  platelets: {
    low: 150,
    high: 400,
    criticalLow: 50,
    criticalHigh: 1000,
    defaultUnit: "K/uL",
    altUnits: ["10^9/L"],
    panel: "blood_count",
  },
  mcv: {
    low: 80,
    high: 100,
    defaultUnit: "fL",
    panel: "blood_count",
  },
  mch: {
    low: 27,
    high: 33,
    defaultUnit: "pg",
    panel: "blood_count",
  },
  mchc: {
    low: 32,
    high: 36,
    defaultUnit: "g/dL",
    panel: "blood_count",
  },

  // ==================== METABOLIC PANEL ====================
  glucose: {
    low: 70,
    high: 100,
    criticalLow: 40,
    criticalHigh: 400,
    defaultUnit: "mg/dL",
    altUnits: ["mmol/L"],
    panel: "metabolic_panel",
  },
  glucose_fasting: {
    low: 70,
    high: 100,
    defaultUnit: "mg/dL",
    altUnits: ["mmol/L"],
    panel: "metabolic_panel",
  },
  glucose_random: {
    low: 70,
    high: 140,
    defaultUnit: "mg/dL",
    altUnits: ["mmol/L"],
    panel: "metabolic_panel",
  },
  bun: {
    low: 7,
    high: 20,
    criticalLow: 0,
    criticalHigh: 100,
    defaultUnit: "mg/dL",
    altUnits: ["mmol/L"],
    panel: "metabolic_panel",
  },
  creatinine: {
    low: 0.7,
    high: 1.3,
    criticalLow: 0.4,
    criticalHigh: 10,
    defaultUnit: "mg/dL",
    altUnits: ["micromol/L"],
    panel: "metabolic_panel",
    ageGenderSpecific: true,
  },
  sodium: {
    low: 136,
    high: 145,
    criticalLow: 120,
    criticalHigh: 160,
    defaultUnit: "mEq/L",
    altUnits: ["mmol/L"],
    panel: "metabolic_panel",
  },
  potassium: {
    low: 3.5,
    high: 5.0,
    criticalLow: 2.5,
    criticalHigh: 6.5,
    defaultUnit: "mEq/L",
    altUnits: ["mmol/L"],
    panel: "metabolic_panel",
  },
  chloride: {
    low: 98,
    high: 107,
    criticalLow: 80,
    criticalHigh: 120,
    defaultUnit: "mEq/L",
    altUnits: ["mmol/L"],
    panel: "metabolic_panel",
  },
  co2: {
    low: 23,
    high: 29,
    criticalLow: 10,
    criticalHigh: 50,
    defaultUnit: "mEq/L",
    altUnits: ["mmol/L"],
    panel: "metabolic_panel",
  },
  calcium: {
    low: 8.5,
    high: 10.2,
    criticalLow: 6.5,
    criticalHigh: 13,
    defaultUnit: "mg/dL",
    altUnits: ["mmol/L"],
    panel: "metabolic_panel",
  },
  magnesium: {
    low: 1.7,
    high: 2.2,
    defaultUnit: "mg/dL",
    altUnits: ["mmol/L"],
    panel: "metabolic_panel",
  },
  phosphorus: {
    low: 2.5,
    high: 4.5,
    defaultUnit: "mg/dL",
    altUnits: ["mmol/L"],
    panel: "metabolic_panel",
  },

  // ==================== LIPID PROFILE ====================
  cholesterol: {
    low: 125,
    high: 200,
    criticalHigh: 300,
    defaultUnit: "mg/dL",
    altUnits: ["mmol/L"],
    panel: "lipid_profile",
  },
  triglycerides: {
    low: 35,
    high: 150,
    criticalHigh: 500,
    defaultUnit: "mg/dL",
    altUnits: ["mmol/L"],
    panel: "lipid_profile",
  },
  hdl: {
    low: 40,
    high: 300,
    criticalLow: 20,
    defaultUnit: "mg/dL",
    altUnits: ["mmol/L"],
    panel: "lipid_profile",
  },
  ldl: {
    low: 0,
    high: 100,
    criticalHigh: 300,
    defaultUnit: "mg/dL",
    altUnits: ["mmol/L"],
    panel: "lipid_profile",
  },
  vldl: {
    low: 0,
    high: 30,
    defaultUnit: "mg/dL",
    altUnits: ["mmol/L"],
    panel: "lipid_profile",
  },

  // ==================== THYROID FUNCTION ====================
  tsh: {
    low: 0.4,
    high: 4.0,
    criticalLow: 0.01,
    criticalHigh: 100,
    defaultUnit: "mIU/L",
    altUnits: ["mU/L"],
    panel: "thyroid",
  },
  free_t4: {
    low: 0.8,
    high: 1.8,
    defaultUnit: "ng/dL",
    altUnits: ["pmol/L"],
    panel: "thyroid",
  },
  free_t3: {
    low: 2.3,
    high: 4.2,
    defaultUnit: "pg/mL",
    altUnits: ["pmol/L"],
    panel: "thyroid",
  },

  // ==================== LIVER FUNCTION ====================
  alt: {
    low: 7,
    high: 56,
    criticalHigh: 5000,
    defaultUnit: "U/L",
    panel: "liver",
  },
  ast: {
    low: 10,
    high: 40,
    criticalHigh: 5000,
    defaultUnit: "U/L",
    panel: "liver",
  },
  alp: {
    low: 30,
    high: 120,
    criticalHigh: 1000,
    defaultUnit: "U/L",
    panel: "liver",
    ageGenderSpecific: true,
  },
  bilirubin_total: {
    low: 0.1,
    high: 1.2,
    criticalHigh: 20,
    defaultUnit: "mg/dL",
    altUnits: ["micromol/L"],
    panel: "liver",
  },
  bilirubin_direct: {
    low: 0.0,
    high: 0.3,
    defaultUnit: "mg/dL",
    altUnits: ["micromol/L"],
    panel: "liver",
  },
  albumin: {
    low: 3.5,
    high: 5.0,
    criticalLow: 2.0,
    defaultUnit: "g/dL",
    altUnits: ["g/L"],
    panel: "liver",
  },

  // ==================== KIDNEY FUNCTION ====================
  egfr: {
    low: 60,
    high: 999,
    criticalLow: 15,
    defaultUnit: "mL/min/1.73m2",
    panel: "kidney",
  },
  urea: {
    low: 7,
    high: 20,
    defaultUnit: "mg/dL",
    altUnits: ["mmol/L"],
    panel: "kidney",
  },
  uric_acid: {
    low: 3.5,
    high: 7.2,
    criticalHigh: 10,
    defaultUnit: "mg/dL",
    altUnits: ["micromol/L"],
    panel: "kidney",
    ageGenderSpecific: true,
  },

  // ==================== CARDIAC MARKERS ====================
  troponin: {
    low: 0.0,
    high: 0.04,
    criticalHigh: 1.0,
    defaultUnit: "ng/mL",
    panel: "cardiac",
  },
  creatine_kinase: {
    low: 24,
    high: 195,
    criticalHigh: 5000,
    defaultUnit: "U/L",
    panel: "cardiac",
    ageGenderSpecific: true,
  },
  ck_mb: {
    low: 2,
    high: 5,
    defaultUnit: "ng/mL",
    panel: "cardiac",
  },

  // ==================== COAGULATION ====================
  pt: {
    low: 11,
    high: 13.5,
    defaultUnit: "seconds",
    panel: "other",
  },
  inr: {
    low: 0.8,
    high: 1.1,
    defaultUnit: "ratio",
    panel: "other",
  },
  ptt: {
    low: 30,
    high: 40,
    defaultUnit: "seconds",
    panel: "other",
  },

  // ==================== COMMON ABBREVIATIONS & ALIASES ====================
  wbc: { ...({} as LabRange) },
  rbc: { ...({} as LabRange) },
  hgb: { ...({} as LabRange) },
  hct: { ...({} as LabRange) },
} as const

// Add aliases - pointing old names to new names
LAB_REFERENCE_RANGES.wbc = LAB_REFERENCE_RANGES.white_blood_cells
LAB_REFERENCE_RANGES.rbc = LAB_REFERENCE_RANGES.red_blood_cells
LAB_REFERENCE_RANGES.hgb = LAB_REFERENCE_RANGES.hemoglobin
LAB_REFERENCE_RANGES.hct = LAB_REFERENCE_RANGES.hematocrit

/**
 * Get the appropriate reference range for a test name
 * Tries exact match first, then case-insensitive, then partial match
 */
export function getLabReference(testName: string): LabRange | null {
  if (!testName) return null

  const normalized = testName.toLowerCase().replace(/\s+/g, "_").replace(/[()]/g, "")

  // Exact match
  if (LAB_REFERENCE_RANGES[normalized]) {
    return LAB_REFERENCE_RANGES[normalized]
  }

  // Partial match (for names like "Hemoglobin (HGB)" → "hemoglobin")
  for (const [key, range] of Object.entries(LAB_REFERENCE_RANGES)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return range
    }
  }

  return null
}
