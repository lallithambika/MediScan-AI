import { Card } from "../ui/card"
import { Badge } from "../ui/badge"
import type { Medicine } from "../../lib/types"
import { ChevronDown, ChevronUp } from "lucide-react"
import { useState } from "react"

interface ConfidenceBreakdownProps {
  medicines: Medicine[]
}

export function ConfidenceBreakdown({ medicines }: ConfidenceBreakdownProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)

  if (!medicines.length) return null

  const getConfidenceColor = (confidence?: number) => {
    const conf = confidence ?? 75
    if (conf >= 85) return "text-green-600"
    if (conf >= 70) return "text-blue-600"
    if (conf >= 55) return "text-amber-600"
    return "text-red-600"
  }

  const getConfidenceBg = (confidence?: number) => {
    const conf = confidence ?? 75
    if (conf >= 85) return "bg-green-50 border-green-200"
    if (conf >= 70) return "bg-blue-50 border-blue-200"
    if (conf >= 55) return "bg-amber-50 border-amber-200"
    return "bg-red-50 border-red-200"
  }

  const getConfidenceLabel = (confidence?: number) => {
    const conf = confidence ?? 75
    if (conf >= 85) return "Very High"
    if (conf >= 70) return "High"
    if (conf >= 55) return "Moderate"
    return "Low"
  }

  return (
    <Card className="space-y-3 bg-gradient-to-br from-indigo-50 to-transparent border-indigo-200">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-900">📊 Medicine Confidence Breakdown</p>
        <span className="text-xs text-slate-600">Per-medicine OCR confidence</span>
      </div>

      <div className="space-y-2">
        {medicines.map((medicine) => {
          const contentId = medicine.id
          const isExpanded = expandedId === contentId
          const confidence = medicine.medicineConfidence ?? 75

          return (
            <div
              key={medicine.id}
              className={`border rounded-lg transition-colors ${getConfidenceBg(confidence)}`}
            >
              <button
                onClick={() => setExpandedId(isExpanded ? null : contentId)}
                className="w-full text-left p-3 hover:opacity-80 transition-opacity"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {medicine.name}
                    </p>
                    <p className="text-xs text-slate-600 mt-1">
                      {medicine.dosage} • {medicine.frequency}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <div className="text-right">
                      <p className={`text-sm font-bold ${getConfidenceColor(confidence)}`}>
                        {confidence}%
                      </p>
                      <p className="text-xs text-slate-600">{getConfidenceLabel(confidence)}</p>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4 text-slate-600" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-600" />
                    )}
                  </div>
                </div>
              </button>

              {isExpanded && (
                <div className="border-t px-3 py-3 space-y-3 bg-white/50">
                  {/* OCR Source & Text */}
                  {medicine.ocrText && (
                    <div>
                      <p className="text-xs font-semibold text-slate-700 mb-1.5">Original OCR:</p>
                      <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded border border-slate-200 italic">
                        "{medicine.ocrText}"
                      </p>
                    </div>
                  )}

                  {/* Positive Reasons */}
                  {medicine.confidenceReasons && medicine.confidenceReasons.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-green-700 mb-1.5">Why confident:</p>
                      <ul className="space-y-1">
                        {medicine.confidenceReasons.map((reason, idx) => (
                          <li key={idx} className="text-xs text-green-700">
                            {reason}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Low Confidence Reasons */}
                  {medicine.lowConfidenceReasons && medicine.lowConfidenceReasons.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-amber-700 mb-1.5">
                        Points to verify:
                      </p>
                      <ul className="space-y-1">
                        {medicine.lowConfidenceReasons.map((reason, idx) => (
                          <li key={idx} className="text-xs text-amber-700">
                            {reason}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Alternative Interpretations */}
                  {medicine.alternativeInterpretations &&
                    medicine.alternativeInterpretations.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-slate-700 mb-1.5">
                          Other possibilities:
                        </p>
                        <div className="space-y-1.5">
                          {medicine.alternativeInterpretations.map((alt, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between p-2 bg-slate-50 rounded border border-slate-200"
                            >
                              <div>
                                <p className="text-xs font-medium text-slate-900">
                                  {alt.name}
                                </p>
                                <p className="text-xs text-slate-600">{alt.reason}</p>
                              </div>
                              <Badge className="bg-slate-200 text-slate-700 text-xs ml-2">
                                {alt.confidence}%
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {/* Verification Status */}
                  <div className="pt-2 border-t">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-slate-600">Verification Status:</p>
                      <Badge
                        className={
                          medicine.verificationStatus === "verified"
                            ? "bg-green-100 text-green-800"
                            : medicine.verificationStatus === "uncertain"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-800"
                        }
                      >
                        {medicine.verificationStatus === "verified" && "✓ Verified"}
                        {medicine.verificationStatus === "uncertain" && "⚠ Uncertain"}
                        {medicine.verificationStatus === "not_found" && "✗ Not Found"}
                      </Badge>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Summary Stats */}
      <div className="bg-white rounded-lg p-3 border border-indigo-100 space-y-2">
        <p className="text-xs font-semibold text-slate-900">Confidence Summary</p>
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="text-center">
            <p className="font-bold text-green-600">
              {medicines.filter((m) => (m.medicineConfidence ?? 75) >= 85).length}
            </p>
            <p className="text-slate-600">Very High (85%+)</p>
          </div>
          <div className="text-center">
            <p className="font-bold text-blue-600">
              {medicines.filter((m) => {
                const conf = m.medicineConfidence ?? 75
                return conf >= 70 && conf < 85
              }).length}
            </p>
            <p className="text-slate-600">High (70-84%)</p>
          </div>
          <div className="text-center">
            <p className="font-bold text-amber-600">
              {medicines.filter((m) => (m.medicineConfidence ?? 75) < 70).length}
            </p>
            <p className="text-slate-600">Review (&lt; 70%)</p>
          </div>
        </div>
      </div>
    </Card>
  )
}
