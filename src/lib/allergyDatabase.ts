/**
 * Allergy Database
 * Popular allergies organized by category with common symptoms
 */

export interface PopularAllergy {
  name: string
  category: "drug" | "food" | "environmental" | "other"
  commonSymptoms: string[]
  commonSeverity: "low" | "medium" | "high"
  crossCheckMedicines?: string[] // medicines to avoid with this allergy
}

export const popularAllergies: PopularAllergy[] = [
  // Drug Allergies
  {
    name: "Penicillin",
    category: "drug",
    commonSymptoms: ["rash", "itching", "swelling", "hives"],
    commonSeverity: "medium",
    crossCheckMedicines: [
      "Amoxicillin",
      "Ampicillin",
      "Cephalexin",
      "Augmentin",
      "Cefdinir",
      "Ceftriaxone",
    ],
  },
  {
    name: "Aspirin",
    category: "drug",
    commonSymptoms: ["rash", "shortness of breath", "stomach pain", "wheezing"],
    commonSeverity: "high",
    crossCheckMedicines: ["Ibuprofen", "Naproxen", "Diclofenac"],
  },
  {
    name: "NSAIDs",
    category: "drug",
    commonSymptoms: ["stomach pain", "ulcers", "rash", "breathing difficulty"],
    commonSeverity: "medium",
    crossCheckMedicines: [
      "Ibuprofen",
      "Aspirin",
      "Naproxen",
      "Diclofenac",
      "Indomethacin",
    ],
  },
  {
    name: "Statins",
    category: "drug",
    commonSymptoms: ["muscle pain", "weakness", "elevated liver enzymes"],
    commonSeverity: "medium",
    crossCheckMedicines: ["Atorvastatin", "Lovastatin", "Simvastatin"],
  },
  {
    name: "ACE Inhibitors",
    category: "drug",
    commonSymptoms: ["dry cough", "dizziness", "rash", "angioedema"],
    commonSeverity: "medium",
    crossCheckMedicines: [
      "Lisinopril",
      "Enalapril",
      "Ramipril",
      "Perindopril",
    ],
  },
  {
    name: "Anticonvulsants",
    category: "drug",
    commonSymptoms: ["rash", "fever", "swollen lymph nodes", "liver damage"],
    commonSeverity: "high",
    crossCheckMedicines: ["Phenytoin", "Carbamazepine", "Lamotrigine"],
  },
  {
    name: "Sulfonamides",
    category: "drug",
    commonSymptoms: ["rash", "fever", "joint pain", "nausea"],
    commonSeverity: "medium",
    crossCheckMedicines: [
      "Sulfamethoxazole",
      "Sulfadiazine",
      "Sulfasalazine",
      "Trimethoprim",
    ],
  },

  // Food Allergies
  {
    name: "Peanuts",
    category: "food",
    commonSymptoms: [
      "itching",
      "swelling",
      "hives",
      "anaphylaxis",
      "breathing difficulty",
    ],
    commonSeverity: "high",
  },
  {
    name: "Tree Nuts",
    category: "food",
    commonSymptoms: ["itching", "swelling", "rash", "stomach pain"],
    commonSeverity: "high",
  },
  {
    name: "Shellfish",
    category: "food",
    commonSymptoms: ["itching", "swelling", "stomach pain", "diarrhea"],
    commonSeverity: "medium",
  },
  {
    name: "Milk/Dairy",
    category: "food",
    commonSymptoms: ["stomach pain", "diarrhea", "vomiting", "rash"],
    commonSeverity: "medium",
  },
  {
    name: "Eggs",
    category: "food",
    commonSymptoms: ["hives", "stomach pain", "vomiting", "swelling"],
    commonSeverity: "medium",
  },
  {
    name: "Wheat",
    category: "food",
    commonSymptoms: [
      "stomach pain",
      "diarrhea",
      "vomiting",
      "itching mouth",
    ],
    commonSeverity: "medium",
  },
  {
    name: "Soy",
    category: "food",
    commonSymptoms: ["itching", "swelling", "rash", "stomach pain"],
    commonSeverity: "low",
  },
  {
    name: "Fish",
    category: "food",
    commonSymptoms: ["itching", "swelling", "stomach pain", "vomiting"],
    commonSeverity: "medium",
  },

  // Environmental Allergies
  {
    name: "Pollen",
    category: "environmental",
    commonSymptoms: [
      "sneezing",
      "runny nose",
      "itchy eyes",
      "congestion",
    ],
    commonSeverity: "low",
  },
  {
    name: "Dust Mites",
    category: "environmental",
    commonSymptoms: [
      "sneezing",
      "runny nose",
      "itchy eyes",
      "asthma attacks",
    ],
    commonSeverity: "low",
  },
  {
    name: "Pet Dander",
    category: "environmental",
    commonSymptoms: ["sneezing", "itchy eyes", "hives", "asthma attacks"],
    commonSeverity: "low",
  },
  {
    name: "Mold",
    category: "environmental",
    commonSymptoms: [
      "sneezing",
      "coughing",
      "itchy eyes",
      "asthma attacks",
    ],
    commonSeverity: "low",
  },
  {
    name: "Latex",
    category: "environmental",
    commonSymptoms: ["rash", "itching", "swelling", "breathing difficulty"],
    commonSeverity: "high",
  },

  // Other Allergies
  {
    name: "Contrast Dye (Medical)",
    category: "other",
    commonSymptoms: ["rash", "itching", "breathing difficulty", "anaphylaxis"],
    commonSeverity: "high",
  },
  {
    name: "Iodine",
    category: "other",
    commonSymptoms: ["rash", "swelling", "metallic taste", "breathing issues"],
    commonSeverity: "medium",
  },
  {
    name: "Local Anesthetics",
    category: "other",
    commonSymptoms: ["rash", "swelling", "breathing difficulty"],
    commonSeverity: "high",
  },
]

