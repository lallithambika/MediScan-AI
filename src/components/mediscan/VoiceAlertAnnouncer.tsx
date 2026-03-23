/**
 * Automatic voice announcement for medicine reminders
 * Announces scheduled doses when it's time to take medicine
 */

import { useEffect, useRef } from "react"
import type { MedicineAlert } from "../../lib/types"
import { useVoiceReminder } from "../../hooks/useVoiceReminder"
import { playNotificationSound } from "../../lib/voiceReminder"

interface VoiceAlertAnnouncerProps {
  alerts: MedicineAlert[]
  autoAnnounce?: boolean
  enableVoice?: boolean
  enableSound?: boolean
}

export function VoiceAlertAnnouncer({
  alerts,
  autoAnnounce = true,
  enableVoice = true,
  enableSound = true,
}: VoiceAlertAnnouncerProps) {
  const { isSupported, playReminder } = useVoiceReminder({
    autoPlaySound: enableSound,
    enableSpeech: enableVoice,
  })
  const announcedAlertIds = useRef<Set<string>>(new Set())

  useEffect(() => {
    if (!autoAnnounce || !isSupported || (!enableVoice && !enableSound)) return

    // Get new scheduled dose alerts that haven't been announced yet
    const newScheduledAlerts = alerts.filter(
      (alert) =>
        alert.type === "scheduled" &&
        !alert.dismissed &&
        !announcedAlertIds.current.has(alert.id)
    )

    // Auto-announce new scheduled dose reminders
    for (const alert of newScheduledAlerts) {
      announcedAlertIds.current.add(alert.id)

      // Small delay to prevent multiple simultaneous announcements
      setTimeout(async () => {
        try {
          // Play sound first if enabled
          if (enableSound) {
            playNotificationSound("chime")
          }

          // Then speak the reminder after a brief delay if enabled
          if (enableVoice) {
            await new Promise((resolve) => setTimeout(resolve, 300))
            await playReminder(alert.message, true)
          }
        } catch (error) {
          console.error("Failed to announce reminder:", error)
        }
      }, 500)
    }
  }, [alerts, autoAnnounce, isSupported, enableVoice, enableSound, playReminder])

  // Cleanup: Remove dismissed alert IDs from tracking
  useEffect(() => {
    const dismissedIds = new Set(
      alerts.filter((a) => a.dismissed).map((a) => a.id)
    )

    announcedAlertIds.current.forEach((id) => {
      if (dismissedIds.has(id)) {
        announcedAlertIds.current.delete(id)
      }
    })
  }, [alerts])

  // This component doesn't render anything visual
  return null
}
