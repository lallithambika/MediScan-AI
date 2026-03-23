/**
 * Voice Diagnostics Utility
 * 
 * Use this in browser console to debug voice issues:
 * 
 * 1. Copy this entire file's content
 * 2. Open browser DevTools (F12)
 * 3. Go to Console tab
 * 4. Paste the code and press Enter
 * 5. Call: voiceDiagnostics() to run full diagnostics
 * 
 * Or run individual diagnostics:
 * - voiceDiagnostics.checkSupport()
 * - voiceDiagnostics.listVoices()
 * - voiceDiagnostics.testTamil()
 * - voiceDiagnostics.testHindi()
 * - voiceDiagnostics.testEnglish()
 */

const voiceDiagnostics = {
  /**
   * Check if speech synthesis is supported
   */
  checkSupport() {
    console.log('='.repeat(60))
    console.log('BROWSER SUPPORT CHECK')
    console.log('='.repeat(60))

    const supported = 'speechSynthesis' in window && Boolean(window.speechSynthesis)
    console.log(`Speech Synthesis Supported: ${supported ? '✓' : '✗'}`)

    if (supported) {
      const synth = window.speechSynthesis
      console.log(`Browser: ${navigator.userAgent.split(' ').pop()}`)
      console.log(`Platform: ${navigator.platform}`)
      console.log(`Language: ${navigator.language}`)
      console.log(`Online: ${navigator.onLine ? '✓' : '✗'}`)
    }

    return supported
  },

  /**
   * List all available voices
   */
  listVoices() {
    console.log('\n' + '='.repeat(60))
    console.log('AVAILABLE VOICES')
    console.log('='.repeat(60))

    if (!('speechSynthesis' in window)) {
      console.log('Speech Synthesis not supported')
      return
    }

    let voices = window.speechSynthesis.getVoices()

    if (voices.length === 0) {
      console.log('No voices available yet. Loading...')

      // Try to load voices
      return new Promise((resolve) => {
        const checkVoices = () => {
          voices = window.speechSynthesis.getVoices()
          if (voices.length > 0) {
            this._displayVoices(voices)
            resolve(voices)
          } else {
            console.log('Still waiting for voices...')
            setTimeout(checkVoices, 500)
          }
        }

        window.speechSynthesis.addEventListener('voiceschanged', () => {
          voices = window.speechSynthesis.getVoices()
          console.log('Voices loaded via voiceschanged event')
          this._displayVoices(voices)
          resolve(voices)
        }, { once: true })

        setTimeout(checkVoices, 100)
      })
    } else {
      this._displayVoices(voices)
      return voices
    }
  },

  _displayVoices(voices) {
    console.log(`Total voices: ${voices.length}\n`)

    // Group by language
    const groupedByLang = {}
    voices.forEach((voice) => {
      if (!groupedByLang[voice.lang]) {
        groupedByLang[voice.lang] = []
      }
      groupedByLang[voice.lang].push(voice)
    })

    // Display grouped
    Object.keys(groupedByLang)
      .sort()
      .forEach((lang) => {
        const count = groupedByLang[lang].length
        console.log(`${lang} (${count} voice${count !== 1 ? 's' : ''})`)
        groupedByLang[lang].forEach((v) => {
          const localService = v.localService ? '(Local)' : '(Online)'
          console.log(`  - ${v.name} ${localService}`)
        })
      })

    // Check for specific languages
    console.log('\n' + '-'.repeat(60))
    console.log('LANGUAGE SEARCH RESULTS:')
    console.log('-'.repeat(60))

    const langs = ['ta', 'hi', 'en-IN', 'en-US']
    langs.forEach((lang) => {
      const found = voices.filter((v) => v.lang.toLowerCase().includes(lang.toLowerCase()))
      if (found.length > 0) {
        console.log(`✓ ${lang}: ${found.map((v) => v.name).join(', ')}`)
      } else {
        console.log(`✗ ${lang}: Not found`)
      }
    })
  },

  /**
   * Test Tamil voice
   */
  async testTamil() {
    console.log('\n' + '='.repeat(60))
    console.log('TAMIL VOICE TEST')
    console.log('='.repeat(60))

    const voices = window.speechSynthesis.getVoices()
    const tamilVoice = voices.find((v) => v.lang.toLowerCase().includes('ta'))

    if (tamilVoice) {
      console.log(`✓ Found Tamil voice: ${tamilVoice.name} (${tamilVoice.lang})`)
      console.log('Playing test audio...')
      this._speakText('வணக்கம். இது தமிழ் குரல் சோதனை.', 'ta-IN')
    } else {
      console.log('✗ No Tamil voice found')
      console.log('Available voices:', voices.map((v) => v.lang))
    }
  },

  /**
   * Test Hindi voice
   */
  async testHindi() {
    console.log('\n' + '='.repeat(60))
    console.log('HINDI VOICE TEST')
    console.log('='.repeat(60))

    const voices = window.speechSynthesis.getVoices()
    const hindiVoice = voices.find((v) => v.lang.toLowerCase().includes('hi'))

    if (hindiVoice) {
      console.log(`✓ Found Hindi voice: ${hindiVoice.name} (${hindiVoice.lang})`)
      console.log('Playing test audio...')
      this._speakText('नमस्ते। यह हिंदी आवाज परीक्षण है।', 'hi-IN')
    } else {
      console.log('✗ No Hindi voice found')
      console.log('Available voices:', voices.map((v) => v.lang))
    }
  },

  /**
   * Test English voice
   */
  async testEnglish() {
    console.log('\n' + '='.repeat(60))
    console.log('ENGLISH VOICE TEST')
    console.log('='.repeat(60))

    const voices = window.speechSynthesis.getVoices()
    const englishVoice = voices.find((v) => v.lang.toLowerCase().includes('en-us')) ||
                           voices.find((v) => v.lang.toLowerCase().startsWith('en'))

    if (englishVoice) {
      console.log(`✓ Found English voice: ${englishVoice.name} (${englishVoice.lang})`)
      console.log('Playing test audio...')
      this._speakText('Hello. This is an English voice test.', 'en-US')
    } else {
      console.log('✗ No English voice found')
    }
  },

  _speakText(text, lang) {
    return new Promise((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = lang
      utterance.rate = 1
      utterance.pitch = 1
      utterance.volume = 0.8

      utterance.addEventListener('start', () => {
        console.log('🔊 Speaking...')
      })

      utterance.addEventListener('end', () => {
        console.log('✓ Speech complete')
        resolve()
      })

      utterance.addEventListener('error', (event) => {
        console.error(`✗ Speech error: ${event.error}`)
        resolve()
      })

      window.speechSynthesis.cancel() // Cancel any previous speech
      window.speechSynthesis.speak(utterance)
    })
  },

  /**
   * Run all diagnostics
   */
  async runAll() {
    console.clear()
    console.log('%c🎤 MEDISCAN VOICE DIAGNOSTICS', 'font-size: 18px; font-weight: bold; color: #0066cc;')
    console.log('%cVersion: 1.0', 'color: #666;')
    console.log('')

    this.checkSupport()
    const voices = await this.listVoices()

    if (voices && voices.length > 0) {
      console.log('\n' + '='.repeat(60))
      console.log('VOICE TESTS')
      console.log('='.repeat(60))
      console.log('Testing voices (you should hear audio)...\n')

      await this.testTamil()
      await new Promise((resolve) => setTimeout(resolve, 2000))

      await this.testHindi()
      await new Promise((resolve) => setTimeout(resolve, 2000))

      await this.testEnglish()
    }

    console.log('\n' + '='.repeat(60))
    console.log('DIAGNOSTICS COMPLETE')
    console.log('='.repeat(60))
    console.log('\n💡 Need help? Check these:')
    console.log('1. If no ta-IN voice: Install Tamil language pack on Windows')
    console.log('2. Try different browser: Chrome/Edge usually have better voice support')
    console.log('3. Make sure speaker volume is ON')
    console.log('4. Check if online voices need internet connection')
  },
}

// Run diagnostics when script loads
console.log('%c✓ Voice Diagnostics loaded!', 'color: green; font-weight: bold;')
console.log('Call one of these functions:')
console.log('  - voiceDiagnostics.runAll()          // Full diagnostics with tests')
console.log('  - voiceDiagnostics.checkSupport()    // Check browser support')
console.log('  - voiceDiagnostics.listVoices()      // List all available voices')
console.log('  - voiceDiagnostics.testTamil()       // Test Tamil voice')
console.log('  - voiceDiagnostics.testHindi()       // Test Hindi voice')
console.log('  - voiceDiagnostics.testEnglish()     // Test English voice')
