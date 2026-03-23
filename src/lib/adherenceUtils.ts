/**
 * Adherence tracking and calculation utilities
 * Tracks medicine intake compliance and calculates useful metrics
 */

import type { DailyDoseRecord } from "./types"

/**
 * Calculate end date based on start date and duration
 */
export function calculateEndDate(startDate?: string, duration?: number): string | undefined {
  if (!startDate || !duration) return undefined
  const start = new Date(startDate)
  const end = new Date(start)
  end.setDate(end.getDate() + duration)
  return end.toISOString().split("T")[0]
}

/**
 * Calculate remaining days for a medicine course
 */
export function calculateRemainingDays(startDate?: string, duration?: number, endDate?: string): number {
  if (!startDate || !duration) return 0
  
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  const end = new Date(endDate || calculateEndDate(startDate, duration) || "")
  end.setHours(0, 0, 0, 0)
  
  if (isNaN(end.getTime())) return 0
  
  const remaining = Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  return Math.max(0, remaining)
}

/**
 * Calculate percentage of days completed
 */
export function calculateCompletionPercentage(startDate?: string, duration?: number): number {
  if (!startDate || !duration) return 0

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const start = new Date(startDate)
  start.setHours(0, 0, 0, 0)

  const daysElapsed = Math.ceil((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
  const completed = Math.max(0, Math.min(daysElapsed, duration))

  return Math.round((completed / duration) * 100)
}

/**
 * Calculate adherence percentage based on dose records
 * Adherence = (doses taken / expected doses) * 100
 */
export function calculateAdherencePercentage(
  frequency: string,
  doseRecords?: DailyDoseRecord[],
  startDate?: string,
  duration?: number,
): number {
  if (!startDate || !duration || !doseRecords || doseRecords.length === 0) {
    return 0
  }

  const todayStr = new Date().toISOString().split("T")[0]
  const recordsByDate = new Map(doseRecords.map((r) => [r.date, r]))

  let totalExpected = 0
  let totalTaken = 0

  // Calculate days elapsed
  const start = new Date(startDate)
  const end = new Date(startDate)
  end.setDate(end.getDate() + duration)
  const today = new Date(todayStr)

  // Only count up to today
  const finalDate = new Date(Math.min(end.getTime(), today.getTime()))

  for (let d = new Date(start); d <= finalDate; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split("T")[0]
    const record = recordsByDate.get(dateStr)

    // Count expected doses for this day based on frequency
    if (frequency.toLowerCase().includes("once")) {
      totalExpected += 1
      if (record?.morning || record?.afternoon || record?.night) totalTaken += 1
    } else if (frequency.toLowerCase().includes("twice")) {
      totalExpected += 2
      if (record?.morning) totalTaken += 1
      if (record?.night) totalTaken += 1
    } else if (frequency.toLowerCase().includes("thrice")) {
      totalExpected += 3
      if (record?.morning) totalTaken += 1
      if (record?.afternoon) totalTaken += 1
      if (record?.night) totalTaken += 1
    }
  }

  return totalExpected === 0 ? 0 : Math.round((totalTaken / totalExpected) * 100)
}

/**
 * Calculate consistency streak
 * Streak = consecutive days of perfect adherence (all scheduled doses taken)
 */
export function calculateStreak(frequency: string, doseRecords?: DailyDoseRecord[], startDate?: string): number {
  if (!startDate || !doseRecords || doseRecords.length === 0) {
    return 0
  }

  const recordsByDate = new Map(doseRecords.map((r) => [r.date, r]))
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  let streak = 0
  const freq = frequency.toLowerCase()

  // Start from today and go backwards
  for (let d = new Date(today); ; d.setDate(d.getDate() - 1)) {
    const dateStr = d.toISOString().split("T")[0]
    const record = recordsByDate.get(dateStr)

    if (!record) break

    let isComplete = false

    if (freq.includes("once")) {
      isComplete = !!(record.morning || record.afternoon || record.night)
    } else if (freq.includes("twice")) {
      isComplete = !!(record.morning && record.night) || (!!(record.morning || record.afternoon) && !!(record.afternoon || record.night))
    } else if (freq.includes("thrice")) {
      isComplete = !!(record.morning && record.afternoon && record.night)
    }

    if (isComplete) {
      streak += 1
    } else {
      break
    }
  }

  return streak
}

/**
 * Mark a dose as taken
 */
export function markDoseTaken(
  doseRecords: DailyDoseRecord[] | undefined,
  date: string,
  timeSlot: "morning" | "afternoon" | "night",
): DailyDoseRecord[] {
  const records = doseRecords ? [...doseRecords] : []
  let record = records.find((r) => r.date === date)

  if (!record) {
    record = { date }
    records.push(record)
  }

  record[timeSlot] = true

  // Sort by date
  records.sort((a, b) => a.date.localeCompare(b.date))

  return records
}

/**
 * Mark a dose as skipped/not taken
 */
export function markDoseSkipped(
  doseRecords: DailyDoseRecord[] | undefined,
  date: string,
  timeSlot: "morning" | "afternoon" | "night",
): DailyDoseRecord[] {
  const records = doseRecords ? [...doseRecords] : []
  let record = records.find((r) => r.date === date)

  if (!record) {
    record = { date }
    records.push(record)
  }

  record[timeSlot] = false

  records.sort((a, b) => a.date.localeCompare(b.date))

  return records
}

/**
 * Reset/clear a dose record
 */
export function markDoseReset(
  doseRecords: DailyDoseRecord[] | undefined,
  date: string,
  timeSlot: "morning" | "afternoon" | "night",
): DailyDoseRecord[] {
  const records = doseRecords ? [...doseRecords] : []
  const record = records.find((r) => r.date === date)

  if (record) {
    // Delete the property to reset it to undefined
    delete record[timeSlot]
    
    // If all properties are undefined (only 'date' exists), we could remove the record,
    // but keeping it maintains date history. Optionally remove empty records:
    // if (Object.keys(record).length === 1) {
    //   records = records.filter((r) => r.date !== date)
    // }
  }

  records.sort((a, b) => a.date.localeCompare(b.date))

  return records
}

/**
 * Get doses for today
 */
export function getDosesForToday(frequency: string): ("morning" | "afternoon" | "night")[] {
  const freq = frequency.toLowerCase()

  if (freq.includes("once")) return ["morning"]
  if (freq.includes("twice")) return ["morning", "night"]
  if (freq.includes("thrice")) return ["morning", "afternoon", "night"]

  return ["morning"]
}

/**
 * Check if medicine course is about to end
 */
export function isNearCompletion(remaining?: number, threshold: number = 3): boolean {
  return remaining !== undefined && remaining > 0 && remaining <= threshold
}

/**
 * Check if medicine course is completed
 */
export function isCourseCompleted(remaining?: number): boolean {
  return remaining === 0
}

/**
 * Format remaining days message
 */
export function formatRemainingMessage(remaining?: number): string {
  if (!remaining) return "Course completed"
  if (remaining === 1) return "1 day remaining"
  return `${remaining} days remaining`
}
