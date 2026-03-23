/**
 * Voice Reminder System using Web Speech API
 * Production-grade multilingual TTS for English, Tamil, and Hindi
 * 
 * Priority: Voice Loading → Language Mapping → Fallback → Debug
 */

// ==================== VOICE CACHE & STATE ====================
let cachedVoices: SpeechSynthesisVoice[] = []
let voicesLoaded = false
let voiceLoadPromise: Promise<SpeechSynthesisVoice[]> | null = null

/**
 * Check if browser supports speech synthesis
 */
export function isSpeechSynthesisSupported(): boolean {
  return "speechSynthesis" in window && Boolean(window.speechSynthesis)
}

/**
 * ✅ CORE FIX: Properly load and cache voices
 * Handles async loading with event listeners
 */
export function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  // Return cached voices if already loaded
  if (voicesLoaded && cachedVoices.length > 0) {
    console.log(`[VOICE] Using cached voices: ${cachedVoices.length} available`)
    return Promise.resolve(cachedVoices)
  }

  // Return existing promise if already loading
  if (voiceLoadPromise) {
    console.log(`[VOICE] Returning existing voice load promise`)
    return voiceLoadPromise
  }

  // Create new loading promise
  voiceLoadPromise = new Promise((resolve) => {
    if (!isSpeechSynthesisSupported()) {
      console.error(`[VOICE] Speech synthesis not supported`)
      resolve([])
      return
    }

    const synth = window.speechSynthesis

    // Try immediate load
    let voices = synth.getVoices()
    if (voices.length > 0) {
      console.log(`[VOICE] Voices available immediately: ${voices.length} languages`)
      logAvailableLanguages(voices)
      cachedVoices = voices
      voicesLoaded = true
      voiceLoadPromise = null
      resolve(voices)
      return
    }

    console.log(`[VOICE] Voices not loaded yet, waiting...`)

    // Polling timeout
    let pollAttempts = 0
    const maxPolls = 50 // 5 seconds @ 100ms

    const pollVoices = () => {
      voices = synth.getVoices()
      if (voices.length > 0) {
        console.log(`[VOICE] Voices loaded via polling after ${pollAttempts * 100}ms: ${voices.length} languages`)
        logAvailableLanguages(voices)
        cachedVoices = voices
        voicesLoaded = true
        voiceLoadPromise = null
        resolve(voices)
        return
      }

      if (pollAttempts < maxPolls) {
        pollAttempts++
        setTimeout(pollVoices, 100)
      } else {
        console.warn(`[VOICE] Failed to load voices after ${maxPolls * 100}ms`)
        voicesLoaded = true
        voiceLoadPromise = null
        resolve([])
      }
    }

    // Event listener for voice changes
    const handleVoicesChanged = () => {
      voices = synth.getVoices()
      console.log(`[VOICE] Voices loaded via voiceschanged event: ${voices.length} languages`)
      logAvailableLanguages(voices)
      cachedVoices = voices
      voicesLoaded = true
      voiceLoadPromise = null
      synth.removeEventListener('voiceschanged', handleVoicesChanged)
      resolve(voices)
    }

    synth.addEventListener('voiceschanged', handleVoicesChanged)

    // Start polling as backup
    pollVoices()
  })

  return voiceLoadPromise
}

/**
 * ✅ DEBUG: Log available languages
 */
function logAvailableLanguages(voices: SpeechSynthesisVoice[]): void {
  const languages = [...new Set(voices.map((v) => v.lang))].sort()
  console.log(`[VOICE] Available languages: ${languages.join(', ')}`)
  
  const tamil = voices.filter((v) => v.lang.toLowerCase().includes('ta'))
  const hindi = voices.filter((v) => v.lang.toLowerCase().includes('hi'))
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'))
  
  console.log(`[VOICE]   Tamil (ta): ${tamil.length > 0 ? '✅' : '❌'} - ${tamil.map((v) => v.name).join(', ')}`)
  console.log(`[VOICE]   Hindi (hi): ${hindi.length > 0 ? '✅' : '❌'} - ${hindi.map((v) => v.name).join(', ')}`)
  console.log(`[VOICE]   English (en): ${english.length > 0 ? '✅' : '❌'} - ${english.length} voices`)
}

/**
 * ✅ ROBUST SPEAK FUNCTION
 * Implements proper language mapping: ta → ta-IN, hi → hi-IN, en → en-US
 */
