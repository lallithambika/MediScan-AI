import type { TimeSlot } from "./types"

const frequencyMap: Record<string, TimeSlot[]> = {
  // Standardized formats from parser
  "1 time daily": ["morning"],
  "2 times daily": ["morning", "night"],
  "3 times daily": ["morning", "afternoon", "night"],
  "4 times daily": ["morning", "afternoon", "night"], // NOTE: 3 slots for 4 doses (no noon slot), users can adjust
  
  // Legacy formats
  "once daily": ["morning"],
  "once a day": ["morning"],
  "twice daily": ["morning", "night"],
  "twice a day": ["morning", "night"],
  "thrice daily": ["morning", "afternoon", "night"],
  "three times daily": ["morning", "afternoon", "night"],
  
  // Time-based frequencies
  "every 6 hours": ["morning", "afternoon", "night"],
  "every 8 hours": ["morning", "afternoon", "night"],
  "every 12 hours": ["morning", "night"],
  
  // Route-based frequencies
  "before food": ["morning"],
  "after food": ["afternoon", "night"],
  "with food": ["morning", "afternoon", "night"],
  "before meals": ["morning"],
  "after meals": ["afternoon", "night"],
  "at bedtime": ["night"],
  "morning and evening": ["morning", "night"],
  
  // Abbreviations (including qid = 4 times daily)
  od: ["morning"],
  bd: ["morning", "night"],
  tds: ["morning", "afternoon", "night"],
  qid: ["morning", "afternoon", "night"], // 4 times daily
  sos: ["afternoon"],
  
  // Commons
  daily: ["morning"],
  "every night": ["night"],
  "every morning": ["morning"],
  "not specified": ["morning"],
}

export function frequencyToSchedule(frequency: string): TimeSlot[] {
  const normalized = frequency.trim().toLowerCase()
  return frequencyMap[normalized] ?? ["morning"] // Default to morning if not found
}
