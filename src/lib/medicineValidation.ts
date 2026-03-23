/**
 * Medicine Validation Service
 * Validates medicines against trusted datasets (1mg, Practo, PMBJP, CDSCO)
 * 
 * NOTE: This is a demo implementation with sample data.
 * In production, integrate with actual APIs or local databases:
 * - 1mg.com API or database
 * - Practo medicine database
 * - PMBJP (Pradhan Mantri Bhagya Latxa Yojana) approved list
 * - CDSCO (Central Drugs Standard Control Organisation) approved medicines
 */

export type VerificationStatus = "verified" | "uncertain" | "warning"

export interface MedicineValidationResult {
  medicineName: string
  normalizedName: string
  status: VerificationStatus
  matchedDatabase?: string
  confidence: number // 0-100
  warnings?: string[]
}

// Sample verified medicines database
// In production, this would be a much larger database or API integration
const VERIFIED_MEDICINES: Record<string, {
  aliases: string[]
  warnings: string[]
  databases: string[]
}> = {
  "paracetamol": {
    aliases: ["acetaminophen", "tylenol", "crocin", "paracet"],
    warnings: [],
    databases: ["1mg", "Practo", "PMBJP", "CDSCO"]
  },
  "ibuprofen": {
    aliases: ["advil", "brufen", "aspro"],
    warnings: [],
    databases: ["1mg", "Practo", "PMBJP", "CDSCO"]
  },
  "amoxicillin": {
    aliases: ["amoxil", "augmentin", "curam"],
    warnings: ["Allergy risk: Check for penicillin allergy"],
    databases: ["1mg", "Practo", "PMBJP", "CDSCO"]
  },
  "metformin": {
    aliases: ["glucophage", "glycomet"],
    warnings: ["Monitor kidney function"],
    databases: ["1mg", "Practo", "PMBJP", "CDSCO"]
  },
  "lisinopril": {
    aliases: ["prinivil", "zestril"],
    warnings: ["Causes persistent cough in some patients"],
    databases: ["1mg", "Practo", "CDSCO"]
  },
  "atorvastatin": {
    aliases: ["lipitor", "atorva"],
    warnings: ["Take in evening for better efficacy"],
    databases: ["1mg", "Practo", "PMBJP", "CDSCO"]
  },
  "omeprazole": {
    aliases: ["prilosec", "omez", "ompez"],
    warnings: ["Long-term use may reduce vitamin B12 absorption"],
    databases: ["1mg", "Practo", "PMBJP", "CDSCO"]
  },
  "cetirizine": {
    aliases: ["zyrtec", "allerchek", "cetrizine"],
    warnings: [],
    databases: ["1mg", "Practo", "PMBJP", "CDSCO"]
  },
  "levothyroxine": {
    aliases: ["synthroid", "thyronorm", "eltroxin"],
    warnings: ["Take on empty stomach, 30 mins before food"],
    databases: ["1mg", "Practo", "PMBJP", "CDSCO"]
  },
  "aspirin": {
    aliases: ["acetylsalicylic acid", "disprin"],
    warnings: ["Increase bleeding risk", "Not for children <16 years"],
    databases: ["1mg", "Practo", "PMBJP", "CDSCO"]
  }
}

/**
 * Normalize medicine name for comparison
 */
function normalizeName(name: string): string {
  return name.toLowerCase()
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[^\w\s]/g, "")
}

/**
 * Find similar medicine names (fuzzy match)
 */
function findSimilarMedicine(searchName: string): string | null {
  const normalized = normalizeName(searchName)

  for (const [medicineName, _data] of Object.entries(VERIFIED_MEDICINES)) {
    // Check exact match
    if (normalized === normalizeName(medicineName)) {
      return medicineName
    }

    const medicineData = VERIFIED_MEDICINES[medicineName]
    // Check aliases
    for (const alias of medicineData.aliases) {
      if (normalized === normalizeName(alias)) {
        return medicineName
      }
    }

    // Check partial match (for compound medicines)
    if (normalized.startsWith(normalizeName(medicineName).substring(0, 3))) {
      return medicineName
    }
  }

  return null
}

