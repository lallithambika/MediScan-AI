/**
 * Notifications Service
 * Handles in-app toast and browser push notifications
 * Supports scheduled reminders and deep actions
 */

export type NotificationType = 'success' | 'error' | 'info' | 'warning'

export interface Notification {
  id: string
  type: NotificationType
  title: string
  message: string
  duration?: number // milliseconds, 0 = persistent
  action?: {
    label: string
    onClick: () => void
  }
}

export interface PushNotificationOptions {
  duration?: number
  action?: { label: string; onClick: () => void }
  showBrowserNotification?: boolean
  icon?: string
  badge?: string
  tag?: string // Replaces previous notifications with same tag
  vibrate?: number[]
  requireInteraction?: boolean // Keeps notification until user closes
  sound?: boolean
}

// Store for notifications (for React listeners)
const notificationStore: Notification[] = []
const listeners = new Set<(notifications: Notification[]) => void>()
const scheduledNotifications = new Map<string, ReturnType<typeof setTimeout>>()

/**
 * Subscribe to notification changes
 */
export function subscribeToNotifications(callback: (notifications: Notification[]) => void) {
  listeners.add(callback)
  callback(notificationStore)
  return () => listeners.delete(callback)
}

/**
 * Emit notification to all listeners
 */
function emitNotifications() {
  listeners.forEach(listener => listener([...notificationStore]))
}

/**
 * Show a toast notification
 */
export function showNotification(
  type: NotificationType,
  title: string,
  message: string,
  options?: PushNotificationOptions
) {
  const id = Math.random().toString(36).substring(2, 11)
  const duration = options?.duration ?? (type === 'error' ? 5000 : 4000)

  const notification: Notification = {
    id,
    type,
    title,
    message,
    duration,
    action: options?.action,
  }

  notificationStore.push(notification)
  emitNotifications()

  // Auto-remove after duration (unless persistent or requires interaction)
  if (duration > 0 && !options?.requireInteraction) {
    setTimeout(() => {
      removeNotification(id)
    }, duration)
  }

  // Show browser notification if permitted and requested
  if (options?.showBrowserNotification && 'Notification' in window) {
    requestBrowserNotificationPermission().then(granted => {
      if (granted) {
        try {
          const notifOptions: NotificationOptions = {
            body: message,
            icon: options?.icon || '/src/assets/mediscan-icon.png',
            badge: options?.badge || '/src/assets/mediscan-badge.png',
            tag: options?.tag || type,
            requireInteraction: options?.requireInteraction || false,
          }

          // Play notification sound if enabled
          if (options?.sound !== false) {
            playNotificationSound(type)
          }

          const browserNotification = new Notification(title, notifOptions)
          
          // Handle click on browser notification
          browserNotification.onclick = () => {
            window.focus()
            if (options?.action?.onClick) {
              options.action.onClick()
            }
          }

          // Auto-close after duration in browser notification
          if (duration > 0 && !options?.requireInteraction) {
            setTimeout(() => {
              browserNotification.close()
            }, duration)
          }
        } catch (error) {
          console.error('Failed to show browser notification:', error)
        }
      }
    })
  }

  return id
}

/**
 * Remove a notification by ID
 */
export function removeNotification(id: string) {
  const index = notificationStore.findIndex(n => n.id === id)
  if (index > -1) {
    notificationStore.splice(index, 1)
    emitNotifications()
  }
}

/**
 * Clear all notifications
 */
export function clearNotifications() {
  notificationStore.length = 0
  emitNotifications()
}

/**
 * Request browser notification permission
 */
export async function requestBrowserNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) {
    return false
  }

  if (Notification.permission === 'granted') {
    return true
  }

  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission()
    return permission === 'granted'
  }

  return false
}

/**
 * Notification helpers
 */
export function notifySuccess(title: string, message: string, duration = 3000) {
  return showNotification('success', title, message, { duration })
}

export function notifyError(title: string, message: string, duration = 5000) {
  return showNotification('error', title, message, { duration })
}

