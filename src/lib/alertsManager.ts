/**
 * Alert management system
 * Handles alert generation, conflict detection, and time-based triggers
 */

import type { Medicine, MedicineAlert, TimeSlot } from "./types"
import { isNearCompletion } from "./adherenceUtils"
import { getTimeBasedReminder } from "./medicineReminders"

const TIME_SLOT_HOURS: Record<TimeSlot, number> = {
  morning: 9,
  afternoon: 14,
  night: 21,
}

/**
 * Get current time slot
 */
export function getCurrentTimeSlot(): TimeSlot {
  const hour = new Date().getHours()

  if (hour >= 5 && hour < 12) return "morning"
  if (hour >= 12 && hour < 18) return "afternoon"
  return "night"
}

/**
 * Get time until next dose in hours
 */
export function getTimeUntilNextDose(timeSlot: TimeSlot): number {
  const now = new Date()
  const currentHour = now.getHours()
  const currentMinutes = now.getMinutes()

  const targetHour = TIME_SLOT_HOURS[timeSlot]
  let diff = targetHour - currentHour

  if (diff < 0) {
    diff += 24
  }

  if (diff === 0 && currentMinutes > 0) {
    diff -= 1
  }

  return diff
}

/**
 * Check if it's time for a dose
 * Returns true if current hour matches dose time (within current hour)
 */
export function isTimeForDose(timeSlot: TimeSlot, windowMinutes: number = 60): boolean {
  const hour = new Date().getHours()
  const targetHour = TIME_SLOT_HOURS[timeSlot]

  return hour === targetHour || (hour === targetHour + 1 && new Date().getMinutes() <= windowMinutes)
}

/**
 * Detect drug conflicts (multiple medicines at same time)
 */
export function detectDrugConflicts(medicines: Medicine[]): Map<TimeSlot, Medicine[]> {
  const conflicts = new Map<TimeSlot, Medicine[]>()

  const timeSlots: TimeSlot[] = ["morning", "afternoon", "night"]

  for (const slot of timeSlots) {
    const medicinesAtSlot = medicines.filter((m) => m.schedule.includes(slot))

    if (medicinesAtSlot.length > 1) {
      conflicts.set(slot, medicinesAtSlot)
    }
  }

  return conflicts
}

/**
 * Generate scheduled dose alert
 */
export function generateScheduledAlert(medicine: Medicine, timeSlot: TimeSlot): MedicineAlert {
  return {
    id: `alert-${medicine.id}-${timeSlot}-${Date.now()}`,
    medicineId: medicine.id,
    medicineName: medicine.name,
    type: "scheduled",
    timeSlot,
    message: getTimeBasedReminder(medicine.name, timeSlot, medicine.dosage),
    severity: "info",
    timestamp: new Date().toISOString(),
    dismissed: false,
  }
}

/**
 * Generate missed dose alert
 */
export function generateMissedDoseAlert(medicine: Medicine, timeSlot: TimeSlot, date: string): MedicineAlert {
  return {
    id: `alert-missed-${medicine.id}-${date}-${timeSlot}`,
    medicineId: medicine.id,
    medicineName: medicine.name,
    type: "missed",
    timeSlot,
    message: `⚠️ You missed your ${timeSlot} dose of ${medicine.name}. Please take it as soon as possible.`,
    severity: "warning",
    timestamp: new Date().toISOString(),
    dismissed: false,
  }
}

/**
 * Generate completion warning alert
 */
export function generateCompletionWarning(medicine: Medicine, remainingDays: number): MedicineAlert {
  return {
    id: `alert-completion-${medicine.id}-${Date.now()}`,
    medicineId: medicine.id,
    medicineName: medicine.name,
    type: "completion_warning",
    timeSlot: "morning",
    message: `⏰ ${medicine.name} is running out! Only ${remainingDays} day${remainingDays !== 1 ? "s" : ""} of medicine remaining. Refill soon!`,
    severity: "warning",
    timestamp: new Date().toISOString(),
    dismissed: false,
  }
}

/**
 * Generate conflict alert
 */
export function generateConflictAlert(medicinesInConflict: Medicine[], timeSlot: TimeSlot): MedicineAlert {
  const names = medicinesInConflict.map((m) => m.name).join(", ")

  return {
    id: `alert-conflict-${timeSlot}-${Date.now()}`,
    medicineId: medicinesInConflict[0]?.id || "",
    medicineName: names,
    type: "conflict",
    timeSlot,
    message: `⚠️ Multiple medicines scheduled together: ${names}.`,
    severity: "warning",
    timestamp: new Date().toISOString(),
    dismissed: false,
  }
}

