import { resolveMedicineValidation } from "./medicineData"
import { frequencyToSchedule } from "./scheduleUtils"
import type { Medicine, ParseResult, VerificationStatus } from "./types"

const medicineLinePattern =
  /([a-zA-Z][a-zA-Z0-9\s\-\.\/]{1,50}?)\s+(?:(\d+(?:\.\d+)?)\s?(?:mg|gm|g|ml|mcg|iu|units|tablet|tab|capsule|cap|caplet)?)?(?:\s+((?:once|twice|thrice)\s+(?:daily|a\s+day)|(?:every|each)\s+(?:morning|night|evening|afternoon)|before\s+(?:food|meals)|after\s+(?:food|meals)|daily|sos|as\s+needed))?/i
const medicineKeywordPattern = /\b(mg|gm|ml|mcg|iu|tablet|tab|capsule|cap|caplet|ointment|syrup|solution)\b/i
const excludedLabTerms = /\b(hemoglobin|mch|rbc|wbc|glucose|protein|test|report|result|blood|urine|stool)\b/i

function normalizeText(text: string): string {
  return text
    .replace(/[^\w\s./:-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
}

function normalizeName(name: string): string {
  return name
    .replace(/\b(tablet|tab|capsule|cap|caplet|ointment|gel|syrup|solution|suspension|injection|drops)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim()
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function extractField(line: string, labels: string[]): string | undefined {
  const lower = line.toLowerCase()
  const label = labels.find((item) => lower.startsWith(item))
  if (!label) return undefined
  const value = line.slice(label.length).replace(/^[:\s-]+/, "").trim()
  return value || undefined
}

export function parsePrescriptionText(rawText: string): ParseResult {
  const normalizedText = normalizeText(rawText)
  const rawLines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  let doctorName: string | undefined
  let patientName: string | undefined
  const medicines: Medicine[] = []
  let structuredMatches = 0

  for (const line of rawLines) {
    doctorName = doctorName ?? extractField(line, ["doctor", "dr", "dr.", "doctor name"])
    patientName = patientName ?? extractField(line, ["patient", "pt", "patient name"])

    const normalizedLine = line.toLowerCase()
    
    // Skip lab test lines
    if (excludedLabTerms.test(normalizedLine)) continue
    
    // Skip lines that are too short or are clearly not medicine lines
    if (line.length < 5 || /^[\d\s\.\-:,]*$/.test(line)) continue

    // Check if line likely contains a medicine (has medical keywords or reasonable formatting)
    const likelyMedicineLine = medicineKeywordPattern.test(normalizedLine) || 
                               /\d+\s*(?:mg|ml|g|gm|iu|mcg)/i.test(normalizedLine) ||
                               /(?:once|twice|thrice|daily|morning|evening|night|sos|as\s+needed)/i.test(normalizedLine)
    
    if (!likelyMedicineLine) continue

    // Try to match the medicine pattern
    const match = normalizedLine.match(medicineLinePattern)
    if (!match || !match[1]) continue

    const parsedName = normalizeName(match[1] ?? "")
    if (!parsedName || parsedName.length < 2) continue

    const dosage = (match[2] ?? "Not specified").trim()
    const frequency = (match[3] ?? "Not specified").trim().toLowerCase()
    
    // Try to validate medicine
    const validation = resolveMedicineValidation(parsedName)
    const verificationStatus = validation.status
    const validation_confidence = validation.confidence ?? 0
    
    // Calculate per-medicine confidence (0-100)
    const medicineConfidence = calculateMedicineConfidence(
      parsedName,
      dosage,
      frequency,
      verificationStatus,
      validation_confidence,
      line
    )
    
    // Generate confidence reasons
    const confidenceReasons = generateConfidenceReasons(
      dosage,
      frequency,
      verificationStatus,
      medicineConfidence
    )
    
    // Generate low confidence reasons
    const lowConfidenceReasons = generateLowConfidenceReasons(
      parsedName,
      dosage,
      verificationStatus,
      medicineConfidence
    )
    
    // Get alternative interpretations
    const alternativeInterpretations = generateAlternatives(parsedName, validation_confidence)
    
    // Weight verification differently
    let matchWeight = 0
    if (verificationStatus === "verified") {
      matchWeight = 1
    } else if (verificationStatus === "uncertain") {
      // For uncertain matches, use the confidence score as weight
      matchWeight = validation_confidence / 100
    }
    structuredMatches += matchWeight

    medicines.push({
      id: makeId(),
      name: validation.reference?.name ?? parsedName,
      normalizedName: parsedName.toLowerCase(),
      dosage,
      frequency,
      schedule: frequencyToSchedule(frequency),
      verificationStatus,
      riskLevel: "safe",
      notes:
        verificationStatus !== "verified"
          ? "Could not fully validate this medicine. No assumptions made."
          : undefined,
      medicineConfidence,
      confidenceReasons,
      lowConfidenceReasons,
      alternativeInterpretations,
      ocrText: line.trim(),
      validationSource: validation.source,
      validationConfidenceScore: validation.confidence,
    })
  }

  const confidenceScore = medicines.length
    ? Math.round((structuredMatches / medicines.length) * 100)
    : Math.min(30, Math.round((normalizedText.length / 120) * 100))

  return { medicines, normalizedText, doctorName, patientName, confidenceScore }
}

// Helper: Calculate per-medicine confidence score
function calculateMedicineConfidence(
  _medicineName: string,
  dosage: string,
  frequency: string,
  status: VerificationStatus,
  validationConfidence: number,
  ocrLine: string
): number {
  let score = 50 // baseline

  // Verification status heavily impacts confidence
  if (status === "verified") {
    score = Math.min(100, validationConfidence + 30)
  } else if (status === "uncertain") {
    score = Math.max(50, validationConfidence)
  } else {
    score = Math.max(30, validationConfidence - 20)
  }

  // Dosage specified = +15 points
  if (dosage && dosage !== "Not specified" && /\d+/.test(dosage)) {
    score = Math.min(100, score + 15)
  }

  // Frequency specified = +10 points
  if (frequency && frequency !== "not specified") {
    score = Math.min(100, score + 10)
  }

  // Clear OCR line = +5 points
  if (ocrLine.length > 20 && !/\?|unclear|illegible/i.test(ocrLine)) {
    score = Math.min(100, score + 5)
  }

  return Math.round(Math.max(10, score))
}

// Helper: Generate positive confidence reasons
function generateConfidenceReasons(
  dosage: string,
  frequency: string,
  status: VerificationStatus,
  confidence: number
): string[] {
  const reasons: string[] = []

  if (status === "verified") {
    reasons.push("✓ Medicine found in verified database")
  } else if (status === "uncertain") {
    reasons.push("⚠ Medicine likely recognized but marked for review")
  }

  if (dosage && dosage !== "Not specified" && /\d+/.test(dosage)) {
    reasons.push("✓ Dosage clearly specified")
  }

  if (frequency && frequency !== "not specified") {
    reasons.push("✓ Frequency/schedule clearly specified")
  }

  if (confidence >= 80) {
    reasons.push("✓ High text clarity from OCR")
  }

  return reasons.length > 0 ? reasons : ["✓ Basic medicine structure recognized"]
}

// Helper: Generate reasons why confidence might be low
function generateLowConfidenceReasons(
  name: string,
  dosage: string,
  status: VerificationStatus,
  confidence: number
): string[] {
  const reasons: string[] = []

  if (status === "not_found") {
    reasons.push("⚠ Medicine not found in database - check spelling")
  }

  if (!dosage || dosage === "Not specified") {
    reasons.push("⚠ Dosage was not clearly specified")
  }

  if (confidence < 60) {
    reasons.push("⚠ OCR text may have been unclear - verify manually")
  }

  if (name.length < 3) {
    reasons.push("⚠ Medicine name is very short - could be abbreviation")
  }

  return reasons
}

// Helper: Generate alternative interpretations
function generateAlternatives(
  name: string,
  confidence: number
): Array<{ name: string; confidence: number; reason: string }> {
  const alternatives: Array<{ name: string; confidence: number; reason: string }> = []

  // Common misreadings
  const commonMisreadings: Record<string, string[]> = {
    aspirin: ["Asprin", "Asprin"],
    ibuprofen: ["Ibuprofen", "Ibupropen"],
    paracetamol: ["Paracetamol", "Paracetamol"],
    clopidogrel: ["Clopidogrel", "Clopidpgrel"],
  }

  const lowerName = name.toLowerCase()
  if (lowerName in commonMisreadings && confidence < 90) {
    commonMisreadings[lowerName].forEach((alt) => {
      alternatives.push({
        name: alt,
        confidence: Math.max(50, confidence - 10),
        reason: "Common OCR misreading",
      })
    })
  }

  return alternatives
}

export const parseMedicines = parsePrescriptionText
