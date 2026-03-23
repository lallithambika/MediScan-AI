import { useState } from "react"
import { X } from "lucide-react"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Card } from "../ui/card"
import type { Medicine, TimeSlot } from "../../lib/types"
import { calculateEndDate } from "../../lib/adherenceUtils"
import { frequencyToSchedule } from "../../lib/scheduleUtils"

interface ManualMedicineEntryProps {
  onAdd: (medicine: Medicine) => void
  onCancel: () => void
  initialMedicine?: Medicine
}

const frequencyOptions = ["Once daily", "Twice daily", "Thrice daily", "As needed (SOS)"]

export function ManualMedicineEntry({ onAdd, onCancel, initialMedicine }: ManualMedicineEntryProps) {
  const [formData, setFormData] = useState({
    name: initialMedicine?.name || "",
    dosage: initialMedicine?.dosage || "",
    frequency: initialMedicine?.frequency || "Once daily",
    startDate: initialMedicine?.startDate || new Date().toISOString().split("T")[0],
    duration: initialMedicine?.duration ? String(initialMedicine.duration) : "7",
  })

  const [errors, setErrors] = useState<Record<string, string>>({})

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) newErrors.name = "Medicine name is required"
    if (!formData.dosage.trim()) newErrors.dosage = "Dosage is required"
    if (!formData.startDate) newErrors.startDate = "Start date is required"
    if (!formData.duration || parseInt(formData.duration) <= 0) newErrors.duration = "Duration must be greater than 0"

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) return

    const duration = parseInt(formData.duration)
    const endDate = calculateEndDate(formData.startDate, duration) || ""
    const schedule = frequencyToSchedule(formData.frequency)

    const newMedicine: Medicine = {
      id: initialMedicine?.id || `manual-med-${Date.now()}`,
      name: formData.name.trim(),
      normalizedName: formData.name.toLowerCase(),
      dosage: formData.dosage.trim(),
      frequency: formData.frequency,
      schedule: schedule as TimeSlot[],
      verificationStatus: "uncertain",
      riskLevel: "safe",
      startDate: formData.startDate,
      duration,
      endDate,
      doseRecords: initialMedicine?.doseRecords || [],
      adherencePercentage: initialMedicine?.adherencePercentage || 0,
      streak: initialMedicine?.streak || 0,
      completionStatus: "ongoing",
    }

    onAdd(newMedicine)
  }

  return (
    <Card className="space-y-4 border-2 border-blue-200 bg-blue-50">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-slate-900">Add Medicine</h3>
        <button
          onClick={onCancel}
          className="rounded p-1 hover:bg-slate-200"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {/* Medicine Name */}
        <div>
          <label className="block text-sm font-medium text-slate-700">Medicine Name *</label>
          <Input
            type="text"
            placeholder="e.g., Paracetamol"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className={errors.name ? "border-red-500" : ""}
          />
          {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
        </div>

        {/* Dosage */}
        <div>
          <label className="block text-sm font-medium text-slate-700">Dosage *</label>
          <Input
            type="text"
            placeholder="e.g., 500mg or 2 tablets"
            value={formData.dosage}
            onChange={(e) => setFormData({ ...formData, dosage: e.target.value })}
            className={errors.dosage ? "border-red-500" : ""}
          />
          {errors.dosage && <p className="mt-1 text-xs text-red-600">{errors.dosage}</p>}
        </div>

        {/* Frequency */}
        <div>
          <label className="block text-sm font-medium text-slate-700">Frequency *</label>
          <select
            value={formData.frequency}
            onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          >
            {frequencyOptions.map((freq) => (
              <option key={freq} value={freq}>
                {freq}
              </option>
            ))}
          </select>
        </div>

        {/* Start Date */}
        <div>
          <label className="block text-sm font-medium text-slate-700">Start Date *</label>
          <Input
            type="date"
            value={formData.startDate}
            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
            className={errors.startDate ? "border-red-500" : ""}
          />
          {errors.startDate && <p className="mt-1 text-xs text-red-600">{errors.startDate}</p>}
        </div>

        {/* Duration */}
        <div>
          <label className="block text-sm font-medium text-slate-700">Duration (days) *</label>
          <Input
            type="number"
            placeholder="e.g., 7"
            min="1"
            max="365"
            value={formData.duration}
            onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
            className={errors.duration ? "border-red-500" : ""}
          />
          {errors.duration && <p className="mt-1 text-xs text-red-600">{errors.duration}</p>}
          {formData.duration && formData.startDate && (
            <p className="mt-1 text-xs text-slate-500">
              End date: {calculateEndDate(formData.startDate, parseInt(formData.duration))}
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 pt-2">
          <Button type="submit" className="flex-1 bg-green-600 hover:bg-green-700">
            Add Medicine
          </Button>
          <Button type="button" onClick={onCancel} className="flex-1 bg-slate-300 hover:bg-slate-400 text-slate-800">
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  )
}