export function notifyInfo(title: string, message: string, duration = 4000) {
  return showNotification('info', title, message, { duration })
}

export function notifyWarning(title: string, message: string, duration = 4000) {
  return showNotification('warning', title, message, { duration })
}

/**
 * Dosage Reminder Notifications
 */
export function notifyDosageReminder(
  medicineName: string,
  dosage: string,
  timeSlot: string,
  onTakeDose?: () => void
) {
  return showNotification('info', `Time to take ${medicineName}`, `${dosage} - ${timeSlot}`, {
    duration: 0, // Persistent
    action: onTakeDose
      ? {
          label: 'Mark as taken',
          onClick: onTakeDose,
        }
      : undefined,
    showBrowserNotification: true,
  })
}

/**
 * High adherence celebration
 */
export function notifyAdherenceSuccess(adherencePercent: number, streak: number) {
  let message = `🎉 ${adherencePercent}% adherence!`
  if (streak > 0) {
    message += ` ${streak} day streak! 🔥`
  }
  return showNotification('success', 'Great job!', message, { duration: 4000 })
}

/**
 * Medicine conflict warning
 */
export function notifyDrugConflict(medicines: string[]) {
  return showNotification(
    'warning',
    'Potential Drug Interaction',
    `Check before taking: ${medicines.join(', ')}`,
    {
      duration: 0, // Persistent
      showBrowserNotification: true,
    }
  )
}

/**
 * Medicine validation warning
 */
export function notifyMedicineNotVerified(medicineName: string) {
  return showNotification(
    'warning',
    `"${medicineName}" not verified`,
    'Please confirm with your doctor before adding to schedule',
    { duration: 5000 }
  )
}

/**
 * Schedule a notification to be shown at a specific time
 */
export function scheduleNotification(
  time: Date,
  type: NotificationType,
  title: string,
  message: string,
  options?: PushNotificationOptions
): string {
  const id = Math.random().toString(36).substring(2, 11)
  const now = new Date().getTime()
  const targetTime = time.getTime()
  const delay = Math.max(0, targetTime - now)

  const timeout = setTimeout(() => {
    showNotification(type, title, message, options)
    scheduledNotifications.delete(id)
  }, delay)

  scheduledNotifications.set(id, timeout)
  return id
}

/**
 * Cancel a scheduled notification
 */
export function cancelScheduledNotification(id: string): boolean {
  const timeout = scheduledNotifications.get(id)
  if (timeout) {
    clearTimeout(timeout)
    scheduledNotifications.delete(id)
    return true
  }
  return false
}

/**
 * Get all scheduled notifications
 */
export function getScheduledNotifications(): string[] {
  return Array.from(scheduledNotifications.keys())
}

/**
 * Clear all notifications and scheduled reminders
 */
export function clearAllNotifications() {
  notificationStore.length = 0
  scheduledNotifications.forEach(timeout => clearTimeout(timeout))
  scheduledNotifications.clear()
  emitNotifications()
}

/**
 * Play notification sound
 */
function playNotificationSound(type: NotificationType) {
  try {
    // Create audio context for notification sound
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
    const now = audioContext.currentTime

    // Different sound patterns for different notification types
    let frequencies: number[]
    let durations: number[]

    switch (type) {
      case 'success':
        frequencies = [800, 1000]
        durations = [100, 100]
        break
      case 'error':
        frequencies = [300, 200]
        durations = [200, 200]
        break
      case 'warning':
        frequencies = [600, 600]
        durations = [150, 150]
        break
      case 'info':
      default:
        frequencies = [500]
        durations = [100]
    }

    frequencies.forEach((freq, idx) => {
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()

      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)

      oscillator.frequency.value = freq
      oscillator.type = 'sine'

      const startTime = now + (durations.slice(0, idx).reduce((a, b) => a + b, 0) / 1000)
      const duration = durations[idx] / 1000

      gainNode.gain.setValueAtTime(0.3, startTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + duration)

      oscillator.start(startTime)
      oscillator.stop(startTime + duration)
    })
  } catch (error) {
    // Audio context not available, silently fail
  }
}