async function performSpeak(text: string, language: 'en' | 'hi' | 'ta'): Promise<void> {
  if (!text || text.trim().length === 0) {
    console.warn(`[SPEAK] Empty text provided`)
    return
  }

  if (!isSpeechSynthesisSupported()) {
    throw new Error('Speech synthesis not supported on this browser')
  }

  // Load voices if not already loaded
  const voices = await loadVoices()
  if (voices.length === 0) {
    throw new Error('No voices available on this system')
  }

  // Create utterance
  const utterance = new SpeechSynthesisUtterance(text)

  // ✅ MAP LANGUAGE TO LOCALE
  const languageMap: Record<'en' | 'hi' | 'ta', string> = {
    en: 'en-US',
    hi: 'hi-IN',
    ta: 'ta-IN',
  }

  const targetLocale = languageMap[language]
  utterance.lang = targetLocale

  console.log(`[SPEAK] Text: "${text.substring(0, 50)}..."`)
  console.log(`[SPEAK] Language: ${language} → Locale: ${targetLocale}`)

  // ✅ SELECT CORRECT VOICE
  let selectedVoice = selectVoice(voices, language)

  // ✅ GRACEFUL FALLBACK FOR UNSUPPORTED LANGUAGES
  if (!selectedVoice && language !== 'en') {
    console.warn(`[SPEAK] No native voice for ${language}, trying fallbacks...`)

    // Fallback 1: Try Indian English
    selectedVoice = voices.find((v) =>
      v.lang.toLowerCase().includes('en-in')
    )

    if (selectedVoice) {
      console.log(
        `[SPEAK] Fallback to Indian English: ${selectedVoice.name} (${selectedVoice.lang})`
      )
      utterance.lang = 'en-IN'
    }

    // Fallback 2: Try any English
    if (!selectedVoice) {
      selectedVoice = voices.find((v) =>
        v.lang.toLowerCase().startsWith('en')
      )

      if (selectedVoice) {
        console.log(`[SPEAK] Fallback to English: ${selectedVoice.name} (${selectedVoice.lang})`)
        utterance.lang = 'en-US'
      }
    }
  }

  if (selectedVoice) {
    utterance.voice = selectedVoice
    console.log(`[SPEAK] ✅ Selected voice: ${selectedVoice.name} (${selectedVoice.lang})`)
  } else {
    console.warn(
      `[SPEAK] ⚠️ No suitable voice found. Using browser default.`
    )
    console.warn(`[SPEAK] Available voices: ${voices.map((v) => v.name).join(', ')}`)
  }

  // ✅ SET AUDIO PARAMETERS
  utterance.rate = 1.0 // Speed
  utterance.pitch = 1.0 // Pitch
  utterance.volume = 0.8 // Volume

  // ✅ STOP PREVIOUS SPEECH
  window.speechSynthesis.cancel()

  return new Promise((resolve, reject) => {
    utterance.addEventListener('end', () => {
      console.log(`[SPEAK] ✅ Speech completed`)
      resolve()
    })

    utterance.addEventListener('error', (event) => {
      console.error(`[SPEAK] ❌ Speech error: ${event.error}`)
      reject(new Error(`Speech error: ${event.error}`))
    })

    // Start speaking
    console.log(`[SPEAK] 🔊 Starting speech...`)
    window.speechSynthesis.speak(utterance)
  })
}

/**
 * ✅ LANGUAGE-SPECIFIC VOICE SELECTION
 */
function selectVoice(
  voices: SpeechSynthesisVoice[],
  language: 'en' | 'hi' | 'ta'
): SpeechSynthesisVoice | undefined {
  const voicePreferences: Record<'en' | 'hi' | 'ta', string[]> = {
    en: ['en-us', 'en'],
    hi: ['hi-in', 'hi'],
    ta: ['ta-in', 'ta'],
  }

  const preferences = voicePreferences[language]
  console.log(`[SELECT_VOICE] Looking for ${language}: ${preferences.join(', ')}`)

  for (const pref of preferences) {
    const found = voices.find((v) =>
      v.lang.toLowerCase().includes(pref)
    )
    if (found) {
      console.log(`[SELECT_VOICE] ✅ Found ${pref}: ${found.name}`)
      return found
    }
  }

  console.log(`[SELECT_VOICE] ❌ No voice found for ${language}`)
  return undefined
}

/**
 * Public API: Speak text in a specific language
 * Only works on user interaction (click, touch, etc.)
 */
export async function speak(
  text: string,
  language: 'en' | 'hi' | 'ta' = 'en'
): Promise<void> {
  try {
    await performSpeak(text, language)
  } catch (error) {
    console.error(`[SPEAK] Fatal error:`, error)
    throw error
  }
}

/**
 * ✅ DEBUG API: Export voices for debugging
 * Use in browser console: window.debugVoices()
 */
