/**
 * Voice Reminder Preferences
 * Settings for controlling voice announcements and sounds
 */

import { Volume2 } from "lucide-react"
import { Card } from "../ui/card"
import type { ReactNode } from "react"

interface VoiceReminderSettingsProps {
  voiceEnabled: boolean
  soundEnabled: boolean
  autoAnnounce: boolean
  onVoiceToggle: (enabled: boolean) => void
  onSoundToggle: (enabled: boolean) => void
  onAutoAnnounceToggle: (enabled: boolean) => void
}

export function VoiceReminderSettings({
  voiceEnabled,
  soundEnabled,
  autoAnnounce,
  onVoiceToggle,
  onSoundToggle,
  onAutoAnnounceToggle,
}: VoiceReminderSettingsProps) {
  const SettingRow = ({
    icon,
    title,
    description,
    enabled,
    onToggle,
  }: {
    icon: ReactNode
    title: string
    description: string
    enabled: boolean
    onToggle: (enabled: boolean) => void
  }) => (
    <div className="flex items-start justify-between gap-3 p-3 bg-white rounded-lg border border-slate-200 hover:border-slate-300 transition-colors">
      <div className="flex items-start gap-3 flex-1">
        <div className="text-xl mt-0.5">{icon}</div>
        <div className="flex-1">
          <p className="text-sm font-medium text-slate-900">{title}</p>
          <p className="text-xs text-slate-600 mt-0.5">{description}</p>
        </div>
      </div>
      <button
        onClick={() => onToggle(!enabled)}
        className={`px-3 py-1.5 rounded-lg font-medium text-xs transition-all duration-200 flex-shrink-0 ${
          enabled
            ? "bg-blue-100 text-blue-700 hover:bg-blue-200"
            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
        }`}
      >
        {enabled ? "On" : "Off"}
      </button>
    </div>
  )

  return (
    <Card className="space-y-3 bg-gradient-to-br from-purple-50 to-white border-purple-200">
      <div className="flex items-center gap-2">
        <Volume2 className="h-5 w-5 text-purple-600" />
        <h3 className="font-bold text-slate-900">Voice Reminders</h3>
      </div>

      <div className="space-y-2">
        <SettingRow
          icon="🔔"
          title="Auto-Announce Doses"
          description="Automatically announce when it's time to take your medicine"
          enabled={autoAnnounce}
          onToggle={onAutoAnnounceToggle}
        />

        <SettingRow
          icon="🔊"
          title="Voice Speaking"
          description="Read reminders aloud using text-to-speech (if supported)"
          enabled={voiceEnabled}
          onToggle={onVoiceToggle}
        />

        <SettingRow
          icon="🔔"
          title="Alert Sounds"
          description="Play notification chimes and sounds for reminders"
          enabled={soundEnabled}
          onToggle={onSoundToggle}
        />
      </div>

      <p className="text-xs text-slate-600 italic px-1">
        💡 Enable voice reminders for better medication adherence. Your device will announce when it's time to take medicine.
      </p>
    </Card>
  )
}
