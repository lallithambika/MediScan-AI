/**
 * Smart reminder suggestions for medicines
 * Provides AI-like recommendations for optimal medicine intake
 */

import type { Medicine } from "./types"

interface RemitterSuggestion {
  title: string
  description: string
  icon: string
}

const reminderDatabase: Record<string, RemitterSuggestion[]> = {
  paracetamol: [
    { title: "💧 Take with water", description: "Swallow with a full glass of water", icon: "💧" },
    { title: "🍽️ After meals", description: "Can be taken with or without food", icon: "🍽️" },
  ],
  ibuprofen: [
    { title: "🍽️ With food", description: "Take with milk or food to reduce stomach irritation", icon: "🍽️" },
    { title: "⏰ Spacing", description: "Maintain 4-6 hours between doses", icon: "⏰" },
  ],
  amoxicillin: [
    { title: "⏰ Regular intervals", description: "Take at evenly spaced intervals", icon: "⏰" },
    { title: "🎯 Complete course", description: "Finish entire course even if feeling better", icon: "🎯" },
    { title: "💧 With water", description: "Swallow with water, not milk", icon: "💧" },
  ],
  cetirizine: [
    { title: "⏰ Evening dose", description: "Best taken in the evening to avoid daytime drowsiness", icon: "⏰" },
    { title: "🚗 No driving", description: "Avoid driving if you feel drowsy", icon: "🚗" },
  ],
  metformin: [
    { title: "🍽️ With meals", description: "Always take with food to prevent stomach upset", icon: "🍽️" },
    { title: "💧 Plenty of water", description: "Drink plenty of water throughout the day", icon: "💧" },
  ],
  pantoprazole: [
    { title: "⏰ Morning dose", description: "Best taken 30 minutes before breakfast", icon: "⏰" },
    { title: "🚫 No chewing", description: "Swallow tablets whole, don't chew or crush", icon: "🚫" },
  ],
  omeprazole: [
    { title: "⏰ Before breakfast", description: "Take 30-60 minutes before eating", icon: "⏰" },
    { title: "☕ No acidic drinks", description: "Avoid acidic drinks like orange juice", icon: "☕" },
  ],
  atorvastatin: [
    { title: "⏰ Evening dose", description: "Best taken in the evening", icon: "⏰" },
    { title: "🍺 No alcohol", description: "Limit alcohol consumption", icon: "🍺" },
  ],
  amlodipine: [
    { title: "⏰ Daily routine", description: "Take at the same time every day", icon: "⏰" },
    { title: "🍊 With grapefruit", description: "Avoid grapefruit juice - can interact with medicine", icon: "🍊" },
  ],
}

/**
 * Get smart reminder suggestions for a medicine
 */
export function getSmartReminders(medicine: Medicine): RemitterSuggestion[] {
  const normalized = medicine.normalizedName.toLowerCase()
  
  // Check for exact and partial matches
  const suggestions = reminderDatabase[normalized]
  if (suggestions) return suggestions

  // Check for partial matches
  for (const [key, value] of Object.entries(reminderDatabase)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return value
    }
  }

  // Default generic suggestions
  return [
    { title: "💧 Take with water", description: "Swallow with a full glass of water", icon: "💧" },
    { title: "⏰ Set reminder", description: "Set a phone reminder for your scheduled time", icon: "⏰" },
  ]
}

/**
 * Generate a helpful tip based on frequency
 */
export function getTipByFrequency(frequency: string): string {
  const freq = frequency.toLowerCase()
  
  if (freq.includes("once")) {
    return "Remember to take at the same time every day for consistency"
  }
  if (freq.includes("twice")) {
    return "Space doses 12 hours apart for best results"
  }
  if (freq.includes("thrice")) {
    return "Space doses 8 hours apart for optimal effectiveness"
  }
  if (freq.includes("sos") || freq.includes("as needed")) {
    return "Take only when needed; don't exceed recommended dosage per day"
  }
  
  return "Take your medicine as prescribed"
}

/**
 * Generate time-specific reminder message
 */
export function getTimeBasedReminder(medicineName: string, timeSlot: "morning" | "afternoon" | "night", dosage: string): string {
  const timeEmoji: Record<string, string> = {
    morning: "🌅",
    afternoon: "🌇",
    night: "🌙",
  }

  const timeText: Record<string, string> = {
    morning: "morning",
    afternoon: "afternoon",
    night: "evening",
  }

  return `${timeEmoji[timeSlot]} Time to take ${medicineName} ${dosage} ${timeText[timeSlot]}`
}
