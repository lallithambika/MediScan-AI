/**
 * Timeline Management Module
 * Utility functions for managing medical event timelines
 */

import { addTimelineRecord } from "./recordService"
import type { TimelineRecord } from "./types"

/**
 * Timeline event types supported by the system
 */
export type TimelineEventType = "prescription" | "lab_report" | "schedule" | "medicine_added" | "medicine_stopped" | "allergy_added"

/**
 * Create a timeline event for a prescription scan
 */
export async function recordPrescriptionEvent(input: {
  userId: string
  prescriptionId: string
  medicineCount: number
  textPreview: string
  confidenceScore: number
  ocrSource?: string
}): Promise<void> {
  return addTimelineRecord({
    userId: input.userId,
    recordType: "prescription",
    referenceId: input.prescriptionId,
    meta: {
      medicineCount: input.medicineCount,
      textPreview: input.textPreview,
      confidenceScore: input.confidenceScore,
      ocrSource: input.ocrSource || "local",
      eventType: "prescription_scanned",
    },
  })
}

/**
 * Create a timeline event for a lab report upload
 */
export async function recordLabReportEvent(input: {
  userId: string
  labReportId: string
  fileName: string
  sourceType: "pdf" | "image" | "xlsx"
  testCount?: number
}): Promise<void> {
  return addTimelineRecord({
    userId: input.userId,
    recordType: "lab_report",
    referenceId: input.labReportId,
    meta: {
      fileName: input.fileName,
      sourceType: input.sourceType,
      testCount: input.testCount || 0,
      eventType: "lab_report_uploaded",
    },
  })
}

/**
 * Create a timeline event for a medicine dose
 */
export async function recordDoseEvent(input: {
  userId: string
  medicineId: string
  medicineName: string
  dosage: string
  timeSlot: "morning" | "afternoon" | "night"
  taken: boolean
}): Promise<void> {
  return addTimelineRecord({
    userId: input.userId,
    recordType: "schedule",
    referenceId: input.medicineId,
    meta: {
      medicineName: input.medicineName,
      dosage: input.dosage,
      timeSlot: input.timeSlot,
      taken: input.taken,
      eventType: input.taken ? "dose_taken" : "dose_missed",
    },
  })
}

/**
 * Create a timeline event for manual medicine entry
 */
export async function recordMedicineAddedEvent(input: {
  userId: string
  medicineId: string
  medicineName: string
  dosage: string
  frequency: string
  duration: number
}): Promise<void> {
  return addTimelineRecord({
    userId: input.userId,
    recordType: "schedule",
    referenceId: input.medicineId,
    meta: {
      medicineName: input.medicineName,
      dosage: input.dosage,
      frequency: input.frequency,
      duration: input.duration,
      eventType: "medicine_added_manually",
    },
  })
}

/**
 * Create a timeline event for medicine discontinuation
 */
export async function recordMedicineStoppedEvent(input: {
  userId: string
  medicineId: string
  medicineName: string
  reason?: string
}): Promise<void> {
  return addTimelineRecord({
    userId: input.userId,
    recordType: "schedule",
    referenceId: input.medicineId,
    meta: {
      medicineName: input.medicineName,
      reason: input.reason || "Unknown",
      eventType: "medicine_stopped",
    },
  })
}

/**
 * Create a timeline event for allergy detection
 */
export async function recordAllergyEvent(input: {
  userId: string
  allergyId: string
  allergyName: string
  severity: "low" | "medium" | "high"
}): Promise<void> {
  return addTimelineRecord({
    userId: input.userId,
    recordType: "prescription",
    referenceId: input.allergyId,
    meta: {
      allergyName: input.allergyName,
      severity: input.severity,
      eventType: "allergy_detected",
    },
  })
}

/**
 * Format timeline record for display
 */
