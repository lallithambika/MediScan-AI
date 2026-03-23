export type VerificationStatus = "verified" | "uncertain" | "not_found"
export type RiskLevel = "safe" | "allergy_risk" | "expired" | "expiring_soon"
export type TimeSlot = "morning" | "afternoon" | "night"
export type AllergySeverity = "low" | "medium" | "high"
export type InteractionRisk = "low" | "medium" | "high"

export interface DailyDoseRecord {
  date: string // YYYY-MM-DD
  morning?: boolean
  afternoon?: boolean
  night?: boolean
}

export interface Medicine {
  id: string
  name: string
  normalizedName: string
  dosage: string
  frequency: string
  schedule: TimeSlot[]
  verificationStatus: VerificationStatus
  riskLevel: RiskLevel
  expiryDate?: string
  notes?: string
  // Tracking fields
  startDate?: string // YYYY-MM-DD
  duration?: number // days
  endDate?: string // YYYY-MM-DD (calculated)
  doseRecords?: DailyDoseRecord[]
  adherencePercentage?: number
  streak?: number // consecutive days
  completionStatus?: "ongoing" | "completed" | "discontinued"
  matchedAllergy?: string
  allergySeverity?: AllergySeverity
  alternativeSuggestion?: string
  // Confidence & Transparency Fields
  medicineConfidence?: number // 0-100, per-medicine confidence score
  confidenceReasons?: string[] // Why confidence is this score (e.g., "Clear handwriting", "Medicine in database", "Dosage pattern common")
  lowConfidenceReasons?: string[] // Why confidence might be low (e.g., "Handwriting unclear", "Not in database", "Unusual dosage")
  alternativeInterpretations?: Array<{
    name: string
    confidence: number
    reason: string
  }> // What else this could have been
  ocrText?: string // Raw OCR text for this medicine (the extracted line)
  validationSource?: string // e.g., "CDSCO" | "PMBJP" | "1mg" — which dataset verified this medicine
  validationConfidenceScore?: number // 0-100, result from dataset matching
}

export interface MedicineAlert {
  id: string
  medicineId: string
  medicineName: string
  type: "scheduled" | "missed" | "completion_warning" | "conflict" | "reminder_suggestion"
  timeSlot: TimeSlot
  message: string
  severity: "info" | "warning" | "critical"
  timestamp: string
  dismissed: boolean
}

export interface LabAlert {
  id: string
  reportId: string
  testId: string
  testName: string
  type: "high" | "low" | "invalid"
  message: string
  severity: "warning" | "critical"
  timestamp: string
  dismissed: boolean
}

export interface Prescription {
  id: string
  uploadDate?: string
  createdAt: string
  rawText?: string
  extractedText: string
  doctorName?: string
  patientName?: string
  medicines: Medicine[]
  userAllergies?: string[]
  imageUrl?: string
  confidenceScore?: number
  ocrSource?: string // "HuggingFace" | "GoogleVision" | "TextExtraction" | "Local-Tesseract"
}

export interface DrugConflict {
  id: string
  medicineA: string
  medicineB: string
  pairKey: string
  riskLevel: InteractionRisk
  note?: string
}

export interface LabReport {
  id: string
  userId: string
  sourceType: "pdf" | "image" | "xlsx" | "manual"
  fileName?: string
  reportDate?: string
  createdAt: string
}

export interface LabTest {
  id: string
  reportId: string
  userId: string
  testName: string
  value: number | null
  unit: string | null
  normalizedValue: number | null
  normalizedUnit: string | null
  status: "low" | "normal" | "high" | "invalid"
  observedAt?: string
  panel?: string
}

export interface TimelineRecord {
  id: string
  userId: string
  recordType: "prescription" | "lab_report" | "schedule"
  referenceId: string
  occurredAt: string
  meta: Record<string, unknown>
}

export interface OcrResult {
  text: string
  confidence?: number
  source?: string // "HuggingFace" | "GoogleVision" | "TextExtraction" | "Local-Tesseract"
}

export interface ParseResult {
  medicines: Medicine[]
  normalizedText: string
  doctorName?: string
  patientName?: string
  confidenceScore: number
}

export interface MediScanState {
  isLoading: boolean
  error: string | null
  currentPrescription: Prescription | null
  history: Prescription[]
  labReports: LabReport[]
  labTests: LabTest[]
  labAlerts: LabAlert[]
  conflicts: DrugConflict[]
  userAllergies: string[]
  allergyProfiles: AllergyProfile[]
  alerts: MedicineAlert[]
}

export interface MedicineReference {
  name: string
  aliases: string[]
  allergyKeywords: string[]
}

export interface AllergyReactionRecord {
  date: string // YYYY-MM-DD
  symptoms: string[]
  severity: AllergySeverity
  notes?: string
}

export interface AllergyProfile {
  id: string
  userId: string
  allergy: string
  severity: AllergySeverity
  category?: "drug" | "food" | "environmental" | "other" // optional for backward compatibility
  symptoms?: string[] // e.g., ["rash", "itching", "swelling"]
  notes?: string // Additional personal notes
  reactions?: AllergyReactionRecord[] // History of reactions
  createdAt: string
  lastReactionDate?: string
}