export function debugVoices(): void {
  console.log(`%c===== VOICE DEBUG =====`, 'font-size: 14px; font-weight: bold; color: #0066cc;')
  
  if (!isSpeechSynthesisSupported()) {
    console.error('Speech synthesis not supported')
    return
  }

  const voices = window.speechSynthesis.getVoices()
  console.log(`Total voices: ${voices.length}`)
  
  if (voices.length === 0) {
    console.warn('No voices available yet. Waiting for voiceschanged event...')
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      debugVoices()
    }, { once: true })
    return
  }

  // Group by language
  const byLang: Record<string, SpeechSynthesisVoice[]> = {}
  voices.forEach((v) => {
    if (!byLang[v.lang]) byLang[v.lang] = []
    byLang[v.lang].push(v)
  })

  console.log('%cBy Language:', 'font-weight: bold;')
  Object.keys(byLang)
    .sort()
    .forEach((lang) => {
      console.log(`  ${lang}: ${byLang[lang].map((v) => v.name).join(', ')}`)
    })

  console.log('%cTamil (ta-IN):', 'font-weight: bold; color: #e74c3c;')
  const tamil = voices.filter((v) => v.lang.toLowerCase().includes('ta'))
  if (tamil.length > 0) {
    tamil.forEach((v) => console.log(`  ✅ ${v.name} (${v.lang})`))
  } else {
    console.log(`  ❌ NO TAMIL VOICE FOUND`)
  }

  console.log('%cHindi (hi-IN):', 'font-weight: bold; color: #e74c3c;')
  const hindi = voices.filter((v) => v.lang.toLowerCase().includes('hi'))
  if (hindi.length > 0) {
    hindi.forEach((v) => console.log(`  ✅ ${v.name} (${v.lang})`))
  } else {
    console.log(`  ❌ NO HINDI VOICE FOUND`)
  }

  console.log('%cEnglish (en-US):', 'font-weight: bold; color: #e74c3c;')
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'))
  if (english.length > 0) {
    english.forEach((v) => console.log(`  ✅ ${v.name} (${v.lang})`))
  } else {
    console.log(`  ❌ NO ENGLISH VOICE FOUND`)
  }

  console.log(`%c===== END DEBUG =====`, 'font-size: 14px; font-weight: bold; color: #0066cc;')
}

/**
 * ✅ BACKWARD COMPATIBILITY: Speak reminder with options
 */
export async function speakReminder(
  message: string,
  speakMessage: boolean = true,
  locale: 'en-US' | 'hi-IN' | 'ta-IN' = 'en-US'
): Promise<void> {
  if (!speakMessage) return

  // Map locale to language code
  let language: 'en' | 'hi' | 'ta' = 'en'
  if (locale.includes('ta')) language = 'ta'
  else if (locale.includes('hi')) language = 'hi'

  return speak(message, language)
}

/**
 * Cancel any ongoing speech
 */
export function cancelSpeech(): void {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel()
  }
}

/**
 * Get available voices
 */
export function getAvailableVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported()) return []
  return window.speechSynthesis.getVoices()
}

/**
 * Create a friendly medicine reminder message
 */
export function createFriendlyReminder(medicineName: string, dosage: string, timeSlot: string): string {
  const greetings = ["Hey!", "Reminder:", "It's time!", "Don't forget!"]
  const random = Math.floor(Math.random() * greetings.length)

  return `${greetings[random]} Time to take your ${medicineName} ${dosage} in the ${timeSlot}`
}

/**
 * Play notification sound using Web Audio API
 */
export function playNotificationSound(type: "bell" | "chime" | "alert" = "chime"): void {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()

    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(audioContext.destination)

    // Different sounds for different alert types
    if (type === "bell") {
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime)
      oscillator.frequency.exponentialRampToValueAtTime(600, audioContext.currentTime + 0.3)
    } else if (type === "chime") {
      oscillator.frequency.setValueAtTime(1000, audioContext.currentTime)
      oscillator.frequency.exponentialRampToValueAtTime(800, audioContext.currentTime + 0.2)
    } else if (type === "alert") {
      oscillator.frequency.setValueAtTime(600, audioContext.currentTime)
      oscillator.frequency.setValueAtTime(700, audioContext.currentTime + 0.1)
      oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.2)
    }

    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)

    oscillator.start(audioContext.currentTime)
    oscillator.stop(audioContext.currentTime + 0.5)
  } catch (error) {
    console.error("Failed to play notification sound:", error)
  }
}

/**
 * Create alarm-like sound for urgent reminders
 */
export function playAlarmSound(duration: number = 2000): Promise<void> {
  return new Promise((resolve) => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      const frequency = 600

      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()

      oscillator.frequency.value = frequency
      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)

      // Pulse effect
      const now_ms = Date.now()

      const pulseFn = () => {
        if (Date.now() - now_ms < duration) {
          gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
          gainNode.gain.setValueAtTime(0, audioContext.currentTime + 0.1)

          setTimeout(pulseFn, 200)
        } else {
          oscillator.stop()
          resolve()
        }
      }

      oscillator.start()
      pulseFn()
    } catch (error) {
      console.error("Failed to play alarm:", error)
      resolve()
    }
  })
}