/**
 * Generate reminder suggestion alert
 */
export function generateRemindersAlert(
  medicine: Medicine,
  reminder: { title: string; description: string; icon: string },
): MedicineAlert {
  return {
    id: `alert-reminder-${medicine.id}-${Date.now()}`,
    medicineId: medicine.id,
    medicineName: medicine.name,
    type: "reminder_suggestion",
    timeSlot: "morning",
    message: `${reminder.icon} ${reminder.title}: ${reminder.description}`,
    severity: "info",
    timestamp: new Date().toISOString(),
    dismissed: false,
  }
}

/**
 * Process alerts for current time
 * Returns all alerts that should be shown right now
 * Now includes retroactive missed dose detection
 */
export function getCurrentAlerts(
  medicines: Medicine[],
  previousAlerts: MedicineAlert[] = [],
): MedicineAlert[] {
  const alerts: MedicineAlert[] = []
  const currentSlot = getCurrentTimeSlot()
  
  // Helper to get yesterday's date
  const getYesterdayDate = (): string => {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    return yesterday.toISOString().split('T')[0]
  }
  
  // Helper to check if dose was taken
  const wasDoseTaken = (medicine: Medicine, date: string, slot: TimeSlot): boolean => {
    if (!medicine.doseRecords) return false
    const record = medicine.doseRecords.find((r) => r.date === date)
    if (!record) return false
    return record[slot] === true
  }

  // Generate scheduled dose alerts
  for (const medicine of medicines) {
    if (medicine.schedule.includes(currentSlot)) {
      // Check if alert already exists in previous alerts
      const exists = previousAlerts.some(
        (a) => a.type === "scheduled" && a.medicineId === medicine.id && a.timeSlot === currentSlot && !a.dismissed,
      )

      if (!exists) {
        alerts.push(generateScheduledAlert(medicine, currentSlot))
      }
    }

    // ✅ NEW: Check for MISSED DOSES from yesterday and earlier
    // Only check after the time slot has passed
    const yesterday = getYesterdayDate()
    for (const slot of medicine.schedule as TimeSlot[]) {
      // Skip if dose was already taken
      if (wasDoseTaken(medicine, yesterday, slot)) continue
      
      // Generate missed dose alert for yesterday if we're past that time slot today
      const slotHour = TIME_SLOT_HOURS[slot]
      const now = new Date()
      
      // Show missed alert if current hour is after the dose time slot
      if (now.getHours() > slotHour) {
        const doesAlertExist = previousAlerts.some(
          (a) => a.type === "missed" && a.medicineId === medicine.id && a.timeSlot === slot && !a.dismissed
        )
        
        if (!doesAlertExist) {
          alerts.push(generateMissedDoseAlert(medicine, slot, yesterday))
        }
      }
    }

    // Check for completion warnings (fixed: check any time slot, not just morning)
    if (isNearCompletion(medicine.endDate ? getRemainingDays(medicine.endDate) : undefined)) {
      const exists = previousAlerts.some((a) => a.type === "completion_warning" && a.medicineId === medicine.id && !a.dismissed)

      if (!exists) {
        const remaining = medicine.endDate ? getRemainingDays(medicine.endDate) : 0
        alerts.push(generateCompletionWarning(medicine, remaining))
      }
    }
  }

  // Check for conflicts
  const conflicts = detectDrugConflicts(medicines)
  for (const [slot, conflictingMedicines] of conflicts.entries()) {
    if (slot === currentSlot) {
      const exists = previousAlerts.some((a) => a.type === "conflict" && a.timeSlot === slot && !a.dismissed)

      if (!exists) {
        alerts.push(generateConflictAlert(conflictingMedicines, slot))
      }
    }
  }

  return alerts
}

/**
 * Helper to calculate remaining days from end date
 */
function getRemainingDays(endDateStr: string): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const endDate = new Date(endDateStr)
  endDate.setHours(0, 0, 0, 0)

  const remaining = Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  return Math.max(0, remaining)
}

/**
 * Dismiss an alert
 */
export function dismissAlert(alerts: MedicineAlert[], alertId: string): MedicineAlert[] {
  return alerts.map((a) => (a.id === alertId ? { ...a, dismissed: true } : a))
}

/**
 * Clear dismissed alerts older than a certain time
 */
export function clearOldDismissedAlerts(alerts: MedicineAlert[], hoursOld: number = 24): MedicineAlert[] {
  const cutoff = new Date(Date.now() - hoursOld * 60 * 60 * 1000)

  return alerts.filter((a) => {
    if (!a.dismissed) return true
    const alertTime = new Date(a.timestamp)
    return alertTime > cutoff
  })
}
