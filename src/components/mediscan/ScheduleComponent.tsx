import { useEffect, useState } from "react"
import { Plus, Sun, CloudSun, Moon, CheckCircle2, XCircle, Clock, ChevronLeft, Home } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Card } from "../ui/card"
import { DoseTrackerCard } from "./DoseTrackerCard"
import { AdherenceDisplay } from "./AdherenceDisplay"
import { AlertsPanel } from "./AlertsPanel"
import { ConflictWarningCard } from "./ConflictWarningCard"
import { SmartRemindersCard } from "./SmartRemindersCard"
import { ManualMedicineEntry } from "./ManualMedicineEntry"
import { VoiceAlertAnnouncer } from "./VoiceAlertAnnouncer"
import { VoiceReminderSettings } from "./VoiceReminderSettings"
import { ExpiryAlertPanel } from "./ExpiryAlertPanel"
import { ExpiryDatePicker } from "./ExpiryDatePicker"
import { Button } from "../ui/button"
import type { ScheduledGroups } from "../../hooks/useMediScan"
import type { DrugConflict, Medicine, MedicineAlert } from "../../lib/types"
import { detectDrugConflicts } from "../../lib/alertsManager"

interface EnhancedScheduleComponentProps {
  groups: ScheduledGroups
  medicines: Medicine[]
  alerts: MedicineAlert[]
  onAddMedicine: (medicine: Medicine) => void
  onMarkTaken: (medicineId: string, timeSlot: "morning" | "afternoon" | "night", date: string) => void
  onMarkSkipped: (medicineId: string, timeSlot: "morning" | "afternoon" | "night", date: string) => void
  onDismissAlert: (alertId: string) => void
  onSetExpiry?: (medicineId: string, expiryDate: string | null) => void
  drugConflicts?: DrugConflict[]
  refreshAlerts: () => void
}

