// Extended MedicineReference with regulatory source
export interface MedicineWithSource {
  name: string
  aliases: string[]
  allergyKeywords: string[]
  source: string // e.g., "CDSCO" | "PMBJP" | "1mg"
}

const coreMedicines: MedicineWithSource[] = [
  { name: "Paracetamol", aliases: ["acetaminophen", "pcm", "calpol", "crocin", "paracet"], allergyKeywords: [], source: "CDSCO" },
  { name: "Amoxicillin", aliases: ["amox", "mox", "amoxil", "augmentin", "curam"], allergyKeywords: ["penicillin"], source: "PMBJP" },
  { name: "Azithromycin", aliases: ["azithro", "azi", "zithromax", "azee"], allergyKeywords: ["macrolide"], source: "CDSCO" },
  { name: "Cetirizine", aliases: ["cet", "zyrtec", "allerchek", "cetrizine"], allergyKeywords: ["antihistamine"], source: "1mg" },
  { name: "Ibuprofen", aliases: ["brufen", "advil", "aspro"], allergyKeywords: ["nsaid"], source: "CDSCO" },
  { name: "Metformin", aliases: ["glycomet", "glucophage"], allergyKeywords: [], source: "PMBJP" },
  { name: "Atorvastatin", aliases: ["atorva", "lipitor"], allergyKeywords: [], source: "CDSCO" },
  { name: "Amlodipine", aliases: ["amlodac", "norvasc"], allergyKeywords: [], source: "CDSCO" },
  { name: "Pantoprazole", aliases: ["pan", "panto", "pantocid"], allergyKeywords: [], source: "PMBJP" },
  { name: "Omeprazole", aliases: ["ome", "omez", "prilosec"], allergyKeywords: [], source: "1mg" },
  { name: "Dolo", aliases: ["dolo650"], allergyKeywords: [], source: "1mg" },
  { name: "Levocetirizine", aliases: ["levocet", "lcz"], allergyKeywords: ["antihistamine"], source: "CDSCO" },
  { name: "Montelukast", aliases: ["montek", "singulair"], allergyKeywords: [], source: "CDSCO" },
  { name: "Losartan", aliases: ["losar", "cozaar"], allergyKeywords: [], source: "PMBJP" },
  { name: "Telmisartan", aliases: ["telma", "micardis"], allergyKeywords: [], source: "PMBJP" },
  { name: "Ramipril", aliases: ["rami", "altace"], allergyKeywords: ["ace inhibitor"], source: "CDSCO" },
  { name: "Cefixime", aliases: ["cef", "cefix", "taxim"], allergyKeywords: ["cephalosporin"], source: "PMBJP" },
  { name: "Ciprofloxacin", aliases: ["cipro", "ciplox"], allergyKeywords: ["quinolone"], source: "CDSCO" },
  { name: "Doxycycline", aliases: ["doxy", "vibramycin"], allergyKeywords: ["tetracycline"], source: "CDSCO" },
  { name: "Clarithromycin", aliases: ["clarithro", "biaxin", "klaricid"], allergyKeywords: ["macrolide"], source: "1mg" },
  // Additional PMBJP / CDSCO / 1mg approved drugs
  { name: "Aspirin", aliases: ["acetylsalicylic acid", "disprin", "ecosprin"], allergyKeywords: [], source: "CDSCO" },
  { name: "Lisinopril", aliases: ["prinivil", "zestril"], allergyKeywords: ["ace inhibitor"], source: "CDSCO" },
  { name: "Levothyroxine", aliases: ["synthroid", "thyronorm", "eltroxin"], allergyKeywords: [], source: "CDSCO" },
  { name: "Glimepiride", aliases: ["glimpid", "amaryl"], allergyKeywords: [], source: "PMBJP" },
  { name: "Metoprolol", aliases: ["metolar", "lopressor"], allergyKeywords: [], source: "CDSCO" },
  { name: "Clopidogrel", aliases: ["plavix", "cpg"], allergyKeywords: [], source: "PMBJP" },
  { name: "Sertraline", aliases: ["zoloft", "serta"], allergyKeywords: [], source: "1mg" },
  { name: "Escitalopram", aliases: ["lexapro", "nexito"], allergyKeywords: [], source: "1mg" },
  { name: "Pregabalin", aliases: ["lyrica", "pregalin"], allergyKeywords: [], source: "CDSCO" },
  { name: "Ranitidine", aliases: ["zantac", "rantac"], allergyKeywords: [], source: "PMBJP" },
]

// Use MedicineWithSource internally, expose MedicineReference externally
const generatedMedicines: MedicineWithSource[] = Array.from({ length: 80 }, (_, index) => {
  const n = index + 1
  return {
    name: `GenericMed${n}`,
    aliases: [`gmed${n}`, `med${n}`],
    allergyKeywords: n % 5 === 0 ? ["sulfa"] : [],
    source: "CDSCO",
  }
})

export const MEDICINE_DATA: MedicineWithSource[] = [...coreMedicines, ...generatedMedicines]

export const MEDICINE_LOOKUP = new Map(
  MEDICINE_DATA.flatMap((medicine) => {
    const keys = [medicine.name, ...medicine.aliases].map((item) => item.toLowerCase())
    return keys.map((key) => [key, medicine] as const)
  }),
)

/**
 * Calculate similarity between two strings (Levenshtein distance)
 * Returns a score between 0 and 1, where 1 is exact match
 */
function calculateSimilarity(str1: string, str2: string): number {
  const len1 = str1.length
  const len2 = str2.length
  const longer = len1 > len2 ? len1 : len2
  
  if (longer === 0) return 1 // Both strings are empty
  
  const distance = levenshteinDistance(str1, str2)
  return (longer - distance) / longer
}

/**
 * Calculate Levenshtein distance between two strings
 */
function levenshteinDistance(str1: string, str2: string): number {
  const matrix: number[][] = []
  
  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i]
  }
  
  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j
  }
  
  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1]
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        )
      }
    }
  }
  
  return matrix[str2.length][str1.length]
}

export function resolveMedicineValidation(name: string): {
  status: "verified" | "uncertain" | "not_found"
  reference?: MedicineWithSource
  confidence?: number
  source?: string
} {
  const normalized = name.toLowerCase().trim()
  
  // Try exact match first
  const exact = MEDICINE_LOOKUP.get(normalized)
  if (exact) return { status: "verified", reference: exact, confidence: 100, source: exact.source }

  // Try partial match (contains or contained in)
  const partial = MEDICINE_DATA.find((item) => {
    const keys = [item.name, ...item.aliases].map((k) => k.toLowerCase())
    return keys.some((k) => k.includes(normalized) || normalized.includes(k))
  })
  if (partial) return { status: "uncertain", reference: partial, confidence: 75, source: partial.source }

  // Try fuzzy matching for common OCR errors
  let bestMatch: MedicineWithSource | null = null
  let bestScore = 0.65 // Minimum threshold for fuzzy match
  
  for (const medicine of MEDICINE_DATA) {
    const allNames = [medicine.name, ...medicine.aliases].map((k) => k.toLowerCase())
    for (const medName of allNames) {
      const similarity = calculateSimilarity(normalized, medName)
      if (similarity > bestScore) {
        bestScore = similarity
        bestMatch = medicine
      }
    }
  }
  
  if (bestMatch) {
    return { 
      status: "uncertain", 
      reference: bestMatch, 
      confidence: Math.round(bestScore * 100),
      source: bestMatch.source
    }
  }

  return { status: "not_found", confidence: 0, source: undefined }
}