/**
 * Get popular allergies by category
 */
export function getPopularAllergiesByCategory(
  category: "drug" | "food" | "environmental" | "other",
): PopularAllergy[] {
  return popularAllergies.filter((allergy) => allergy.category === category)
}

/**
 * Search popular allergies by name
 */
export function searchPopularAllergies(query: string): PopularAllergy[] {
  const lower = query.toLowerCase().trim()
  if (!lower) return []
  return popularAllergies.filter(
    (allergy) =>
      allergy.name.toLowerCase().includes(lower) ||
      allergy.commonSymptoms.some((symptom) =>
        symptom.toLowerCase().includes(lower),
      ),
  )
}

/**
 * Get common symptoms for a medication
 */
export function getMedicinesForAllergy(
  allergyName: string,
): string[] {
  const allergy = popularAllergies.find(
    (a) => a.name.toLowerCase() === allergyName.toLowerCase(),
  )
  return allergy?.crossCheckMedicines ?? []
}

/**
 * Export allergy profile as JSON
 */
export function exportAllergyProfile(
  allergies: Array<{
    allergy: string
    severity: string
    category?: string
    symptoms?: string[]
    notes?: string
  }>,
): string {
  return JSON.stringify(
    {
      exportDate: new Date().toISOString(),
      allergyCount: allergies.length,
      allergies: allergies.map((a) => ({
        name: a.allergy,
        severity: a.severity,
        category: a.category || "other",
        symptoms: a.symptoms || [],
        notes: a.notes || "",
      })),
    },
    null,
    2,
  )
}

/**
 * Export allergy profile as CSV
 */
export function exportAllergyProfileCsv(
  allergies: Array<{
    allergy: string
    severity: string
    category?: string
    symptoms?: string[]
    notes?: string
  }>,
): string {
  const header = "Allergy Name,Severity,Category,Symptoms,Notes\n"
  const rows = allergies
    .map(
      (a) =>
        `"${a.allergy}","${a.severity}","${a.category || "other"}","${(a.symptoms || []).join("; '")}","${a.notes || ""}"`,
    )
    .join("\n")
  return header + rows
}

/**
 * Generate allergy emergency card text
 */
export function generateEmergencyCardText(
  allergies: Array<{
    allergy: string
    severity: string
    symptoms?: string[]
  }>,
): string {
  const dateStr = new Date().toLocaleDateString()
  const allergyList = allergies
    .map(
      (a) =>
        `• ${a.allergy} (${a.severity} severity)${a.symptoms ? ": " + a.symptoms.join(", ") : ""}`,
    )
    .join("\n")

  return `ALLERGY EMERGENCY CARD
Generated: ${dateStr}

ALLERGIES:
${allergyList}

INSTRUCTIONS:
- Show this card to medical professionals
- Mention all allergies before any medical procedure
- Keep this card with you at all times
- Update if new allergies are discovered`
}
