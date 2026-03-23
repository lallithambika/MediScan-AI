import { useCallback, useRef } from "react"
import { isSpeechSynthesisSupported, speakReminder, playNotificationSound } from "../lib/voiceReminder"

interface UseVoiceReminderOptions {
  autoPlaySound?: boolean
  enableSpeech?: boolean
}

export function useVoiceReminder(options: UseVoiceReminderOptions = {}) {
  const { autoPlaySound = true, enableSpeech = false } = options
  const isSpeaking = useRef(false)

  const isSupported = isSpeechSynthesisSupported()

  /**
   * Play a reminder notification
   */
  const playReminder = useCallback(
    async (
      message: string,
      speakMessage: boolean = enableSpeech,
      locale: string = "en-US",
    ) => {
      try {
        if (autoPlaySound) {
          playNotificationSound("chime")
        }

        if (speakMessage && isSupported && !isSpeaking.current) {
          isSpeaking.current = true
          try {
            await speakReminder(message, true, locale as 'en-US' | 'hi-IN' | 'ta-IN')
          } finally {
            isSpeaking.current = false
          }
        }
      } catch (error) {
        console.error("Failed to play reminder:", error)
      }
    },
    [autoPlaySound, enableSpeech, isSupported],
  )

  /**
   * Request user permission to enable voice
   */
  const requestVoicePermission = useCallback(async () => {
    if (!isSupported) {
      return false
    }

    try {
      // Trigger a dummy utterance to get user permission on iOS/Safari
      const utterance = new SpeechSynthesisUtterance("")
      window.speechSynthesis.speak(utterance)
      window.speechSynthesis.cancel()

      return true
    } catch (error) {
      console.error("Failed to request voice permission:", error)
      return false
    }
  }, [isSupported])

  return {
    isSupported,
    playReminder,
    requestVoicePermission,
  }
}
