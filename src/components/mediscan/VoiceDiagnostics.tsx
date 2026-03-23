/**
 * Voice Diagnostics Component
 * 
 * Provides an in-app UI for diagnosing voice issues
 * Can be added to SettingsPage to help users debug Tamil/Hindi voice problems
 * 
 * Usage in SettingsPage.tsx:
 * 
 * import { VoiceDiagnostics } from './mediscan/VoiceDiagnostics'
 * 
 * Then add this in your JSX:
 * <VoiceDiagnostics />
 */

import { useState, useEffect } from 'react'
import { AlertCircle, CheckCircle2, Volume2, Loader } from 'lucide-react'
import { Card } from '../ui/card'
import { Button } from '../ui/button'

export function VoiceDiagnostics() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [testingLang, setTestingLang] = useState<string | null>(null)

  useEffect(() => {
    loadVoices()
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', loadVoices)
  }, [])

  const loadVoices = () => {
    setIsLoading(true)
    // Try to load voices
    let attempts = 0
    const maxAttempts = 100

    const checkVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices()
      if (availableVoices.length > 0) {
        setVoices(availableVoices)
        setIsLoading(false)
      } else if (attempts < maxAttempts) {
        attempts++
        setTimeout(checkVoices, 50)
      } else {
        setIsLoading(false)
      }
    }

    checkVoices()
  }

  const testVoice = async (lang: string, text: string) => {
    setTestingLang(lang)

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = lang
    utterance.rate = 1
    utterance.pitch = 1
    utterance.volume = 0.7

    utterance.addEventListener('end', () => setTestingLang(null), { once: true })
    utterance.addEventListener('error', () => setTestingLang(null), { once: true })

    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utterance)
  }

  const tamilVoices = voices.filter((v) => v.lang.toLowerCase().includes('ta'))
  const hindiVoices = voices.filter((v) => v.lang.toLowerCase().includes('hi'))
  const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'))
  const indianEnglishVoices = voices.filter(
    (v) => v.lang.toLowerCase().includes('en') && v.lang.toLowerCase().includes('in')
  )

  return (
    <div className="space-y-4">
      <Card className="space-y-4 p-4 bg-blue-50 border-blue-200">
        <div className="flex items-center gap-2">
          <Volume2 className="h-5 w-5 text-blue-600" />
          <h3 className="font-bold text-blue-900">Voice Diagnostics</h3>
        </div>

        {/* Overall Status */}
        <div className="space-y-2">
          <div className="text-sm">
            {isLoading ? (
              <div className="flex items-center gap-2 text-slate-600">
                <Loader className="h-4 w-4 animate-spin" />
                Loading voices...
              </div>
            ) : voices.length === 0 ? (
              <div className="flex items-center gap-2 text-red-600">
                <AlertCircle className="h-4 w-4" />
                No voices available on this system
              </div>
            ) : (
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle2 className="h-4 w-4" />
                {voices.length} voices available
              </div>
            )}
          </div>
        </div>

        {voices.length > 0 && (
          <>
            {/* Tamil Voice Status */}
            <div className="space-y-2 pt-2 border-t border-blue-200">
              <div className="flex items-center gap-2">
                {tamilVoices.length > 0 ? (
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-orange-600" />
                )}
                <span className="font-semibold text-sm">Tamil (ta-IN)</span>
              </div>

              {tamilVoices.length > 0 ? (
                <div className="ml-6 space-y-2">
                  {tamilVoices.map((v) => (
                    <Button
                      key={v.name}
                      onClick={() => testVoice(v.lang, 'வணக்கம். இது தமிழ் குரல்')}
                      disabled={testingLang !== null}
                      className="w-full justify-start text-left text-xs border border-slate-300 hover:bg-slate-50 bg-white text-slate-700"
                    >
                      {testingLang === v.lang && <Loader className="h-3 w-3 animate-spin mr-1" />}
                      {v.name} ({v.lang})
                    </Button>
                  ))}
                </div>
              ) : (
                <div className="ml-6 text-xs text-slate-600">
                  <p>❌ No Tamil voice found</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Fix: Install Tamil language pack on Windows Settings
                  </p>
                </div>
              )}
            </div>

            {/* Hindi Voice Status */}
            <div className="space-y-2 pt-2 border-t border-blue-200">
              <div className="flex items-center gap-2">
                {hindiVoices.length > 0 ? (
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-orange-600" />
                )}
                <span className="font-semibold text-sm">Hindi (hi-IN)</span>
              </div>

              {hindiVoices.length > 0 ? (
                <div className="ml-6 space-y-2">
                  {hindiVoices.map((v) => (
                    <Button
                      key={v.name}
                      onClick={() => testVoice(v.lang, 'नमस्ते। यह हिंदी आवाज')}
                      disabled={testingLang !== null}
                      className="w-full justify-start text-left text-xs border border-slate-300 hover:bg-slate-50 bg-white text-slate-700"
                    >
                      {testingLang === v.lang && <Loader className="h-3 w-3 animate-spin mr-1" />}
                      {v.name} ({v.lang})
                    </Button>
                  ))}
                </div>
              ) : (
                <div className="ml-6 text-xs text-slate-600">
                  <p>❌ No Hindi voice found</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Fix: Install Hindi language pack on Windows Settings
                  </p>
                </div>
              )}
            </div>

            {/* English Voice Status */}
            <div className="space-y-2 pt-2 border-t border-blue-200">
              <div className="flex items-center gap-2">
                {englishVoices.length > 0 ? (
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-red-600" />
                )}
                <span className="font-semibold text-sm">English</span>
              </div>

              {englishVoices.length > 0 ? (
                <div className="ml-6 space-y-1 max-h-40 overflow-y-auto">
                  {englishVoices.slice(0, 3).map((v) => (
                    <Button
                      key={v.name}
                      onClick={() => testVoice(v.lang, 'Hello. This is an English voice test.')}
                      disabled={testingLang !== null}
                      className="w-full justify-start text-left text-xs border border-slate-300 hover:bg-slate-50 bg-white text-slate-700"
                    >
                      {testingLang === v.lang && <Loader className="h-3 w-3 animate-spin mr-1" />}
                      {v.name}
                    </Button>
                  ))}
                  {englishVoices.length > 3 && (
                    <p className="text-xs text-slate-500 ml-2">+{englishVoices.length - 3} more</p>
                  )}
                </div>
              ) : (
                <div className="ml-6 text-xs text-slate-600">
                  <p>❌ No English voice found</p>
                  <p className="text-xs text-slate-500 mt-1">Your browser may not support speech synthesis</p>
                </div>
              )}
            </div>

            {/* Indian English Info */}
            {indianEnglishVoices.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-blue-200">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span className="font-semibold text-sm">Indian English Fallback</span>
                </div>
                <div className="ml-6 text-xs text-slate-600">
                  <p>✓ Found {indianEnglishVoices.length} Indian English voice(s)</p>
                  <p className="text-xs text-slate-500 mt-1">
                    This is used as fallback when Tamil/Hindi voices unavailable
                  </p>
                </div>
              </div>
            )}

            {/* Recommendations */}
            <div className="space-y-2 pt-2 border-t border-blue-200 bg-white rounded p-2">
              <p className="font-bold text-xs text-slate-900">Recommendations:</p>
              <ul className="text-xs text-slate-700 space-y-1 ml-2">
                {tamilVoices.length === 0 && (
                  <li>• Install Tamil language pack from Windows Settings</li>
                )}
                {hindiVoices.length === 0 && (
                  <li>• Install Hindi language pack from Windows Settings</li>
                )}
                {voices.length < 5 && (
                  <li>• Try Chrome or Edge browser (better voice support)</li>
                )}
                <li>• Make sure speaker volume is ON</li>
                <li>• Restart browser after installing language packs</li>
              </ul>
            </div>
          </>
        )}
      </Card>
    </div>
  )
}