export function formatTimelineRecord(record: TimelineRecord): {
  title: string
  subtitle: string
  icon: string
  color: string
} {
  const meta = record.meta as Record<string, unknown>
  const eventType = meta.eventType as string || ""

  switch (record.recordType) {
    case "prescription":
      if (eventType === "allergy_detected") {
        return {
          title: "Allergy Detected",
          subtitle: `${meta.allergyName} (${meta.severity} severity)`,
          icon: "⚠️",
          color: "text-red-600",
        }
      }
      return {
        title: "Prescription Scanned",
        subtitle: `${meta.medicineCount} medicine${meta.medicineCount !== 1 ? "s" : ""} extracted`,
        icon: "📸",
        color: "text-blue-600",
      }

    case "lab_report":
      return {
        title: "Lab Report Uploaded",
        subtitle: `${meta.testCount} test${meta.testCount !== 1 ? "s" : ""} from ${(meta.sourceType as string || "").toUpperCase()}`,
        icon: "🧪",
        color: "text-purple-600",
      }

    case "schedule":
      if (eventType === "dose_taken") {
        return {
          title: "Dose Taken",
          subtitle: `${meta.medicineName} - ${meta.timeSlot}`,
          icon: "✅",
          color: "text-green-600",
        }
      } else if (eventType === "dose_missed") {
        return {
          title: "Dose Missed",
          subtitle: `${meta.medicineName} - ${meta.timeSlot}`,
          icon: "❌",
          color: "text-red-600",
        }
      } else if (eventType === "medicine_added_manually") {
        return {
          title: "Medicine Added",
          subtitle: `${meta.medicineName} - ${meta.frequency}`,
          icon: "➕",
          color: "text-blue-600",
        }
      } else if (eventType === "medicine_stopped") {
        return {
          title: "Medicine Stopped",
          subtitle: `${meta.medicineName}`,
          icon: "⏹️",
          color: "text-orange-600",
        }
      }
      return {
        title: "Schedule Update",
        subtitle: meta.medicineName as string || "Unknown",
        icon: "📋",
        color: "text-slate-600",
      }

    default:
      return {
        title: "Event",
        subtitle: "Unknown event type",
        icon: "📌",
        color: "text-slate-600",
      }
  }
}

/**
 * Group timeline records by date
 */
export function groupTimelineByDate(records: TimelineRecord[]): Record<string, TimelineRecord[]> {
  const grouped: Record<string, TimelineRecord[]> = {}

  records.forEach((record) => {
    const date = new Date(record.occurredAt)
    const dateKey = date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })

    if (!grouped[dateKey]) {
      grouped[dateKey] = []
    }
    grouped[dateKey].push(record)
  })

  return grouped
}

/**
 * Filter timeline records by type and date range
 */
export function filterTimelineRecords(
  records: TimelineRecord[],
  filters?: {
    types?: Array<"prescription" | "lab_report" | "schedule">
    startDate?: Date
    endDate?: Date
    searchQuery?: string
  },
): TimelineRecord[] {
  let filtered = records

  if (filters?.types && filters.types.length > 0) {
    filtered = filtered.filter((r) => filters.types!.includes(r.recordType))
  }

  if (filters?.startDate) {
    filtered = filtered.filter((r) => new Date(r.occurredAt) >= filters.startDate!)
  }

  if (filters?.endDate) {
    filtered = filtered.filter((r) => new Date(r.occurredAt) <= filters.endDate!)
  }

  if (filters?.searchQuery) {
    const query = filters.searchQuery.toLowerCase()
    filtered = filtered.filter((r) => JSON.stringify(r.meta).toLowerCase().includes(query))
  }

  return filtered
}

/**
 * Get timeline statistics
 */
export function getTimelineStats(records: TimelineRecord[]): {
  totalEvents: number
  prescriptionCount: number
  labReportCount: number
  scheduleCount: number
  dateRange: { start: Date | null; end: Date | null }
} {
  const stats = {
    totalEvents: records.length,
    prescriptionCount: records.filter((r) => r.recordType === "prescription").length,
    labReportCount: records.filter((r) => r.recordType === "lab_report").length,
    scheduleCount: records.filter((r) => r.recordType === "schedule").length,
    dateRange: {
      start: records.length > 0 ? new Date(records[records.length - 1].occurredAt) : null,
      end: records.length > 0 ? new Date(records[0].occurredAt) : null,
    },
  }

  return stats
}
