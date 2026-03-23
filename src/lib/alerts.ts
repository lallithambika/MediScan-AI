import { MEDICINE_DATA } from "./medicineData"
import type { AllergyProfile, AllergySeverity, Medicine, RiskLevel } from "./types"

export function computeAllergyAssessment(
  medicine: Medicine,
  allergies: AllergyProfile[],
): {
  riskLevel: RiskLevel
  matchedAllergy?: string
  allergySeverity?: AllergySeverity
  alternativeSuggestion?: string
} {
  if (!allergies.length) return { riskLevel: "safe" }
  const normalizedName = medicine.normalizedName.toLowerCase()
  const medicineRef = MEDICINE_DATA.find(
    (entry) =>
      entry.name.toLowerCase() === normalizedName ||
      entry.aliases.some((alias) => alias.toLowerCase() === normalizedName),
  )

  const matched = allergies.find((item) => {
    const allergy = item.allergy.toLowerCase()
    const keywordMatch =
      medicineRef?.allergyKeywords.some((keyword) => keyword.toLowerCase().includes(allergy) || allergy.includes(keyword.toLowerCase())) ??
      false
    return normalizedName.includes(allergy) || allergy.includes(normalizedName) || keywordMatch
  })

  if (!matched) return { riskLevel: "safe" }
  return {
    riskLevel: "allergy_risk",
    matchedAllergy: matched.allergy,
    allergySeverity: matched.severity,
    alternativeSuggestion: "Consult your doctor for a safer alternative.",
  }
}

export function computeExpiryRisk(expiryDate?: string): RiskLevel {
  if (!expiryDate) return "safe"
  const today = new Date()
  const expiry = new Date(expiryDate)
  if (Number.isNaN(expiry.getTime())) return "safe"
  const diffDays = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  if (diffDays < 0) return "expired"
  if (diffDays <= 30) return "expiring_soon"
  return "safe"
}
