import { useState } from "react"
import { Pencil, Plus, Trash2, Download, Pill, ChevronLeft, Home } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Alert } from "../ui/alert"
import { Badge } from "../ui/badge"
import { Button } from "../ui/button"
import { Card } from "../ui/card"
import { Input } from "../ui/input"
import type { AllergyProfile, AllergySeverity } from "../../lib/types"
import { searchPopularAllergies, getPopularAllergiesByCategory, exportAllergyProfile, exportAllergyProfileCsv, generateEmergencyCardText } from "../../lib/allergyDatabase"
import { AllergyCrossCheck } from "./AllergyCrossCheck"
import { AllergyTimeline } from "./AllergyTimeline"

type Props = {
  allergies: AllergyProfile[]
  medicines?: any[]
  onAdd: (allergy: string, severity: AllergySeverity) => Promise<void> | void
  onEdit: (id: string, allergy: string, severity: AllergySeverity) => Promise<void> | void
  onDelete: (id: string) => Promise<void> | void
}

type AllergyCategory = "drug" | "food" | "environmental" | "other"

export function MyAllergiesPage({ allergies, medicines = [], onAdd, onEdit, onDelete }: Props) {
  const [allergy, setAllergy] = useState("")
  const [severity, setSeverity] = useState<AllergySeverity>("medium")
  const [category, setCategory] = useState<AllergyCategory>("drug")
  const [symptoms, setSymptoms] = useState<string[]>([])
  const [symptomInput, setSymptomInput] = useState("")
  const [notes, setNotes] = useState("")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [inputError, setInputError] = useState<string | null>(null)
  const [showPopular, setShowPopular] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState<"manage" | "history" | "conflicts">("manage")

  const handleAddSymptom = () => {
    const trimmed = symptomInput.trim().toLowerCase()
    if (trimmed && !symptoms.includes(trimmed)) {
      setSymptoms([...symptoms, trimmed])
      setSymptomInput("")
    }
  }

  const handleRemoveSymptom = (symptom: string) => {
    setSymptoms(symptoms.filter((s) => s !== symptom))
  }

  const handleSelectPopular = (popularName: string, popularCategory: AllergyCategory) => {
    setAllergy(popularName)
    setCategory(popularCategory)
    const popular = searchPopularAllergies(popularName)[0]
    if (popular) {
      setSymptoms(popular.commonSymptoms)
      setSeverity(popular.commonSeverity as AllergySeverity)
    }
    setShowPopular(false)
  }

  const handleAddOrEdit = async () => {
    const normalized = allergy.trim().toLowerCase()
    if (normalized.length < 3) {
      setInputError("Allergy must be at least 3 characters.")
      return
    }
    setInputError(null)
    
    if (editingId) {
      await onEdit(editingId, normalized, severity)
      setEditingId(null)
    } else {
      await onAdd(normalized, severity)
    }
    
    setAllergy("")
    setSeverity("medium")
    setCategory("drug")
    setSymptoms([])
    setNotes("")
  }

  const handleExport = (format: "json" | "csv" | "emergency") => {
    const allergyData = allergies.map((a) => ({
      allergy: a.allergy,
      severity: a.severity,
      category: a.category,
      symptoms: a.symptoms,
      notes: a.notes,
    }))

    let content = ""
    let filename = `allergies-${new Date().toISOString().split("T")[0]}`

    if (format === "json") {
      content = exportAllergyProfile(allergyData)
      filename += ".json"
    } else if (format === "csv") {
      content = exportAllergyProfileCsv(allergyData)
      filename += ".csv"
    } else {
      content = generateEmergencyCardText(allergyData)
      filename += ".txt"
    }

    const blob = new Blob([content], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }

  const popularAllergies = searchQuery ? searchPopularAllergies(searchQuery) : []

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
          <h1 className="text-lg font-bold text-slate-900">My Allergies</h1>
        </div>

        <button
          onClick={() => navigate("/dashboard")}
          className="p-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors shadow-sm"
          title="Go Home"
        >
          <Home className="h-4 w-4" />
        </button>
      </div>
      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab("manage")}
          className={`px-3 py-2 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "manage"
              ? "border-blue-500 text-blue-600"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          Manage
        </button>
        <button
          onClick={() => setActiveTab("conflicts")}
          className={`px-3 py-2 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "conflicts"
              ? "border-blue-500 text-blue-600"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          Conflicts
        </button>
        <button
          onClick={() => setActiveTab("history")}
          className={`px-3 py-2 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "history"
              ? "border-blue-500 text-blue-600"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          Timeline
        </button>
      </div>

      {/* Manage Tab */}
      {activeTab === "manage" && (
        <>
          {/* Add/Edit Form */}
          <Card className="space-y-3">
            <p className="text-sm font-semibold text-slate-800">
              {editingId ? "Edit Allergy" : "Add New Allergy"}
            </p>

            {/* Quick Popular Allergies */}
            {!editingId && (
              <div className="space-y-2">
                <button
                  onClick={() => setShowPopular(!showPopular)}
                  className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                >
                  + Select from popular allergies
                </button>
                {showPopular && (
                  <div className="space-y-2">
                    <Input
                      placeholder="Search allergies..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && popularAllergies.length > 0 && (
                      <div className="grid grid-cols-2 gap-1 max-h-40 overflow-y-auto">
                        {popularAllergies.slice(0, 10).map((popular) => (
                          <button
                            key={popular.name}
                            onClick={() =>
                              handleSelectPopular(popular.name, popular.category)
                            }
                            className="text-left text-xs p-2 bg-blue-50 hover:bg-blue-100 rounded border border-blue-200 text-slate-900 transition-colors"
                          >
                            <p className="font-semibold">{popular.name}</p>
                            <p className="text-slate-600 text-xs">
                              {popular.category}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                    {!searchQuery && (
                      <div className="space-y-2">
                        {(
                          ["drug", "food", "environmental", "other"] as AllergyCategory[]
                        ).map((cat) => {
                          const items = getPopularAllergiesByCategory(cat)
                          return (
                            <div key={cat}>
                              <p className="text-xs font-semibold text-slate-600 capitalize mb-1">
                                {cat} Allergies
                              </p>
                              <div className="grid grid-cols-2 gap-1">
                                {items.slice(0, 4).map((popular) => (
                                  <button
                                    key={popular.name}
                                    onClick={() =>
                                      handleSelectPopular(
                                        popular.name,
                                        popular.category,
                                      )
                                    }
                                    className="text-left text-xs p-1.5 bg-slate-100 hover:bg-slate-200 rounded text-slate-900 transition-colors"
                                  >
                                    {popular.name}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Input Fields */}
            <div className="space-y-2">
              <Input
                value={allergy}
                onChange={(e) => setAllergy(e.target.value)}
                placeholder="e.g. penicillin"
              />

              {/* Severity and Category */}
              <div className="grid grid-cols-2 gap-2">
                <select
                  className="rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs"
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as AllergySeverity)}
                >
                  <option value="low">Low Severity</option>
                  <option value="medium">Medium Severity</option>
                  <option value="high">High Severity</option>
                </select>
                <select
                  className="rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as AllergyCategory)}
                >
                  <option value="drug">Drug Allergy</option>
                  <option value="food">Food Allergy</option>
                  <option value="environmental">Environmental</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {/* Symptoms */}
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Symptoms (optional)
                </label>
                <div className="flex gap-1 mb-1">
                  <Input
                    placeholder="e.g. itching, rash, swelling"
                    value={symptomInput}
                    onChange={(e) => setSymptomInput(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && handleAddSymptom()}
                  />
                  <button
                    onClick={handleAddSymptom}
                    className="px-2 bg-slate-200 hover:bg-slate-300 rounded text-xs font-semibold transition-colors"
                  >
                    Add
                  </button>
                </div>
                {symptoms.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {symptoms.map((symptom) => (
                      <Badge
                        key={symptom}
                        className="bg-blue-100 text-blue-800 flex items-center gap-1 cursor-pointer"
                        onClick={() => handleRemoveSymptom(symptom)}
                      >
                        {symptom} ×
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {/* Notes */}
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Notes (optional)
                </label>
                <textarea
                  placeholder="Personal notes or reaction details..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={2}
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              <Button
                className="flex-1 gap-2"
                onClick={handleAddOrEdit}
              >
                <Plus className="h-4 w-4" />
                {editingId ? "Update Allergy" : "Add Allergy"}
              </Button>
              {editingId && (
                <Button
                  className="flex-1 bg-slate-200 text-slate-900 hover:bg-slate-300"
                  onClick={() => {
                    setEditingId(null)
                    setAllergy("")
                    setSeverity("medium")
                    setCategory("drug")
                    setSymptoms([])
                    setNotes("")
                  }}
                >
                  Cancel Edit
                </Button>
              )}
            </div>
            {inputError && (
              <p className="text-xs text-rose-600">{inputError}</p>
            )}
          </Card>

          {/* Allergies List */}
          {allergies.length === 0 ? (
            <Alert>
              No allergies recorded yet. Add allergies to enable safety alerts.
            </Alert>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-900">
                  Your Allergies ({allergies.length})
                </p>
                {allergies.length > 0 && (
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleExport("json")}
                      className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                      title="Export as JSON"
                    >
                      JSON
                    </button>
                    <button
                      onClick={() => handleExport("csv")}
                      className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors"
                      title="Export as CSV"
                    >
                      CSV
                    </button>
                    <button
                      onClick={() => handleExport("emergency")}
                      className="text-xs px-2 py-1 bg-rose-100 text-rose-700 rounded hover:bg-rose-200 transition-colors flex items-center gap-1"
                      title="Generate emergency card"
                    >
                      <Download className="h-3 w-3" /> Card
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                {allergies.map((item) => (
                  <Card
                    key={item.id}
                    className={`space-y-2 border-l-4 ${
                      item.severity === "high"
                        ? "border-l-rose-500"
                        : item.severity === "medium"
                          ? "border-l-amber-500"
                          : "border-l-blue-500"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-slate-900">
                          {item.allergy}
                        </p>
                        <div className="flex gap-2 mt-1 flex-wrap">
                          <Badge className="bg-slate-100 text-slate-700">
                            {item.category}
                          </Badge>
                          <Badge
                            className={
                              item.severity === "high"
                                ? "bg-rose-100 text-rose-700"
                                : item.severity === "medium"
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-blue-100 text-blue-700"
                            }
                          >
                            {item.severity} severity
                          </Badge>
                        </div>
                        {item.symptoms && item.symptoms.length > 0 && (
                          <div className="mt-2">
                            <p className="text-xs text-slate-600 font-semibold mb-1">
                              Symptoms:
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {item.symptoms.map((s) => (
                                <span key={s} className="text-xs bg-slate-50 text-slate-700 px-1.5 py-0.5 rounded">
                                  {s}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        {item.notes && (
                          <p className="text-xs text-slate-600 mt-2 italic bg-slate-50 px-2 py-1 rounded">
                            {item.notes}
                          </p>
                        )}
                      </div>
                      <div className="flex gap-2 flex-shrink-0">
                        <button
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                          onClick={() => {
                            setEditingId(item.id)
                            setAllergy(item.allergy)
                            setSeverity(item.severity)
                            setCategory((item.category || "drug") as AllergyCategory)
                            setSymptoms(item.symptoms || [])
                            setNotes(item.notes || "")
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:text-rose-900 hover:bg-rose-100 transition-colors"
                          onClick={() => {
                            void onDelete(item.id)
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {/* Conflicts Tab */}
      {activeTab === "conflicts" && medicines.length > 0 && (
        <AllergyCrossCheck allergies={allergies} medicines={medicines} />
      )}
      {activeTab === "conflicts" && medicines.length === 0 && (
        <Alert>
          <Pill className="h-4 w-4 inline mr-2" />
          Add medicines from prescriptions to check for conflicts.
        </Alert>
      )}

      {/* Timeline Tab */}
      {activeTab === "history" && (
        <AllergyTimeline allergies={allergies} />
      )}
    </div>
  )
}