export function ScheduleComponent({
  groups,
  medicines,
  alerts,
  onAddMedicine,
  onMarkTaken,
  onMarkSkipped,
  onDismissAlert,
  onSetExpiry,
  drugConflicts = [],
  refreshAlerts,
}: EnhancedScheduleComponentProps) {
  const [showManualEntry, setShowManualEntry] = useState(false)
  const [selectedMedicine, setSelectedMedicine] = useState<Medicine | undefined>()
  const [pickerOpen, setPickerOpen] = useState(false)
  const [selectedMedicineId, setSelectedMedicineId] = useState<string>('')

  const initialVoiceSettings = () => {
    try {
      const saved = localStorage.getItem('mediScanVoiceSettings')
      if (saved) return JSON.parse(saved) as { voiceEnabled: boolean; soundEnabled: boolean; autoAnnounce: boolean }
    } catch {
      // ignore malformed localStorage data
    }
    return { voiceEnabled: true, soundEnabled: true, autoAnnounce: true }
  }

  const [voiceSettings, setVoiceSettings] = useState(initialVoiceSettings)


  // Auto-persist voice reminder settings in localStorage
  useEffect(() => {
    localStorage.setItem("mediScanVoiceSettings", JSON.stringify(voiceSettings))
  }, [voiceSettings])

  // Auto-refresh alerts every minute while schedule is visible
  useEffect(() => {
    refreshAlerts()
    const interval = setInterval(() => {
      refreshAlerts()
    }, 60_000)

    return () => clearInterval(interval)
  }, [refreshAlerts])

  const hasAny = groups.morning.length || groups.afternoon.length || groups.night.length
  const conflicts = detectDrugConflicts(medicines)

  // Calculate daily summary
  const today = new Date().toISOString().split("T")[0]
  const takenDoses = medicines.reduce(
    (sum, m) => {
      const todayRecord = m.doseRecords?.find(r => r.date === today)
      if (!todayRecord) return sum
      let count = 0
      if (todayRecord.morning === true) count++
      if (todayRecord.afternoon === true) count++
      if (todayRecord.night === true) count++
      return sum + count
    },
    0
  )
  const missedDoses = medicines.reduce(
    (sum, m) => {
      const todayRecord = m.doseRecords?.find(r => r.date === today)
      if (!todayRecord) return sum
      let count = 0
      if (todayRecord.morning === false) count++
      if (todayRecord.afternoon === false) count++
      if (todayRecord.night === false) count++
      return sum + count
    },
    0
  )
  const pendingDoses = (groups.morning.length + groups.afternoon.length + groups.night.length)

  if (!hasAny && !showManualEntry) {
    return (
      <div className="space-y-4 pb-20">
        <Card className="text-center py-6">
          <p className="text-sm font-semibold text-slate-900">No schedule time available for current medicines.</p>
        </Card>
      </div>
    )
  }

  const navigate = useNavigate()

  return (
    <div className="space-y-4 pb-20">
      {/* Page Header with navigation */}
      <div className="flex items-center justify-between gap-2 bg-slate-50/95 backdrop-blur py-2 -mx-1 px-1 rounded-xl sticky top-0 z-10">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors text-sm font-medium shadow-sm"
        >
          <ChevronLeft className="h-4 w-4" />
          Back
        </button>

        <div className="text-center">
          <h1 className="text-lg font-bold text-slate-900">Your Schedule</h1>
        </div>

        <button
          onClick={() => navigate("/dashboard")}
          className="p-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors shadow-sm"
          title="Go Home"
        >
          <Home className="h-4 w-4" />
        </button>
      </div>

      {/* Auto-announce scheduled dose reminders */}
      <VoiceAlertAnnouncer
        alerts={alerts}
        autoAnnounce={voiceSettings.autoAnnounce}
        enableVoice={voiceSettings.voiceEnabled}
        enableSound={voiceSettings.soundEnabled}
      />

      {/* Voice Reminder Settings */}
      <VoiceReminderSettings
        voiceEnabled={voiceSettings.voiceEnabled}
        soundEnabled={voiceSettings.soundEnabled}
        autoAnnounce={voiceSettings.autoAnnounce}
        onVoiceToggle={(enabled) =>
          setVoiceSettings((prev) => ({ ...prev, voiceEnabled: enabled }))
        }
        onSoundToggle={(enabled) =>
          setVoiceSettings((prev) => ({ ...prev, soundEnabled: enabled }))
        }
        onAutoAnnounceToggle={(enabled) =>
          setVoiceSettings((prev) => ({ ...prev, autoAnnounce: enabled }))
        }
      />

      {/* Daily Summary Card */}
      {hasAny && (
        <Card className="space-y-3 bg-gradient-to-br from-blue-50 to-white border-blue-200">
          <p className="text-sm font-bold text-slate-900">Today's Progress</p>
          <div className="grid grid-cols-3 gap-2">
            <div className="p-3 bg-white rounded-lg border border-emerald-200 text-center">
              <p className="text-2xl font-bold text-emerald-600">{takenDoses}</p>
              <p className="text-xs text-slate-600 mt-1 flex items-center justify-center gap-1">
                <CheckCircle2 className="h-3 w-3" />Taken
              </p>
            </div>
            <div className="p-3 bg-white rounded-lg border border-amber-200 text-center">
              <p className="text-2xl font-bold text-amber-600">{pendingDoses}</p>
              <p className="text-xs text-slate-600 mt-1 flex items-center justify-center gap-1">
                <Clock className="h-3 w-3" />Pending
              </p>
            </div>
            <div className="p-3 bg-white rounded-lg border border-red-200 text-center">
              <p className="text-2xl font-bold text-red-600">{missedDoses}</p>
              <p className="text-xs text-slate-600 mt-1 flex items-center justify-center gap-1">
                <XCircle className="h-3 w-3" />Missed
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Alerts Section */}
      {alerts.length > 0 && (
        <AlertsPanel alerts={alerts} onDismiss={onDismissAlert} />
      )}

      {/* Expiry Alert Panel - Milestone 3 Feature */}
      {medicines.length > 0 && (
        <div>
          <ExpiryAlertPanel 
            medicines={medicines}
            onMedicineClick={(medicineId) => {
              setSelectedMedicineId(medicineId)
              setPickerOpen(true)
            }}
          />
        </div>
      )}

      {/* Drug Conflicts */}
      {drugConflicts.length > 0 && (
        <Card className="space-y-2 border-2 border-red-200 bg-red-50">
          <p className="text-sm font-semibold text-red-900">Dataset Interaction Alerts</p>
          {drugConflicts.map((conflict) => (
            <p key={conflict.id} className="text-xs text-red-800">
              {conflict.riskLevel === "high" ? "⚠️ High Risk Interaction" : conflict.riskLevel === "medium" ? "⚠️ Moderate Risk" : "ℹ️ Low Risk"}: {conflict.medicineA} + {conflict.medicineB}
            </p>
          ))}
        </Card>
      )}
      {conflicts.size > 0 && (
        <div className="space-y-2">
          {Array.from(conflicts).map(([slot, conflictMedicines]) => (
            <ConflictWarningCard
              key={`conflict-${slot}`}
              timeSlot={slot}
              medicines={conflictMedicines}
            />
          ))}
        </div>
      )}

      {/* Manual Medicine Entry Form */}
      {showManualEntry && (
        <ManualMedicineEntry
          onAdd={(medicine) => {
            onAddMedicine(medicine)
            setShowManualEntry(false)
          }}
          onCancel={() => {
            setShowManualEntry(false)
            setSelectedMedicine(undefined)
          }}
          initialMedicine={selectedMedicine}
        />
      )}

      {/* Add Medicine Button */}
      {!showManualEntry && (
        <Button
          onClick={() => setShowManualEntry(true)}
          className="w-full gap-2"
        >
          <Plus className="h-4 w-4" />
          Add Medicine
        </Button>
      )}

      {/* Schedule by Time Slot */}
      {hasAny && (
        <>
          <div className="space-y-4">
            {/* Morning */}
            {groups.morning.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 px-1">
                  <Sun className="h-5 w-5 text-amber-600" />
                  <h3 className="text-sm font-bold text-slate-900">Morning</h3>
                  <span className="text-xs text-slate-600 ml-auto font-medium">9:00 AM</span>
                </div>
                <div className="space-y-2">
                  {groups.morning.map((medicine) => (
                    <DoseTrackerCard
                      key={`morning-${medicine.id}`}
                      medicine={medicine}
                      timeSlot="morning"
                      onMarkTaken={onMarkTaken}
                      onMarkSkipped={onMarkSkipped}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Afternoon */}
            {groups.afternoon.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 px-1">
                  <CloudSun className="h-5 w-5 text-orange-600" />
                  <h3 className="text-sm font-bold text-slate-900">Afternoon</h3>
                  <span className="text-xs text-slate-600 ml-auto font-medium">2:00 PM</span>
                </div>
                <div className="space-y-2">
                  {groups.afternoon.map((medicine) => (
                    <DoseTrackerCard
                      key={`afternoon-${medicine.id}`}
                      medicine={medicine}
                      timeSlot="afternoon"
                      onMarkTaken={onMarkTaken}
                      onMarkSkipped={onMarkSkipped}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Night */}
            {groups.night.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 px-1">
                  <Moon className="h-5 w-5 text-indigo-600" />
                  <h3 className="text-sm font-bold text-slate-900">Night</h3>
                  <span className="text-xs text-slate-600 ml-auto font-medium">9:00 PM</span>
                </div>
                <div className="space-y-2">
                  {groups.night.map((medicine) => (
                    <DoseTrackerCard
                      key={`night-${medicine.id}`}
                      medicine={medicine}
                      timeSlot="night"
                      onMarkTaken={onMarkTaken}
                      onMarkSkipped={onMarkSkipped}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Adherence Tracking */}
          <div className="mt-6 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 px-1">📊 Adherence Tracking</h3>
            <div className="space-y-3">
              {medicines.map((medicine) => (
                <div key={`adherence-${medicine.id}`} className="space-y-2">
                  <AdherenceDisplay medicine={medicine} />
                  <SmartRemindersCard medicine={medicine} />
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Expiry Date Picker Modal */}
      {selectedMedicineId && (
        <ExpiryDatePicker
          medicineId={selectedMedicineId}
          medicineName={medicines.find(m => m.id === selectedMedicineId)?.name || ''}
          currentExpiryDate={medicines.find(m => m.id === selectedMedicineId)?.expiryDate}
          onExpiryDateChange={(id, date) => {
            onSetExpiry?.(id, date)
            setPickerOpen(false)
          }}
          isOpen={pickerOpen}
          onClose={() => {
            setPickerOpen(false)
            setSelectedMedicineId('')
          }}
        />
      )}
    </div>
  )
}
