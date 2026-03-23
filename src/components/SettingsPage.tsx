/**
 * Settings Page Component
 * User preferences: allergies, logout, account info
 */

import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, AlertCircle, Plus, X, Heart, Volume2 } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useMediScanContext } from '../context/MediScanContext'
import { useTranslation } from '../hooks/useTranslation'
import { debugVoices } from '../lib/voiceReminder'
import { Card } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'

interface SettingsPageProps {
  helpLanguage: 'en' | 'hi' | 'ta'
  onHelpLanguageChange: (lang: 'en' | 'hi' | 'ta') => void
  ttsLocale: 'en-US' | 'hi-IN' | 'ta-IN'
  onTtsLocaleChange: (locale: 'en-US' | 'hi-IN' | 'ta-IN') => void
}

export function SettingsPage({ helpLanguage, onHelpLanguageChange, ttsLocale, onTtsLocaleChange }: SettingsPageProps) {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { userAllergies, setAllergies } = useMediScanContext()
  const { t, language, setLanguage } = useTranslation()
  const [currentAllergy, setCurrentAllergy] = useState('')
  const [allergies, setLocalAllergies] = useState<string[]>(userAllergies || [])
  const [voiceEnabled, setVoiceEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem('mediScanVoiceEnabled')
      return saved !== 'false' // Default to true
    } catch {
      return true
    }
  })

  useEffect(() => {
    setLocalAllergies(userAllergies || [])
  }, [userAllergies])

  const handleAddAllergy = () => {
    if (currentAllergy.trim()) {
      const updatedAllergies = [...allergies, currentAllergy.trim()]
      setLocalAllergies(updatedAllergies)
      setAllergies(updatedAllergies)
      setCurrentAllergy('')
    }
  }

  const handleRemoveAllergy = (index: number) => {
    const updatedAllergies = allergies.filter((_, i) => i !== index)
    setLocalAllergies(updatedAllergies)
    setAllergies(updatedAllergies)
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleAddAllergy()
    }
  }

  return (
    <div className="space-y-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">{t('nav.settings')}</h1>
          <p className="text-sm text-slate-500 mt-1">Manage your preferences and account</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* Account Section */}
        <Card className="space-y-4">
          <div>
            <p className="text-xs text-slate-600 uppercase tracking-wide">{t('settings.account')}</p>
            <p className="text-lg font-bold text-slate-900 mt-1">{user?.email || t('settings.user')}</p>
            {user?.user_metadata?.full_name && (
              <p className="text-sm text-slate-600 mt-1">{user.user_metadata.full_name}</p>
            )}
          </div>
          <Button
            onClick={handleLogout}
            className="w-full gap-2 justify-center bg-slate-200 hover:bg-slate-300 text-slate-700 from-slate-200 to-slate-200"
          >
            <LogOut className="h-4 w-4" />
            {t('auth.logout')}
          </Button>
        </Card>

        {/* Allergies Section */}
        <Card className="space-y-4">
          <div>
            <p className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Heart className="h-4 w-4 text-red-600" />
              {t('settings.medicalAllergies')}
            </p>
            <p className="text-xs text-slate-600 mt-1">
              {t('settings.allergiesDescription')}
            </p>
          </div>

          {/* Add Allergy Input */}
          <div className="space-y-2">
            <div className="flex gap-2">
              <Input
                type="text"
                placeholder={t('settings.allergyPlaceholder')}
                value={currentAllergy}
                onChange={(e) => setCurrentAllergy(e.target.value)}
                onKeyPress={handleKeyPress}
                className="flex-1"
              />
              <Button
                onClick={handleAddAllergy}
                className="gap-2 px-3"
                disabled={!currentAllergy.trim()}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Allergies List */}
          {allergies.length > 0 ? (
            <div className="space-y-2">
              {allergies.map((allergy, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between bg-red-50 border border-red-200 rounded-lg p-3"
                >
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-red-600" />
                    <p className="text-sm font-medium text-red-900">{allergy}</p>
                  </div>
                  <button
                    onClick={() => handleRemoveAllergy(index)}
                    className="p-1 hover:bg-red-100 rounded transition-colors"
                  >
                    <X className="h-4 w-4 text-red-600" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-3 bg-slate-100 rounded-lg text-center">
              <p className="text-xs text-slate-600">{t('settings.noAllergies')}</p>
            </div>
          )}
        </Card>

        {/* UI Language Section */}
        <Card className="space-y-3">
          <div>
            <p className="text-xs text-slate-600 uppercase tracking-wide">{t('settings.uiLanguage')}</p>
            <p className="text-sm font-bold text-slate-900 mt-1">{language === 'en' ? t('languages.english') : language === 'hi' ? t('languages.hindi') : t('languages.tamil')}</p>
          </div>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as 'en' | 'hi' | 'ta')}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          >
            <option value="en">{t('languages.english')}</option>
            <option value="hi">{t('languages.hindi')}</option>
            <option value="ta">{t('languages.tamil')}</option>
          </select>
        </Card>

        {/* Help Language Section */}
        <Card className="space-y-3">
          <div>
            <p className="text-xs text-slate-600 uppercase tracking-wide">{t('settings.helpLanguage')}</p>
            <p className="text-sm font-bold text-slate-900 mt-1">{helpLanguage === 'en' ? t('languages.english') : helpLanguage === 'hi' ? t('languages.hindi') : t('languages.tamil')}</p>
          </div>
          <select
            value={helpLanguage}
            onChange={(e) => onHelpLanguageChange(e.target.value as 'en' | 'hi' | 'ta')}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          >
            <option value="en">{t('languages.english')}</option>
            <option value="hi">{t('languages.hindi')}</option>
            <option value="ta">{t('languages.tamil')}</option>
          </select>
        </Card>

        {/* TTS Voice Locale */}
        <Card className="space-y-3">
          <div>
            <p className="text-xs text-slate-600 uppercase tracking-wide">{t('settings.ttsLanguage')}</p>
            <p className="text-sm font-bold text-slate-900 mt-1">{ttsLocale}</p>
          </div>
          <select
            value={ttsLocale}
            onChange={(e) => onTtsLocaleChange(e.target.value as 'en-US' | 'hi-IN' | 'ta-IN')}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          >
            <option value="en-US">{t('settings.englishUS')}</option>
            <option value="hi-IN">{t('settings.hindiIN')}</option>
            <option value="ta-IN">{t('settings.tamilIN')}</option>
          </select>
        </Card>

        {/* ✅ Voice Enable/Disable Toggle */}
        <Card className="space-y-3">
          <div>
            <p className="text-xs text-slate-600 uppercase tracking-wide flex items-center gap-2">
              <Volume2 className="h-4 w-4" />
              Voice Help
            </p>
            <p className="text-sm font-bold text-slate-900 mt-1">
              {voiceEnabled ? '🔊 Enabled' : '🔇 Disabled'}
            </p>
          </div>
          <Button
            onClick={() => {
              const newState = !voiceEnabled
              setVoiceEnabled(newState)
              localStorage.setItem('mediScanVoiceEnabled', newState.toString())
            }}
            className={`w-full gap-2 justify-center ${
              voiceEnabled
                ? 'bg-blue-500 hover:bg-blue-600 text-white'
                : 'bg-slate-300 hover:bg-slate-400 text-slate-700'
            }`}
          >
            <Volume2 className="h-4 w-4" />
            {voiceEnabled ? 'Disable Voice' : 'Enable Voice'}
          </Button>
        </Card>

        {/* ✅ Debug Button for Voice Testing */}
        <Card className="space-y-3 border-orange-200 bg-orange-50">
          <div>
            <p className="text-xs text-orange-600 uppercase tracking-wide font-bold">🔧 Debug</p>
            <p className="text-xs text-orange-700 mt-1">Check available voices in console</p>
          </div>
          <Button
            onClick={() => {
              try {
                console.log('%c🎤 Opening Voice Diagnostics...', 'color: orange; font-weight: bold; font-size: 14px;')
                console.log('Checking debugVoices function...', typeof debugVoices)
                if (typeof debugVoices === 'function') {
                  debugVoices()
                  console.log('✅ debugVoices() executed')
                } else {
                  console.error('❌ debugVoices is not a function:', debugVoices)
                }
              } catch (error) {
                console.error('❌ Error in debugVoices:', error)
              }
            }}
            className="w-full gap-2 justify-center bg-orange-500 hover:bg-orange-600 text-white"
          >
            📱 Show Voices in Console (F12)
          </Button>
        </Card>

        {/* App Info */}
        <Card className="space-y-3 text-center">
          <div className="inline-flex h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 items-center justify-center">
            <Heart className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">{t('app.title')}</p>
            <p className="text-xs text-slate-600 mt-1">v1.0.0</p>
            <p className="text-xs text-slate-500 mt-2">{t('app.subtitle')}</p>
          </div>
        </Card>

        {/* Privacy */}
        <div className="text-center space-y-2">
          <p className="text-xs text-slate-600">
            {t('settings.privacyNotice')}
          </p>
          <div className="flex items-center justify-center gap-4">
            <a href="#" className="text-xs text-blue-600 hover:underline">
              {t('settings.privacyPolicy')}
            </a>
            <span className="text-slate-300">•</span>
            <a href="#" className="text-xs text-blue-600 hover:underline">
              {t('settings.termsOfService')}
            </a>
          </div>
        </div>
        </div>
      </div>
    </div>
  )
}
