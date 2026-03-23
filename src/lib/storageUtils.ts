import type { Prescription } from "./types"

const HISTORY_KEY = "mediscan_history"
const LATEST_KEY = "mediscan_latest"
const ALLERGIES_KEY = "mediscan_allergies"

export function saveLatestPrescription(prescription: Prescription) {
  try {
    localStorage.setItem(LATEST_KEY, JSON.stringify(prescription))
  } catch {
    // Ignore quota/permission issues in MVP fallback mode.
  }
}

export function loadLatestPrescription(): Prescription | null {
  try {
    const raw = localStorage.getItem(LATEST_KEY)
    if (!raw) return null
    return JSON.parse(raw) as Prescription
  } catch {
    return null
  }
}

export function savePrescriptionHistory(history: Prescription[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history))
  } catch {
    // Ignore quota/permission issues in MVP fallback mode.
  }
}

export function loadPrescriptionHistory(): Prescription[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    if (!raw) return []
    return JSON.parse(raw) as Prescription[]
  } catch {
    return []
  }
}

export function saveLocalAllergies(allergies: Array<{ allergy: string; severity: string }>) {
  try {
    localStorage.setItem(ALLERGIES_KEY, JSON.stringify(allergies))
  } catch {
    // Ignore local persistence failures.
  }
}

export function loadLocalAllergies(): Array<{ allergy: string; severity: string }> {
  try {
    const raw = localStorage.getItem(ALLERGIES_KEY)
    if (!raw) return []
    return JSON.parse(raw) as Array<{ allergy: string; severity: string }>
  } catch {
    return []
  }
}
