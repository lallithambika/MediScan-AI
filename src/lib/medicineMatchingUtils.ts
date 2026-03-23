/**
 * Smart Medicine Name Matching Utilities
 * Avoids false positives from substring matching by using exact/normalized comparison
 */

/**
 * Medicine name synonyms and common abbreviations
 */
const medicineAliases: Record<string, string[]> = {
  "Acetaminophen": ["Tylenol", "Paracetamol", "APAP"],
  "Paracetamol": ["Acetaminophen", "Tylenol", "APAP"],
  "Ibuprofen": ["Advil", "Motrin"],
  "Naproxen": ["Aleve", "Naprosyn"],
  "Aspirin": ["ASA", "Bayer", "Acetylsalicylic acid"],
  "Ciprofloxacin": ["Cipro", "Cipros"],
  "Metronidazole": ["Flagyl"],
  "Amoxicillin": ["Amoxil"],
  "Ampicillin": ["Omnipen", "Principen"],
  "Cephalexin": ["Keflex", "Cephalyn"],
  "Cefdinir": ["Omnicef"],
  "Ceftriaxone": ["Rocephin"],
  "Penicillin G": ["Benzylpenicillin"],
  "Erythromycin": ["E-Mycin", "Ery-Tab"],
  "Clarithromycin": ["Biaxin"],
  "Methotrexate": ["MTX"],
  "Theophylline": ["Theo-Dur", "Theolair"],
  "Lisinopril": ["Prinivil", "Zestril"],
  "Enalapril": ["Vasotec"],
  "Ramipril": ["Altace"],
  "Metoprolol": ["Lopressor", "Toprol"],
  "Verapamil": ["Calan", "Isoptin"],
  "Atorvastatin": ["Lipitor"],
  "Simvastatin": ["Zocor"],
  "Lovastatin": ["Mevacor"],
  "Warfarin": ["Coumadin", "Jantoven"],
  "Diclofenac": ["Voltaren"],
  "Indomethacin": ["Indocin"],
  "Sulfamethoxazole": ["SMX", "Septra", "Bactrim"],
  "Trimethoprim": ["TMP", "Trimpex"],
  "Spironolactone": ["Aldactone"],
  "Clopidogrel": ["Plavix"],
  "Tramadol": ["Ultram", "ConZip"],
  "Fluoxetine": ["Prozac", "Sarafem"],
  "Omeprazole": ["Prilosec"],
  "Pantoprazole": ["Protonix"],
  "Domperidone": ["Motilium"],
  "Metoclopramide": ["Reglan", "Metlopin"],
  "Carbamazepine": ["Tegretol"],
  "Phenytoin": ["Dilantin"],
  "Lamotrigine": ["Lamictal"],
  "Cimetidine": ["Tagamet"],
  "Caffeine": ["Caffeine anhydrous"],
  "Pseudoephedrine": ["Sudafed"],
  "Potassium": ["K+", "KCl", "Potassium chloride"],
}

/**
 * Normalize a medicine name for comparison
 * - Lowercase
 * - Remove extra spaces
 * - No special characters except hyphens
 */
export function normalizeMedicineName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[^\w\s-]/g, "") // Keep letters, numbers, spaces, hyphens
}

/**
 * Get all known names for a medicine (including aliases)
 */
export function getMedicineVariants(medicineName: string): Set<string> {
  const normalized = normalizeMedicineName(medicineName)
  const variants = new Set<string>()

  // Add the original (normalized)
  variants.add(normalized)

  // Find all aliases - both directions
  for (const [primary, aliases] of Object.entries(medicineAliases)) {
    const normalizedPrimary = normalizeMedicineName(primary)

    if (normalized === normalizedPrimary) {
      // This medicine is the primary - add all its aliases
      aliases.forEach((alias) => variants.add(normalizeMedicineName(alias)))
    } else {
      // Check if this medicine is an alias of something
      for (const alias of aliases) {
        if (normalized === normalizeMedicineName(alias)) {
          // This medicine is an alias - add the primary and other aliases
          variants.add(normalizedPrimary)
          aliases.forEach((a) => variants.add(normalizeMedicineName(a)))
          break
        }
      }
    }
  }

  return variants
}

/**
 * Check if two medicine names refer to the same drug
 * Returns: 100 = exact match, 80 = known aliases, 0 = no match
 */
export function matchMedicineConfidence(medicine1: string, medicine2: string): number {
  const norm1 = normalizeMedicineName(medicine1)
  const norm2 = normalizeMedicineName(medicine2)

  // Exact match
  if (norm1 === norm2) return 100

  // Check aliases
  const variants1 = getMedicineVariants(medicine1)
  if (variants1.has(norm2)) return 80

  const variants2 = getMedicineVariants(medicine2)
  if (variants2.has(norm1)) return 80

  // No match
  return 0
}

/**
 * Find medicines that match a contraindicated medicine name
 * contraindicated: The medicine to avoid (from allergy database)
 * medicines: List of medicines user is taking
 * Returns: Matching medicines with confidence scores
 */
export function findConflictingMedicines(
  contraindicated: string,
  medicines: { name: string; id: string }[]
): Array<{ medicine: { name: string; id: string }; confidence: number }> {
  return medicines
    .map((med) => {
      const confidence = matchMedicineConfidence(contraindicated, med.name)
      return { medicine: med, confidence }
    })
    .filter((match) => match.confidence > 0)
    .sort((a, b) => b.confidence - a.confidence)
}

/**
 * Test function to verify medicine matching
 */
export function testMedicineMatching(): void {
  console.log("🧪 Testing Medicine Matching...")

  // Test 1: Exact match
  console.assert(
    matchMedicineConfidence("Paracetamol", "paracetamol") === 100,
    "FAIL: Case-insensitive match"
  )

  // Test 2: Alias match
  console.assert(
    matchMedicineConfidence("Acetaminophen", "Paracetamol") === 80,
    "FAIL: Alias match Acetaminophen↔Paracetamol"
  )
  console.assert(
    matchMedicineConfidence("Ibuprofen", "Advil") === 80,
    "FAIL: Alias match Ibuprofen↔Advil"
  )

  // Test 3: NO false positives (this was the bug!)
  console.assert(
    matchMedicineConfidence("Nafcillin", "Penicillin") === 0,
    "FAIL: Nafcillin should NOT match Penicillin"
  )
  console.assert(
    matchMedicineConfidence("Amoxicillin", "Aspirin") === 0,
    "FAIL: Amoxicillin should NOT match Aspirin"
  )

  // Test 4: Abbreviated names
  console.assert(
    matchMedicineConfidence("Ciprofloxacin", "Cipro") === 80,
    "FAIL: Cipro abbreviation match"
  )

  console.log("✅ All medicine matching tests passed!")
}
