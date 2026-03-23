import { Card } from "../ui/card"
import { Badge } from "../ui/badge"
import type { Prescription } from "../../lib/types"
import { Calendar, Pill, FileText, TrendingUp, ChevronLeft, Home } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useState } from "react"

export function HistoryComponent({ history }: { history: Prescription[] }) {
  const [viewMode, setViewMode] = useState<"list" | "timeline" | "compare">("list")
  const [selectedForComparison, setSelectedForComparison] = useState<string[]>([])
  const [expandedId, setExpandedId] = useState<string | null>(null)

  if (!history.length) {
    return (
      <Card className="text-center space-y-3 py-8">
        <div className="text-4xl">📋</div>
        <p className="text-sm font-medium text-slate-700">No prescriptions yet</p>
        <p className="text-xs text-slate-600">Upload a prescription to get started</p>
      </Card>
    )
  }

  const scanned = history.filter((item) => !item.id.includes("manual"))
  const manual = history.filter((item) => item.id.includes("manual"))

  // Sort by date
  const sortedHistory = [...history].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  )

  // Get medicine frequency across all prescriptions
  const getMedicineFrequency = () => {
    const freq: Record<string, number> = {}
    history.forEach((rx) => {
      rx.medicines.forEach((med) => {
        freq[med.normalizedName] = (freq[med.normalizedName] || 0) + 1
      })
    })
    return Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
  }

  const medicineFrequency = getMedicineFrequency()

  // Get comparison stats
  const getComparisonStats = () => {
    const compareSelected = selectedForComparison
      .map((id) => history.find((h) => h.id === id))
      .filter(Boolean) as Prescription[]

    if (compareSelected.length < 2) return null

    const allMeds = compareSelected.flatMap((rx) => rx.medicines)
    const commonMeds = allMeds.filter(
      (med, idx) =>
        allMeds.findIndex((m) => m.normalizedName === med.normalizedName) === idx &&
        allMeds.filter((m) => m.normalizedName === med.normalizedName).length ===
          compareSelected.length
    )

    const newMeds = compareSelected[compareSelected.length - 1].medicines.filter(
      (med) =>
        !compareSelected
          .slice(0, -1)
          .some((rx) => rx.medicines.some((m) => m.normalizedName === med.normalizedName))
    )

    const stoppedMeds = compareSelected[0].medicines.filter(
      (med) =>
        !compareSelected[compareSelected.length - 1].medicines.some(
          (m) => m.normalizedName === med.normalizedName
        )
    )

    return { commonMeds, newMeds, stoppedMeds }
  }

  const toggleComparison = (id: string) => {
    if (selectedForComparison.includes(id)) {
      setSelectedForComparison(selectedForComparison.filter((x) => x !== id))
    } else {
      setSelectedForComparison([...selectedForComparison, id])
    }
  }

  const comparisonStats = getComparisonStats()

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
          <h1 className="text-lg font-bold text-slate-900">Medical History</h1>
        </div>

        <button
          onClick={() => navigate("/dashboard")}
          className="p-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors shadow-sm"
          title="Go Home"
        >
          <Home className="h-4 w-4" />
        </button>
      </div>
      {/* View Mode Selector */}
      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={() => {
            setViewMode("list")
            setSelectedForComparison([])
          }}
          className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
            viewMode === "list"
              ? "bg-blue-600 text-white"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          📋 List
        </button>
        <button
          onClick={() => {
            setViewMode("timeline")
            setSelectedForComparison([])
          }}
          className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
            viewMode === "timeline"
              ? "bg-blue-600 text-white"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          📅 Timeline
        </button>
        <button
          onClick={() => setViewMode("compare")}
          className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
            viewMode === "compare"
              ? "bg-blue-600 text-white"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          🔄 Compare
        </button>
      </div>

      {viewMode === "list" && (
        <div className="space-y-4">
          <section className="space-y-2">
            <p className="text-xs font-semibold uppercase text-slate-500">Scanned ({scanned.length})</p>
            {scanned.length === 0 ? (
              <Card className="text-sm text-slate-500">No scanned prescriptions.</Card>
            ) : null}
            {scanned.map((item) => (
              <Card
                key={item.id}
                className="space-y-2 hover:bg-white/90 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Calendar className="h-4 w-4 text-slate-600" />
                      <p className="text-xs font-medium text-slate-600">
                        {new Date(item.createdAt).toLocaleDateString("en-US", {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Pill className="h-4 w-4 text-blue-600" />
                      <p className="text-sm font-semibold text-slate-900">
                        {item.medicines.length} medicine{item.medicines.length !== 1 ? "s" : ""}
                      </p>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Preview: {item.medicines[0]?.name ?? "No medicines"}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <Badge className="bg-blue-100 text-blue-700 text-xs">
                      {item.confidenceScore ?? 75}%
                    </Badge>
                  </div>
                </div>

                {item.extractedText && (
                  <div className="bg-slate-50 rounded-lg p-2 border border-slate-200">
                    <p className="text-xs text-slate-600 line-clamp-2">
                      <FileText className="h-3 w-3 inline mr-1" />
                      {item.extractedText || "No text extracted"}
                    </p>
                  </div>
                )}

                {item.medicines.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {item.medicines.slice(0, 3).map((med) => (
                      <Badge key={med.id} className="bg-green-100 text-green-700 text-xs">
                        {med.name}
                      </Badge>
                    ))}
                    {item.medicines.length > 3 && (
                      <Badge className="bg-slate-100 text-slate-700 text-xs">
                        +{item.medicines.length - 3} more
                      </Badge>
                    )}
                  </div>
                )}
              </Card>
            ))}
          </section>

          <section className="space-y-2">
            <p className="text-xs font-semibold uppercase text-slate-500">Manual ({manual.length})</p>
            {manual.length === 0 ? (
              <Card className="text-sm text-slate-500">No manual entries.</Card>
            ) : null}
            {manual.map((item) => (
              <Card key={item.id} className="space-y-2">
                <p className="text-xs text-slate-500">{new Date(item.createdAt).toLocaleString()}</p>
                <p className="text-sm font-semibold text-slate-900">{item.medicines.length} medicines</p>
                <p className="text-xs text-slate-500">Preview: {item.medicines[0]?.name ?? "No medicines"}</p>
              </Card>
            ))}
          </section>
        </div>
      )}

      {viewMode === "timeline" && (
        <div className="space-y-4">
          {/* Medicine Trends */}
          {medicineFrequency.length > 0 && (
            <Card className="space-y-3 bg-gradient-to-br from-purple-50 to-transparent border-purple-200">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-purple-600" />
                <p className="text-sm font-bold text-slate-900">🔝 Top Recurring Medicines</p>
              </div>
              <div className="space-y-2">
                {medicineFrequency.map(([medName, count]) => (
                  <div key={medName} className="flex items-center justify-between">
                    <p className="text-sm text-slate-700 capitalize">{medName}</p>
                    <Badge className="bg-purple-100 text-purple-800 text-xs">
                      {count}× prescription{count !== 1 ? "s" : ""}
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Chronological Timeline */}
          <div className="space-y-4">
            {sortedHistory.map((rx, idx) => {
              const date = new Date(rx.createdAt)
              const dayOfMonth = date.getDate()
              const isScanned = !rx.id.includes("manual")

              return (
                <div key={rx.id} className="relative">
                  {/* Timeline connector */}
                  {idx < sortedHistory.length - 1 && (
                    <div className="absolute left-6 top-12 w-0.5 h-4 bg-gradient-to-b from-blue-400 to-slate-200" />
                  )}

                  <div className="flex gap-4">
                    {/* Timeline dot */}
                    <div
                      className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold border-4 ${
                        isScanned
                          ? "bg-blue-100 text-blue-600 border-blue-300"
                          : "bg-green-100 text-green-600 border-green-300"
                      }`}
                    >
                      {dayOfMonth}
                    </div>

                    {/* Prescription card */}
                    <Card
                      onClick={() => setExpandedId(expandedId === rx.id ? null : rx.id)}
                      className="flex-1 cursor-pointer hover:shadow-md transition-shadow"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {date.toLocaleString("en-US", {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                            <p className="text-xs text-slate-600 mt-1">
                              {rx.medicines.length} medicine{rx.medicines.length !== 1 ? "s" : ""}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            {rx.confidenceScore && (
                              <Badge className="bg-blue-100 text-blue-800 text-xs">
                                {rx.confidenceScore}%
                              </Badge>
                            )}
                            <Badge
                              className={
                                isScanned
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-green-100 text-green-800"
                              }
                            >
                              {isScanned ? "Scanned" : "Manual"}
                            </Badge>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1">
                          {rx.medicines.slice(0, 3).map((med) => (
                            <Badge
                              key={med.id}
                              className={
                                med.verificationStatus === "verified"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : med.verificationStatus === "uncertain"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-slate-100 text-slate-800"
                              }
                            >
                              {med.name}
                            </Badge>
                          ))}
                          {rx.medicines.length > 3 && (
                            <Badge className="bg-slate-100 text-slate-700 text-xs">
                              +{rx.medicines.length - 3}
                            </Badge>
                          )}
                        </div>

                        {expandedId === rx.id && (
                          <div className="border-t pt-2 mt-2 space-y-2 text-xs">
                            {rx.doctorName && (
                              <p className="text-slate-700">
                                <span className="font-semibold">👨‍⚕️ Doctor:</span> {rx.doctorName}
                              </p>
                            )}
                            {rx.patientName && (
                              <p className="text-slate-700">
                                <span className="font-semibold">👤 Patient:</span> {rx.patientName}
                              </p>
                            )}
                            <p className="text-slate-700">
                              <span className="font-semibold">🔍 Source:</span>{" "}
                              {rx.ocrSource ?? "Manual"}
                            </p>
                          </div>
                        )}
                      </div>
                    </Card>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {viewMode === "compare" && (
        <div className="space-y-4">
          <Card className="bg-blue-50 border-blue-200 space-y-2 p-3">
            <p className="text-sm font-semibold text-blue-900">
              ℹ️ Select 2+ prescriptions to compare
            </p>
            <p className="text-xs text-blue-800">
              See how your medicines changed over time
            </p>
            <p className="text-xs text-slate-600 mt-2">
              Selected: {selectedForComparison.length}
            </p>
          </Card>

          {/* Prescription Selection */}
          <div className="space-y-2">
            {sortedHistory.map((rx) => {
              const isSelected = selectedForComparison.includes(rx.id)
              const isScanned = !rx.id.includes("manual")
              return (
                <div
                  key={rx.id}
                  onClick={() => toggleComparison(rx.id)}
                  className={`p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-blue-50 border-blue-400"
                      : "bg-white border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 ${
                        isSelected
                          ? "bg-blue-600 border-blue-600"
                          : "border-slate-300"
                      }`}
                    >
                      {isSelected && <span className="text-white text-xs">✓</span>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Calendar className="h-4 w-4 text-slate-600" />
                        <p className="text-sm font-semibold text-slate-900">
                          {new Date(rx.createdAt).toLocaleDateString("en-US", {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                      <p className="text-xs text-slate-600">
                        {rx.medicines.length} medicine{rx.medicines.length !== 1 ? "s" : ""} •{" "}
                        {isScanned ? (
                          <span className="text-blue-600">Scanned</span>
                        ) : (
                          <span className="text-green-600">Manual</span>
                        )}
                      </p>
                      {rx.medicines.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {rx.medicines.slice(0, 3).map((med) => (
                            <Badge key={med.id} className="bg-blue-100 text-blue-800 text-xs">
                              {med.name}
                            </Badge>
                          ))}
                          {rx.medicines.length > 3 && (
                            <Badge className="bg-slate-100 text-slate-700 text-xs">
                              +{rx.medicines.length - 3}
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Comparison Results */}
          {comparisonStats && selectedForComparison.length > 1 && (
            <Card className="space-y-4 bg-gradient-to-br from-emerald-50 to-transparent border-emerald-200">
              <p className="text-sm font-bold text-slate-900">📊 Comparison Analysis</p>

              {/* Common Medicines */}
              {comparisonStats.commonMeds.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-2">
                    ✓ Consistent Medicines ({comparisonStats.commonMeds.length})
                  </p>
                  <div className="space-y-1">
                    {comparisonStats.commonMeds.slice(0, 5).map((med) => (
                      <div
                        key={med.id}
                        className="flex items-center justify-between p-2 bg-emerald-50 rounded border border-emerald-200"
                      >
                        <span className="text-sm text-slate-900 font-medium">{med.name}</span>
                        <Badge className="bg-emerald-100 text-emerald-800 text-xs">
                          {med.dosage}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* New Medicines */}
              {comparisonStats.newMeds.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-2">
                    🆕 New Medicines ({comparisonStats.newMeds.length})
                  </p>
                  <div className="space-y-1">
                    {comparisonStats.newMeds.map((med) => (
                      <div
                        key={med.id}
                        className="flex items-center justify-between p-2 bg-blue-50 rounded border border-blue-200"
                      >
                        <span className="text-sm text-slate-900 font-medium">{med.name}</span>
                        <Badge className="bg-blue-100 text-blue-800 text-xs">
                          {med.dosage}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Stopped Medicines */}
              {comparisonStats.stoppedMeds.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-2">
                    ⏸️ Stopped Medicines ({comparisonStats.stoppedMeds.length})
                  </p>
                  <div className="space-y-1">
                    {comparisonStats.stoppedMeds.map((med) => (
                      <div
                        key={med.id}
                        className="flex items-center justify-between p-2 bg-amber-50 rounded border border-amber-200"
                      >
                        <span className="text-sm text-slate-900 font-medium">{med.name}</span>
                        <Badge className="bg-amber-100 text-amber-800 text-xs">
                          {med.dosage}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
