/**
 * Medicine normalization and correction utility
 * Fixes common OCR mistakes and normalizes medicine names
 */

// Common OCR mistakes and their corrections
const OCR_CORRECTIONS: Record<string, string> = {
  // Paracetamol/Acetaminophen variations
  paracetomal: "paracetamol",
  paracetamo: "paracetamol",
  paraceptamol: "paracetamol",
  paracetmol: "paracetamol",
  parachet: "paracetamol",
  acetaminopen: "acetaminophen",
  acetaminophen: "acetaminophen",
  
  // Ibuprofen variations
  ibruprofen: "ibuprofen",
  ibupropen: "ibuprofen",
  ibuprofhen: "ibuprofen",
  brufen: "ibuprofen",
  
  // Antibiotics
  amoxicilin: "amoxicillin",
  amoxycillin: "amoxicillin",
  amoxilin: "amoxicillin",
  amoxacillin: "amoxicillin",
  azithromycin: "azithromycin",
  azithro: "azithromycin",
  azitro: "azithromycin",
  ceflxme: "cefixime",
  ceffixime: "cefixime",
  cefixime: "cefixime",
  ciprofoxacin: "ciprofloxacin",
  ciprofloxacin: "ciprofloxacin",
  cipro: "ciprofloxacin",
  
  // Antihistamines
  cetirizine: "cetirizine",
  cetrizine: "cetirizine",
  cetirizin: "cetirizine",
  levocetirizine: "levocetirizine",
  levocet: "levocetirizine",
  
  // Acid reducers
  omeprazole: "omeprazole",
  omeprazol: "omeprazole",
  omeprozole: "omeprazole",
  pantoprazole: "pantoprazole",
  pantoprazol: "pantoprazole",
  
  // Statin
  atorvastatin: "atorvastatin",
  atorva: "atorvastatin",
  
  // Beta blockers
  amlodipine: "amlodipine",
  amlodipin: "amlodipine",
  
  // Diabetes
  metformin: "metformin",
  metfornin: "metformin",
  metformine: "metformin",
  
  // Common Indian brands
  dolo: "dolo",
  dolox: "dolo",
  crocin: "paracetamol",
  "crocin 650": "paracetamol 650mg",
  aspirin: "aspirin",
  asprin: "aspirin",
  
  // Thyroid
  levothyroxine: "levothyroxine",
  thyroxine: "levothyroxine",
  thyronorm: "levothyroxine",
}

/**
 * Normalize a medicine name by fixing OCR errors
 */
export function normalizeMedicineName(name: string): string {
  const normalized = name
    .trim()
    .toLowerCase()
    .replace(/[^\w\s]/g, "") // Remove special characters
    .replace(/\s+/g, " ") // Normalize whitespace

  // Check for direct match
  if (OCR_CORRECTIONS[normalized]) {
    return OCR_CORRECTIONS[normalized]
  }

  // Check for partial matches
  for (const [wrong, correct] of Object.entries(OCR_CORRECTIONS)) {
    if (normalized.includes(wrong)) {
      return correct
    }
  }

  // Capitalize first letter of each word if no correction found
  return name
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ")
}

/**
 * Verify if a medicine name looks valid
 */
export function isValidMedicineName(name: string): boolean {
  const cleaned = name.trim()
  
  // Must have at least 2 characters
  if (cleaned.length < 2) return false
  
  // Should not be just numbers
  if (/^\d+$/.test(cleaned)) return false
  
  // Should contain at least one letter
  if (!/[a-zA-Z]/.test(cleaned)) return false
  
  return true
}

/**
 * Extract dosage information from medicine description
 */
export function extractDosage(description: string): string | null {
  // Common patterns: "500mg", "2 tablets", "1 capsule", etc.
  const dosagePatterns = [
    /(\d+(?:\.\d+)?)\s*(mg|g|ml|mcg|iu|units|tabs?|capsules?|drops?)/i,
    /(\d+(?:\.\d+)?)\s*%/,
  ]

  for (const pattern of dosagePatterns) {
    const match = description.match(pattern)
    if (match) {
      return match[0]
    }
  }

  return null
}

/**
 * Check if two medicine names are likely the same
 */
export function areMedicinesSame(name1: string, name2: string): boolean {
  const norm1 = normalizeMedicineName(name1).toLowerCase()
  const norm2 = normalizeMedicineName(name2).toLowerCase()

  // Exact match
  if (norm1 === norm2) return true

  // One might be abbreviation of the other
  const splitName1 = norm1.split(" ")
  const splitName2 = norm2.split(" ")

  if (splitName1[0] === splitName2[0]) {
    // Same first word, likely same medicine
    return true
  }

  // Levenshtein-like simple check
  if (Math.abs(norm1.length - norm2.length) > 5) {
    return false
  }

  return false
}

/**
 * Get common medicine categories
 */
export function getMedicineCategory(name: string): string {
  const normalized = normalizeMedicineName(name).toLowerCase()

  const categories: Record<string, string[]> = {
    Painkiller: ["paracetamol", "ibuprofen", "aspirin", "acetaminophen", "dolo"],
    Antibiotic: ["amoxicillin", "azithromycin", "cefixime", "ciprofloxacin", "doxycycline"],
    "Allergy Medicine": ["cetirizine", "levocetirizine", "fexofenadine"],
    "Acid Reflux": ["omeprazole", "pantoprazole", "ranitidine"],
    "Blood Pressure": ["amlodipine", "losartan", "telmisartan", "ramipril"],
    "Cholesterol": ["atorvastatin", "rosuvastatin", "simvastatin"],
    "Diabetes": ["metformin", "glipizide", "glibenclamide"],
    "Respiratory": ["montelukast", "salbutamol", "budesonide"],
  }

  for (const [category, medicines] of Object.entries(categories)) {
    if (medicines.some((med) => normalized.includes(med))) {
      return category
    }
  }

  return "Other"
}