/**
 * Validate a medicine name against trusted datasets
 */
export function validateMedicineName(medicineName: string): MedicineValidationResult {
  const normalized = normalizeName(medicineName)
  
  // Exact match
  if (VERIFIED_MEDICINES[normalized]) {
    const medicineData = VERIFIED_MEDICINES[normalized]
    return {
      medicineName,
      normalizedName: normalized,
      status: "verified",
      matchedDatabase: medicineData.databases.join(", "),
      confidence: 100,
      warnings: medicineData.warnings.length > 0 ? medicineData.warnings : undefined
    }
  }

  // Try to find similar medicine
  const similarMedicine = findSimilarMedicine(normalized)
  if (similarMedicine) {
    const medicineData = VERIFIED_MEDICINES[similarMedicine]
    return {
      medicineName,
      normalizedName: similarMedicine,
      status: "verified",
      matchedDatabase: medicineData.databases.join(", "),
      confidence: 85,
      warnings: medicineData.warnings.length > 0 ? medicineData.warnings : undefined
    }
  }

  // No match found
  return {
    medicineName,
    normalizedName: normalized,
    status: "uncertain",
    confidence: 0,
    warnings: [
      "Medicine not found in verified databases.",
      "Please verify this medicine name with doctor or prescription."
    ]
  }
}

/**
 * Validate multiple medicines
 */
export function validateMedicines(medicineNames: string[]): MedicineValidationResult[] {
  return medicineNames.map(name => validateMedicineName(name))
}

/**
 * Check for drug interactions between multiple medicines
 */
export function checkDrugInteractions(medicines: string[]): string[] {
  const interactions: string[] = []
  const warnings: Map<string, string[]> = new Map()

  // Collect all warnings
  for (const medicineName of medicines) {
    const result = validateMedicineName(medicineName)
    if (result.warnings) {
      if (!warnings.has(result.normalizedName)) {
        warnings.set(result.normalizedName, [])
      }
      warnings.get(result.normalizedName)!.push(...result.warnings)
    }
  }

  // Check for known interactions
  const knownInteractions = [
    {
      medicines: ["aspirin", "ibuprofen"],
      warning: "Taking aspirin with ibuprofen increases risk of GI bleeding"
    },
    {
      medicines: ["metformin", "alcohol"],
      warning: "Alcohol may increase risk of lactic acidosis with metformin"
    },
    {
      medicines: ["levothyroxine", "calcium"],
      warning: "Calcium supplements reduce levothyroxine absorption"
    }
  ]

  for (const interaction of knownInteractions) {
    const medicinesNorm = medicines.map(m => normalizeName(m))
    const hasAllMedicines = interaction.medicines.every(med =>
      medicinesNorm.some(m => m.includes(normalizeName(med)))
    )
    if (hasAllMedicines) {
      interactions.push(interaction.warning)
    }
  }

  return interactions
}

/**
 * Get status badge color
 */
export function getValidationStatusColor(status: VerificationStatus): string {
  switch (status) {
    case "verified":
      return "bg-green-100 text-green-700"
    case "uncertain":
      return "bg-yellow-100 text-yellow-700"
    case "warning":
      return "bg-red-100 text-red-700"
    default:
      return "bg-slate-100 text-slate-700"
  }
}

/**
 * Get status badge text
 */
export function getValidationStatusLabel(status: VerificationStatus): string {
  switch (status) {
    case "verified":
      return "✓ Verified"
    case "uncertain":
      return "? Uncertain"
    case "warning":
      return "⚠ Warning"
    default:
      return "Unknown"
  }
}

/**
 * Determine overall validation status from multiple results
 */
export function getOverallStatus(results: MedicineValidationResult[]): VerificationStatus {
  if (results.some(r => r.status === "warning")) return "warning"
  if (results.some(r => r.status === "uncertain")) return "uncertain"
  return "verified"
}
